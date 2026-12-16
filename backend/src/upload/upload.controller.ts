import {
  Controller,
  Post,
  Get,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  NotFoundException,
  UseGuards,
  Param,
  Req,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { diskStorage } from 'multer';
import { basename, extname, join, resolve } from 'path';
import { createHash, randomUUID } from 'crypto';
import * as fs from 'fs';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RequirePermissions } from '../auth/decorators/roles.decorator';
import { extractGxpActor, writeGxpAudit } from '../common/gxp/gxp-audit.util';

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.csv',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.txt',
]);

const UPLOADS_ROOT = resolve(process.cwd(), 'uploads');

/**
 * Multer/busboy mặc định giải mã header filename theo Latin-1 khiến tên file tiếng Việt UTF-8 bị lỗi font
 * (VD: "ĐKKD_lần 15.pdf" -> "Ä\x90KKD_láº§n 15.pdf").
 * Hàm này chỉ khôi phục UTF-8 khi chuỗi là UTF-8 hợp lệ bị đọc nhầm sang Latin-1, rồi chuẩn hóa NFC.
 */
function decodeOriginalFilename(rawName?: string | null): string {
  if (!rawName) return '';
  let hasNonAscii = false;
  let hasAboveLatin1 = false;
  for (let i = 0; i < rawName.length; i++) {
    const code = rawName.charCodeAt(i);
    if (code > 0xff) {
      hasAboveLatin1 = true;
      break;
    }
    if (code >= 0x80) {
      hasNonAscii = true;
    }
  }
  if (!hasAboveLatin1 && hasNonAscii) {
    const decoded = Buffer.from(rawName, 'latin1').toString('utf8');
    if (!decoded.includes('\uFFFD') && Buffer.from(decoded, 'utf8').toString('latin1') === rawName) {
      return decoded.normalize('NFC');
    }
  }
  return rawName.normalize('NFC');
}

function resolveSafeUploadPath(filename: string): string {
  const safeName = basename(filename || '');
  if (!safeName || safeName !== filename || safeName.includes('..')) {
    throw new BadRequestException('Tên tệp không hợp lệ');
  }
  const fullPath = resolve(UPLOADS_ROOT, safeName);
  if (!fullPath.startsWith(UPLOADS_ROOT)) {
    throw new BadRequestException('Đường dẫn tệp không hợp lệ');
  }
  if (!fs.existsSync(fullPath)) {
    throw new NotFoundException('Không tìm thấy tệp tài liệu');
  }
  return fullPath;
}

function computeFileSha256(filePath: string): Promise<string> {
  return new Promise((res, rej) => {
    const hash = createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => res(hash.digest('hex')));
    stream.on('error', rej);
  });
}

@ApiTags('Upload')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('upload')
export class UploadController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @RequirePermissions(
    'HOSO_TAI_LIEU_UPLOAD',
    'HOSO_TAI_LIEU_REPLACE',
    'HOSO_TAI_LIEU',
    'HOSO_CREATE',
    'HOSO_UPDATE',
    'HOSO_THAY_DOI_CREATE',
    'HOSO_THAY_DOI_UPDATE',
    'HOSO_THAY_DOI',
    'GCN_CREATE',
    'GCN_UPDATE',
    'GCN_UPLOAD',
    'GCN_LICH_SU_CREATE',
    'GCN_LICH_SU_MANAGE',
  )
  @ApiOperation({ summary: 'Tải lên một file tài liệu GxP (kèm checksum SHA-256)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          if (!fs.existsSync(UPLOADS_ROOT)) {
            fs.mkdirSync(UPLOADS_ROOT, { recursive: true });
          }
          cb(null, UPLOADS_ROOT);
        },
        filename: (_req, file, cb) => {
          const ext = extname(file.originalname || '').toLowerCase();
          return cb(null, `${randomUUID()}${ext}`);
        },
      }),
      fileFilter: (_req, file, cb) => {
        const ext = extname(file.originalname || '').toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext)) {
          return cb(
            new BadRequestException(
              `Định dạng tệp "${ext || 'không xác định'}" không được phép tải lên. Chỉ chấp nhận PDF, Word, Excel, CSV, ảnh (PNG/JPG/WEBP) và TXT.`,
            ),
            false,
          );
        }
        return cb(null, true);
      },
      limits: {
        fileSize: 50 * 1024 * 1024, // 50MB
      },
    }),
  )
  async uploadFile(@UploadedFile() file: Express.Multer.File, @Req() req: any) {
    if (!file) {
      throw new BadRequestException('Vui lòng cung cấp một file');
    }

    const originalName = decodeOriginalFilename(file.originalname);
    const sha256 = await computeFileSha256(file.path);
    const fileUrl = `${process.env.NEXT_PUBLIC_API_URL || ''}/upload/files/${file.filename}`;

    await writeGxpAudit(this.prisma, {
      module: 'UPLOAD',
      entityType: 'file_upload',
      entityId: file.filename,
      action: 'FILE_UPLOAD',
      actor: extractGxpActor(req),
      newValue: {
        filename: file.filename,
        originalName,
        size: file.size,
        mimetype: file.mimetype,
        sha256,
      },
    }).catch(() => undefined);

    return {
      message: 'Upload thành công',
      url: fileUrl,
      filename: file.filename,
      originalName,
      size: file.size,
      mimetype: file.mimetype,
      sha256,
    };
  }

  @Get('files/:filename')
  @ApiOperation({ summary: 'Tải và Xem file (đã bảo vệ chống Path Traversal)' })
  async getFile(@Param('filename') filename: string, @Res() res: Response) {
    const safePath = resolveSafeUploadPath(filename);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(safePath);
  }
}

@ApiTags('Upload')
@UseGuards(AuthGuard('jwt'))
@Controller('uploads')
export class LegacyUploadController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':filename')
  @ApiOperation({ summary: 'Hỗ trợ xem file từ link cũ (/api/uploads/...)' })
  async getFile(@Param('filename') filename: string, @Res() res: Response) {
    const safePath = resolveSafeUploadPath(filename);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(safePath);
  }
}
