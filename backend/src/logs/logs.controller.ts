import { Controller, Get, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { LogsService } from './logs.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RequirePermissions } from '../auth/decorators/roles.decorator';

@Controller('logs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Get()
  @RequirePermissions('SYSTEM_LOGS_VIEW', 'SYSTEM_LOGS')
  async getLogs(@Query('page') page: string, @Query('limit') limit: string) {
    return this.logsService.getLogs(Number(page) || 1, Number(limit) || 20);
  }

  @Get('gxp-audit')
  @RequirePermissions('SYSTEM_LOGS_VIEW', 'SYSTEM_LOGS')
  async getGxpAuditLogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('module') module?: string,
    @Query('action') action?: string,
    @Query('entity_type') entity_type?: string,
    @Query('search') search?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.logsService.getGxpAuditLogs({
      page: Number(page) || 1,
      limit: Number(limit) || 20,
      module,
      action,
      entity_type,
      search,
      from,
      to,
    });
  }

  @Get('gxp-audit/export')
  @RequirePermissions('SYSTEM_LOGS_VIEW', 'SYSTEM_LOGS')
  async exportGxpAuditCsv(
    @Query('module') module: string | undefined,
    @Query('action') action: string | undefined,
    @Query('entity_type') entity_type: string | undefined,
    @Query('search') search: string | undefined,
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Req() req: any,
    @Res() res: Response,
  ) {
    const exportedBy = `${req.user?.name || req.user?.username || 'Unknown'} (${req.user?.email || 'N/A'})`;
    const csv = await this.logsService.exportGxpAuditCsv(
      { module, action, entity_type, search, from, to },
      exportedBy,
    );
    const filename = `GxP_Audit_Trail_${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }

  @Get('deleted-records')
  @RequirePermissions('SYSTEM_LOGS_VIEW', 'SYSTEM_LOGS')
  async getDeletedRecords() {
    return this.logsService.getDeletedRecords();
  }
}
