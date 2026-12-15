import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface GxpAuditQuery {
  page?: number;
  limit?: number;
  module?: string;
  action?: string;
  entity_type?: string;
  search?: string;
  from?: string;
  to?: string;
}

@Injectable()
export class LogsService {
  constructor(private prisma: PrismaService) {}

  async getLogs(page = 1, limit = 20) {
    const skip = (Number(page) - 1) * Number(limit);

    const [total, data] = await Promise.all([
      this.prisma.nhat_ky_he_thong.count(),
      this.prisma.nhat_ky_he_thong.findMany({
        skip,
        take: Number(limit),
        orderBy: { created_at: 'desc' },
        include: {
          nguoi_dung: {
            select: { id: true, ho_ten: true, ma_nguoi_dung: true },
          },
        },
      }),
    ]);

    return {
      total,
      page: Number(page),
      limit: Number(limit),
      data,
    };
  }

  private buildGxpAuditWhere(q: GxpAuditQuery) {
    const where: any = {};
    if (q.module) where.module = q.module;
    if (q.action) where.action = q.action;
    if (q.entity_type) where.entity_type = q.entity_type;
    if (q.from || q.to) {
      where.created_at = {};
      if (q.from) where.created_at.gte = new Date(q.from);
      if (q.to) {
        const end = new Date(q.to);
        end.setHours(23, 59, 59, 999);
        where.created_at.lte = end;
      }
    }
    if (q.search?.trim()) {
      const kw = q.search.trim();
      where.OR = [
        { actor_name: { contains: kw } },
        { actor_email: { contains: kw } },
        { entity_id: { contains: kw } },
        { entity_type: { contains: kw } },
        { reason_for_change: { contains: kw } },
        { action: { contains: kw } },
      ];
    }
    return where;
  }

  async getGxpAuditLogs(query: GxpAuditQuery) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;
    const where = this.buildGxpAuditWhere(query);

    const [total, data] = await Promise.all([
      this.prisma.gxp_audit_log.count({ where }),
      this.prisma.gxp_audit_log.findMany({
        where,
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
    ]);

    return { total, page, limit, data };
  }

  async exportGxpAuditCsv(query: GxpAuditQuery, exportedBy: string) {
    const where = this.buildGxpAuditWhere(query);
    const rows = await this.prisma.gxp_audit_log.findMany({
      where,
      orderBy: { created_at: 'desc' },
      take: 5000,
    });

    const escapeCsv = (val: unknown) => {
      if (val === null || val === undefined) return '';
      const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const metaHeader = [
      `# GxP Audit Trail Export (ALCOA+ Available)`,
      `# Exported At (UTC): ${new Date().toISOString()}`,
      `# Exported By: ${exportedBy}`,
      `# Filters: module=${query.module || 'ALL'} action=${query.action || 'ALL'} search=${query.search || ''}`,
    ].join('\n');

    const columns = [
      'ID',
      'Thoi_gian_UTC',
      'Module',
      'Doi_tuong',
      'Ma_ban_ghi',
      'Hanh_dong',
      'Nguoi_thuc_hien',
      'Email',
      'Ly_do_thay_doi',
      'Truong_thay_doi',
      'Gia_tri_cu',
      'Gia_tri_moi',
      'IP',
    ].join(',');

    const lines = rows.map((r) =>
      [
        r.id,
        r.created_at.toISOString(),
        r.module,
        r.entity_type,
        r.entity_id,
        r.action,
        r.actor_name || '',
        r.actor_email || '',
        r.reason_for_change || '',
        r.changed_fields,
        r.old_value,
        r.new_value,
        r.ip_address || '',
      ]
        .map(escapeCsv)
        .join(','),
    );

    return `\uFEFF${metaHeader}\n${columns}\n${lines.join('\n')}`;
  }

  async getDeletedRecords() {
    const [gcnDeleted, hoSoDeleted] = await Promise.all([
      this.prisma.giay_chung_nhan.findMany({
        where: { deleted_at: { not: null } },
        include: {
          co_so: { select: { id: true, ten_co_so: true } },
          loai_gcn: { select: { id: true, ten_loai: true } },
        },
        orderBy: { deleted_at: 'desc' },
        take: 200,
      }),
      this.prisma.ho_so_chung.findMany({
        where: { deleted_at: { not: null } },
        include: {
          loai_ho_so: { select: { id: true, ten_loai: true } },
          tinh_trang: { select: { id: true, ten_tinh_trang: true } },
        },
        orderBy: { deleted_at: 'desc' },
        take: 200,
      }),
    ]);

    const actorIds = Array.from(
      new Set([
        ...gcnDeleted.map((x) => x.deleted_by_id).filter((id): id is number => Boolean(id)),
        ...hoSoDeleted.map((x) => x.deleted_by_id).filter((id): id is number => Boolean(id)),
      ]),
    );
    const actors = actorIds.length
      ? await this.prisma.nguoi_dung.findMany({
          where: { id: { in: actorIds } },
          select: { id: true, ho_ten: true, ma_nguoi_dung: true },
        })
      : [];
    const actorMap = new Map(actors.map((a) => [a.id, a]));

    return {
      giayChungNhan: gcnDeleted.map((item) => ({
        ...item,
        deleted_by: item.deleted_by_id ? actorMap.get(item.deleted_by_id) || null : null,
      })),
      hoSo: hoSoDeleted.map((item) => ({
        ...item,
        deleted_by: item.deleted_by_id ? actorMap.get(item.deleted_by_id) || null : null,
      })),
    };
  }
}
