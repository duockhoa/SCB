import {
  Controller,
  Post,
  Body,
  Req,
  UnauthorizedException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { extractGxpActor, writeGxpAudit } from '../common/gxp/gxp-audit.util';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('login')
  @ApiOperation({ summary: 'Đăng nhập bằng tài khoản HRM (xác thực qua HRM & cấp phiên SCB)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['username', 'password'],
      properties: {
        username: { type: 'string' },
        password: { type: 'string' },
      },
    },
  })
  async login(@Body() body: { username?: string; password?: string }, @Req() req: any) {
    const reqMeta = extractGxpActor(req);
    const username = body?.username?.trim();
    const password = body?.password;
    if (!username || !password) {
      throw new UnauthorizedException('Vui lòng nhập đầy đủ tài khoản và mật khẩu.');
    }

    const hrmApiUrl = (
      process.env.HRM_API_URL ||
      process.env.NEXT_PUBLIC_AUTH_URL ||
      'https://server.dkpharma.io.vn'
    ).replace(/\/$/, '');

    // 1. Xác thực tài khoản / mật khẩu với máy chủ HRM
    let loginRes: Response;
    try {
      loginRes = await fetch(`${hrmApiUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new ServiceUnavailableException('Không kết nối được máy chủ xác thực HRM.');
    }

    if (!loginRes.ok) {
      const errBody: any = await loginRes.json().catch(() => null);
      await writeGxpAudit(this.prisma, {
        module: 'AUTH',
        entityType: 'nguoi_dung',
        entityId: username,
        action: 'LOGIN_FAILED',
        actor: { ...reqMeta, name: username },
        reasonForChange: errBody?.message || 'Sai tên đăng nhập hoặc mật khẩu',
      }).catch(() => undefined);
      throw new UnauthorizedException(errBody?.message || 'Sai tên đăng nhập hoặc mật khẩu.');
    }

    const hrmTokens: any = await loginRes.json();
    const hrmAccessToken: string | undefined = hrmTokens?.accessToken || hrmTokens?.access_token;
    const hrmRefreshToken: string | undefined = hrmTokens?.refreshToken || hrmTokens?.refresh_token;

    if (!hrmAccessToken) {
      throw new ServiceUnavailableException('Máy chủ HRM không trả về mã xác thực hợp lệ.');
    }

    // 2. Kiểm tra quyền truy cập ứng dụng SCB từ HRM
    try {
      const appsRes = await fetch(`${hrmApiUrl}/users/me/applications`, {
        headers: { Authorization: `Bearer ${hrmAccessToken}` },
        signal: AbortSignal.timeout(8000),
      });
      if (appsRes.ok) {
        const appsBody: any = await appsRes.json();
        const apps = Array.isArray(appsBody) ? appsBody : appsBody?.data || appsBody?.applications || [];
        const hasScb = apps.some((item: any) => {
          const app = item?.application || item;
          return app?.key === 'scb' && (app?.is_active === true || app?.is_active === 1);
        });
        if (!hasScb) {
          await writeGxpAudit(this.prisma, {
            module: 'AUTH',
            entityType: 'nguoi_dung',
            entityId: username,
            action: 'LOGIN_DENIED',
            actor: { ...reqMeta, name: username },
            reasonForChange: 'Tài khoản chưa được cấp quyền ứng dụng SCB trên HRM',
          }).catch(() => undefined);
          throw new ForbiddenException('Tài khoản chưa được cấp quyền truy cập ứng dụng SCB trên HRM.');
        }
      }
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
    }

    // 3. Lấy thông tin hồ sơ chi tiết từ HRM
    let hrmUser: any = null;
    try {
      const meRes = await fetch(`${hrmApiUrl}/users/me`, {
        headers: { Authorization: `Bearer ${hrmAccessToken}` },
        signal: AbortSignal.timeout(8000),
      });
      if (meRes.ok) {
        hrmUser = await meRes.json();
      }
    } catch {
      // fallback to login payload
    }

    const maNguoiDung = hrmUser?.username || username;
    const hoTen = hrmUser?.fullName || hrmUser?.name || hrmUser?.ho_ten || maNguoiDung;
    const email = hrmUser?.email || null;
    const phongBan = hrmUser?.department || null;
    const chucVu = hrmUser?.position || null;
    const avatar = hrmUser?.avatar
      ? hrmUser.avatar.startsWith('http')
        ? hrmUser.avatar
        : `${hrmApiUrl}${hrmUser.avatar}`
      : null;

    // 4. Đồng bộ nhanh vào bảng nguoi_dung của SCB
    let dbUser = await this.prisma.nguoi_dung.findUnique({
      where: { ma_nguoi_dung: maNguoiDung },
      include: { vai_tro: true },
    });

    if (dbUser && dbUser.trang_thai === false) {
      await writeGxpAudit(this.prisma, {
        module: 'AUTH',
        entityType: 'nguoi_dung',
        entityId: dbUser.id,
        action: 'LOGIN_DENIED',
        actor: { ...reqMeta, id: dbUser.id, email: dbUser.email, name: dbUser.ho_ten },
        reasonForChange: 'Tài khoản SCB đã bị vô hiệu hóa',
      }).catch(() => undefined);
      throw new ForbiddenException('Tài khoản SCB đã bị vô hiệu hóa.');
    }

    if (!dbUser) {
      dbUser = await this.prisma.nguoi_dung.create({
        data: {
          ma_nguoi_dung: maNguoiDung,
          ho_ten: hoTen,
          email,
          phong_ban: phongBan,
          chuc_vu: chucVu,
        },
        include: { vai_tro: true },
      });
    } else {
      dbUser = await this.prisma.nguoi_dung.update({
        where: { id: dbUser.id },
        data: {
          ho_ten: hoTen || dbUser.ho_ten,
          email: email || dbUser.email,
          phong_ban: phongBan || dbUser.phong_ban,
          chuc_vu: chucVu || dbUser.chuc_vu,
        },
        include: { vai_tro: true },
      });
    }

    // 5. Ký JWT bằng secret của SCB & ghi nhận sự kiện đăng nhập hợp lệ
    const scbAccessToken = this.jwtService.sign({
      sub: dbUser.id,
      username: maNguoiDung,
      name: hoTen,
      email,
      department: phongBan,
      position: chucVu,
      avatar,
    });

    await writeGxpAudit(this.prisma, {
      module: 'AUTH',
      entityType: 'nguoi_dung',
      entityId: dbUser.id,
      action: 'LOGIN_SUCCESS',
      actor: { ...reqMeta, id: dbUser.id, email: dbUser.email, name: dbUser.ho_ten },
      newValue: { username: maNguoiDung, department: phongBan, position: chucVu },
    }).catch(() => undefined);

    return {
      accessToken: scbAccessToken,
      refreshToken: hrmRefreshToken || null,
      user: {
        id: dbUser.id,
        username: maNguoiDung,
        name: hoTen,
        email,
        department: phongBan,
        position: chucVu,
        avatar,
      },
    };
  }
}
