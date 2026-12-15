import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PrismaService } from '../../prisma/prisma.service';
import { redactSensitivePayload } from '../gxp/gxp-audit.util';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    const { method, url, body, ip, user } = request;

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      return next.handle().pipe(
        tap(async () => {
          const statusCode = response.statusCode;
          const userId = user?.userId || null;

          try {
            const clientIp = request.headers['x-forwarded-for']
              ? (request.headers['x-forwarded-for'] as string).split(',')[0].trim()
              : ip;

            // Che giấu mật khẩu, token và secret trước khi lưu nhật ký (GAMP 5 Security)
            const safeBody = redactSensitivePayload(body);

            await this.prisma.nhat_ky_he_thong.create({
              data: {
                nguoi_dung_id: userId,
                phuong_thuc: method,
                duong_dan: url,
                chi_tiet: safeBody ? JSON.stringify(safeBody) : null,
                ip_address: clientIp,
                status_code: statusCode,
              },
            });
            this.logger.log(`[Log] User ${userId || 'Unknown'} - ${method} ${url} - Status: ${statusCode}`);
          } catch (error) {
            this.logger.error(`Failed to save log for ${method} ${url}`, error);
          }
        }),
      );
    }

    return next.handle();
  }
}
