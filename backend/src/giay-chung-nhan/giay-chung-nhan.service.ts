import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as XLSX from 'xlsx';
import {
  GxpActorContext,
  assertDeleteReason,
  computeFieldDiff,
  writeGxpAudit,
} from '../common/gxp/gxp-audit.util';

function parseDate(val?: string | Date | null): Date | null {
  if (!val) return null;
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

function formatDateVN(val?: Date | null): string {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function computeGcnStatus(
  ngayHetHan: Date | null,
  voThoiHan: boolean,
  explicitStatus?: string | null,
  soNgayCanhBao = 60,
): string {
  if (explicitStatus === 'DA_THU_HOI' || explicitStatus === 'KHONG_CO' || explicitStatus === 'DANG_GIA_HAN') {
    return explicitStatus;
  }
  if (voThoiHan || !ngayHetHan) {
    return explicitStatus === 'HET_HIEU_LUC' ? 'HET_HIEU_LUC' : 'CON_HIEU_LUC';
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const exp = new Date(ngayHetHan.getFullYear(), ngayHetHan.getMonth(), ngayHetHan.getDate());
  const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'HET_HIEU_LUC';
  if (diffDays <= soNgayCanhBao) return 'SAP_HET_HAN';
  return 'CON_HIEU_LUC';
}

function toCodeSlug(input: string): string {
  const normalized = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return normalized || `GCN_${Date.now().toString().slice(-6)}`;
}

@Injectable()
export class GiayChungNhanService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveLoaiGcnId(dto: any): Promise<number | null> {
    if (dto.loai_gcn_ten && typeof dto.loai_gcn_ten === 'string' && dto.loai_gcn_ten.trim()) {
      const name = dto.loai_gcn_ten.trim();
      const all = await this.prisma.dm_loai_gcn.findMany();
      const matched = all.find((l) => l.ten_loai.trim().toLowerCase() === name.toLowerCase());
      if (matched) return matched.id;

      let code = toCodeSlug(name);
      if (all.some((l) => l.ma_loai === code)) {
        code = `${code.slice(0, 38)}_${Date.now().toString().slice(-4)}`;
      }
      const created = await this.prisma.dm_loai_gcn.create({
        data: {
          ma_loai: code,
          ten_loai: name,
          nhom: 'PHAP_LY',
          so_ngay_canh_bao: 60,
          mau_sac: '#059669',
        },
      });
      return created.id;
    }
    return dto.loai_gcn_id ? Number(dto.loai_gcn_id) : null;
  }

  private async resolveCoQuanId(dto: any): Promise<number | null | undefined> {
    if (dto.co_quan_ten !== undefined) {
      const name = typeof dto.co_quan_ten === 'string' ? dto.co_quan_ten.trim() : '';
      if (!name) return null;
      const all = await this.prisma.co_quan_lien_he.findMany();
      const matched = all.find((c) => c.ten_co_quan.trim().toLowerCase() === name.toLowerCase());
      if (matched) return matched.id;

      const created = await this.prisma.co_quan_lien_he.create({
        data: {
          ten_co_quan: name,
          loai_co_quan: 'KHAC',
        },
      });
      return created.id;
    }
    if (dto.co_quan_id !== undefined) {
      return dto.co_quan_id ? Number(dto.co_quan_id) : null;
    }
    return undefined;
  }

  // ==========================================
  // 1. GIẤY CHỨNG NHẬN (MAIN)
  // ==========================================

  async findAll(query: {
    co_so_id?: string;
    loai_gcn_id?: string;
    trang_thai?: string;
    thang_danh_gia?: string;
    bo_phan_phu_trach?: string;
    search?: string;
  }) {
    const where: any = { deleted_at: null };

    if (query.co_so_id) where.co_so_id = Number(query.co_so_id);
    if (query.loai_gcn_id) where.loai_gcn_id = Number(query.loai_gcn_id);
    if (query.trang_thai) where.trang_thai = query.trang_thai;
    if (query.thang_danh_gia) where.thang_danh_gia = Number(query.thang_danh_gia);
    if (query.bo_phan_phu_trach) {
      where.bo_phan_phu_trach = { contains: query.bo_phan_phu_trach };
    }
    if (query.search?.trim()) {
      const kw = query.search.trim();
      where.OR = [
        { ten_gcn: { contains: kw } },
        { so_gcn: { contains: kw } },
        { ma_so_gcn: { contains: kw } },
        { pham_vi_gcn: { contains: kw } },
        { ghi_chu: { contains: kw } },
        { bo_phan_phu_trach: { contains: kw } },
        { co_so: { ten_co_so: { contains: kw } } },
        { loai_gcn: { ten_loai: { contains: kw } } },
      ];
    }

    return this.prisma.giay_chung_nhan.findMany({
      where,
      include: {
        co_so: true,
        loai_gcn: true,
        co_quan: true,
        nguoi_phu_trach: {
          select: { id: true, ho_ten: true, email: true, phong_ban: true },
        },
        _count: { select: { lich_su_duy_tri: { where: { deleted_at: null } } } },
      },
      orderBy: [{ co_so: { thu_tu: 'asc' } }, { thu_tu: 'asc' }, { id: 'asc' }],
    });
  }

  async getStats() {
    const all = await this.prisma.giay_chung_nhan.findMany({
      where: { deleted_at: null },
      include: { co_so: true, loai_gcn: true },
    });

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const in45Days = new Date(today.getTime() + 45 * 24 * 60 * 60 * 1000);

    let conHieuLuc = 0;
    let sapHetHan = 0;
    let hetHieuLuc = 0;
    let daThuHoi = 0;
    let khongCo = 0;
    let dangGiaHan = 0;
    let sapDanhGia = 0;
    let sapNopBaoCao = 0;

    const byMonth: Record<number, number> = {};
    for (let m = 1; m <= 12; m++) byMonth[m] = 0;

    const byCoSoMap = new Map<number, { id: number; ma_co_so: string; ten_co_so: string; total: number; sap_het_han: number; het_hieu_luc: number }>();

    for (const item of all) {
      switch (item.trang_thai) {
        case 'CON_HIEU_LUC': conHieuLuc++; break;
        case 'SAP_HET_HAN': sapHetHan++; break;
        case 'HET_HIEU_LUC': hetHieuLuc++; break;
        case 'DA_THU_HOI': daThuHoi++; break;
        case 'KHONG_CO': khongCo++; break;
        case 'DANG_GIA_HAN': dangGiaHan++; break;
      }

      if (item.thang_danh_gia && item.thang_danh_gia >= 1 && item.thang_danh_gia <= 12) {
        byMonth[item.thang_danh_gia]++;
      }

      if (item.ngay_danh_gia_tiep_theo && item.ngay_danh_gia_tiep_theo >= today && item.ngay_danh_gia_tiep_theo <= in45Days) {
        sapDanhGia++;
      }

      if (item.han_nop_bao_cao && item.han_nop_bao_cao >= today && item.han_nop_bao_cao <= in45Days) {
        sapNopBaoCao++;
      }

      const cs = byCoSoMap.get(item.co_so_id) || {
        id: item.co_so.id,
        ma_co_so: item.co_so.ma_co_so,
        ten_co_so: item.co_so.ten_co_so,
        total: 0,
        sap_het_han: 0,
        het_hieu_luc: 0,
      };
      cs.total++;
      if (item.trang_thai === 'SAP_HET_HAN') cs.sap_het_han++;
      if (item.trang_thai === 'HET_HIEU_LUC') cs.het_hieu_luc++;
      byCoSoMap.set(item.co_so_id, cs);
    }

    return {
      total: all.length,
      conHieuLuc,
      sapHetHan,
      hetHieuLuc,
      daThuHoi,
      khongCo,
      dangGiaHan,
      sapDanhGia,
      sapNopBaoCao,
      byMonth,
      byCoSo: Array.from(byCoSoMap.values()),
    };
  }

  async findOne(id: number, includeDeleted = false) {
    const gcn = await this.prisma.giay_chung_nhan.findFirst({
      where: includeDeleted ? { id } : { id, deleted_at: null },
      include: {
        co_so: true,
        loai_gcn: true,
        co_quan: true,
        nguoi_phu_trach: {
          select: { id: true, ho_ten: true, email: true, phong_ban: true },
        },
        lich_su_duy_tri: {
          where: { deleted_at: null },
          include: {
            nguoi_thuc_hien: { select: { id: true, ho_ten: true, email: true } },
          },
          orderBy: [{ ngay_thuc_hien: 'desc' }, { id: 'desc' }],
        },
      },
    });
    if (!gcn) throw new NotFoundException('Không tìm thấy Giấy chứng nhận');
    return gcn;
  }

  async findDeleted() {
    return this.prisma.giay_chung_nhan.findMany({
      where: { deleted_at: { not: null } },
      include: {
        co_so: true,
        loai_gcn: true,
        co_quan: true,
      },
      orderBy: { deleted_at: 'desc' },
    });
  }

  async create(dto: any, actor?: GxpActorContext) {
    const resolvedLoaiId = await this.resolveLoaiGcnId(dto);
    if (!dto.co_so_id || !resolvedLoaiId || !dto.ten_gcn?.trim()) {
      throw new BadRequestException('Vui lòng nhập đầy đủ Cơ sở, Loại GCN và Tên giấy chứng nhận');
    }

    const resolvedCoQuanId = await this.resolveCoQuanId(dto);
    const loai = await this.prisma.dm_loai_gcn.findUnique({ where: { id: resolvedLoaiId } });
    const ngayCap = parseDate(dto.ngay_cap);
    const ngayHetHan = dto.vo_thoi_han ? null : parseDate(dto.ngay_het_han);
    const trangThai = computeGcnStatus(ngayHetHan, !!dto.vo_thoi_han, dto.trang_thai, loai?.so_ngay_canh_bao ?? 60);

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.giay_chung_nhan.create({
        data: {
          co_so_id: Number(dto.co_so_id),
          loai_gcn_id: resolvedLoaiId,
          co_quan_id: resolvedCoQuanId ?? null,
          ten_gcn: dto.ten_gcn.trim(),
          so_gcn: dto.so_gcn?.trim() || null,
          ma_so_gcn: dto.ma_so_gcn?.trim() || null,
          pham_vi_gcn: dto.pham_vi_gcn?.trim() || null,
          lan_cap: dto.lan_cap?.trim() || null,
          ngay_cap: ngayCap,
          ngay_het_han: ngayHetHan,
          vo_thoi_han: !!dto.vo_thoi_han,
          trang_thai: trangThai,
          file_gcn_ten: dto.file_gcn_ten || null,
          file_gcn_url: dto.file_gcn_url || null,
          file_gcn_sha256: dto.file_gcn_sha256 || null,
          file_cong_van_ten: dto.file_cong_van_ten || null,
          file_cong_van_url: dto.file_cong_van_url || null,
          file_cong_van_sha256: dto.file_cong_van_sha256 || null,
          ngay_danh_gia_tiep_theo: parseDate(dto.ngay_danh_gia_tiep_theo),
          thang_danh_gia: dto.thang_danh_gia ? Number(dto.thang_danh_gia) : null,
          ghi_chu_danh_gia: dto.ghi_chu_danh_gia || null,
          han_nop_bao_cao: parseDate(dto.han_nop_bao_cao),
          yeu_cau_bao_cao: dto.yeu_cau_bao_cao || null,
          bo_phan_phu_trach: dto.bo_phan_phu_trach || null,
          nguoi_phu_trach_id: dto.nguoi_phu_trach_id ? Number(dto.nguoi_phu_trach_id) : null,
          ghi_chu: dto.ghi_chu || null,
          thu_tu: dto.thu_tu !== undefined ? Number(dto.thu_tu) : 0,
          created_by_id: actor?.id ?? null,
          updated_by_id: actor?.id ?? null,
        },
        include: { co_so: true, loai_gcn: true, co_quan: true },
      });

      await writeGxpAudit(tx, {
        module: 'GIAY_CHUNG_NHAN',
        entityType: 'giay_chung_nhan',
        entityId: created.id,
        action: 'CREATE',
        actor,
        newValue: {
          ten_gcn: created.ten_gcn,
          so_gcn: created.so_gcn,
          ma_so_gcn: created.ma_so_gcn,
          pham_vi_gcn: created.pham_vi_gcn,
          co_so: created.co_so?.ten_co_so,
          loai_gcn: created.loai_gcn?.ten_loai,
          ngay_cap: created.ngay_cap,
          ngay_het_han: created.ngay_het_han,
          vo_thoi_han: created.vo_thoi_han,
          trang_thai: created.trang_thai,
          file_gcn_sha256: created.file_gcn_sha256,
        },
      });

      return created;
    });
  }

  async update(id: number, dto: any, actor?: GxpActorContext) {
    const existing = await this.prisma.giay_chung_nhan.findFirst({
      where: { id, deleted_at: null },
      include: { loai_gcn: true },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy Giấy chứng nhận');

    const resolvedLoaiId =
      dto.loai_gcn_ten !== undefined || dto.loai_gcn_id !== undefined
        ? await this.resolveLoaiGcnId(dto)
        : existing.loai_gcn_id;
    const loaiId = resolvedLoaiId || existing.loai_gcn_id;
    const loai = loaiId !== existing.loai_gcn_id
      ? await this.prisma.dm_loai_gcn.findUnique({ where: { id: loaiId } })
      : existing.loai_gcn;
    const resolvedCoQuanId = await this.resolveCoQuanId(dto);

    const voThoiHan = dto.vo_thoi_han !== undefined ? !!dto.vo_thoi_han : existing.vo_thoi_han;
    const ngayCap = dto.ngay_cap !== undefined ? parseDate(dto.ngay_cap) : existing.ngay_cap;
    const ngayHetHan = voThoiHan
      ? null
      : (dto.ngay_het_han !== undefined ? parseDate(dto.ngay_het_han) : existing.ngay_het_han);

    const trangThai = computeGcnStatus(
      ngayHetHan,
      voThoiHan,
      dto.trang_thai !== undefined ? dto.trang_thai : existing.trang_thai,
      loai?.so_ngay_canh_bao ?? 60,
    );

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.giay_chung_nhan.update({
        where: { id },
        data: {
          co_so_id: dto.co_so_id !== undefined ? Number(dto.co_so_id) : undefined,
          loai_gcn_id: loaiId !== existing.loai_gcn_id ? loaiId : undefined,
          co_quan_id: resolvedCoQuanId !== undefined ? resolvedCoQuanId : undefined,
          ten_gcn: dto.ten_gcn !== undefined ? dto.ten_gcn.trim() : undefined,
          so_gcn: dto.so_gcn !== undefined ? (dto.so_gcn?.trim() || null) : undefined,
          ma_so_gcn: dto.ma_so_gcn !== undefined ? (dto.ma_so_gcn?.trim() || null) : undefined,
          pham_vi_gcn: dto.pham_vi_gcn !== undefined ? (dto.pham_vi_gcn?.trim() || null) : undefined,
          lan_cap: dto.lan_cap !== undefined ? (dto.lan_cap?.trim() || null) : undefined,
          ngay_cap: ngayCap,
          ngay_het_han: ngayHetHan,
          vo_thoi_han: voThoiHan,
          trang_thai: trangThai,
          file_gcn_ten: dto.file_gcn_ten !== undefined ? (dto.file_gcn_ten || null) : undefined,
          file_gcn_url: dto.file_gcn_url !== undefined ? (dto.file_gcn_url || null) : undefined,
          file_gcn_sha256: dto.file_gcn_sha256 !== undefined ? (dto.file_gcn_sha256 || null) : undefined,
          file_cong_van_ten: dto.file_cong_van_ten !== undefined ? (dto.file_cong_van_ten || null) : undefined,
          file_cong_van_url: dto.file_cong_van_url !== undefined ? (dto.file_cong_van_url || null) : undefined,
          file_cong_van_sha256: dto.file_cong_van_sha256 !== undefined ? (dto.file_cong_van_sha256 || null) : undefined,
          ngay_danh_gia_tiep_theo: dto.ngay_danh_gia_tiep_theo !== undefined ? parseDate(dto.ngay_danh_gia_tiep_theo) : undefined,
          thang_danh_gia: dto.thang_danh_gia !== undefined ? (dto.thang_danh_gia ? Number(dto.thang_danh_gia) : null) : undefined,
          ghi_chu_danh_gia: dto.ghi_chu_danh_gia !== undefined ? (dto.ghi_chu_danh_gia || null) : undefined,
          han_nop_bao_cao: dto.han_nop_bao_cao !== undefined ? parseDate(dto.han_nop_bao_cao) : undefined,
          yeu_cau_bao_cao: dto.yeu_cau_bao_cao !== undefined ? (dto.yeu_cau_bao_cao || null) : undefined,
          bo_phan_phu_trach: dto.bo_phan_phu_trach !== undefined ? (dto.bo_phan_phu_trach || null) : undefined,
          nguoi_phu_trach_id: dto.nguoi_phu_trach_id !== undefined ? (dto.nguoi_phu_trach_id ? Number(dto.nguoi_phu_trach_id) : null) : undefined,
          ghi_chu: dto.ghi_chu !== undefined ? (dto.ghi_chu || null) : undefined,
          thu_tu: dto.thu_tu !== undefined ? Number(dto.thu_tu) : undefined,
          updated_by_id: actor?.id ?? null,
        },
        include: { co_so: true, loai_gcn: true, co_quan: true },
      });

      const diff = computeFieldDiff(existing, updated);
      if (diff.changedFields.length > 0) {
        await writeGxpAudit(tx, {
          module: 'GIAY_CHUNG_NHAN',
          entityType: 'giay_chung_nhan',
          entityId: id,
          action: 'UPDATE',
          actor,
          oldValue: diff.oldDiff,
          newValue: diff.newDiff,
          changedFields: diff.changedFields,
          reasonForChange: dto.reason_for_change || null,
        });
      }

      return updated;
    });
  }

  async remove(id: number, reason?: string, actor?: GxpActorContext) {
    const validReason = assertDeleteReason(reason);
    const existing = await this.prisma.giay_chung_nhan.findFirst({
      where: { id, deleted_at: null },
      include: { co_so: true, loai_gcn: true },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy Giấy chứng nhận');

    return this.prisma.$transaction(async (tx) => {
      const deletedAt = new Date();
      await tx.giay_chung_nhan.update({
        where: { id },
        data: {
          deleted_at: deletedAt,
          deleted_by_id: actor?.id ?? null,
          delete_reason: validReason,
        },
      });

      await writeGxpAudit(tx, {
        module: 'GIAY_CHUNG_NHAN',
        entityType: 'giay_chung_nhan',
        entityId: id,
        action: 'SOFT_DELETE',
        actor,
        oldValue: {
          ten_gcn: existing.ten_gcn,
          so_gcn: existing.so_gcn,
          co_so: existing.co_so?.ten_co_so,
          loai_gcn: existing.loai_gcn?.ten_loai,
          trang_thai: existing.trang_thai,
        },
        newValue: { deleted_at: deletedAt, delete_reason: validReason },
        changedFields: ['deleted_at', 'deleted_by_id', 'delete_reason'],
        reasonForChange: validReason,
      });

      return { message: 'Đã chuyển Giấy chứng nhận sang trạng thái xóa mềm (lưu vết ALCOA+)' };
    });
  }

  async restore(id: number, reason?: string, actor?: GxpActorContext) {
    const existing = await this.prisma.giay_chung_nhan.findFirst({
      where: { id, deleted_at: { not: null } },
      include: { co_so: true, loai_gcn: true },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy Giấy chứng nhận đã xóa mềm');

    return this.prisma.$transaction(async (tx) => {
      const restored = await tx.giay_chung_nhan.update({
        where: { id },
        data: {
          deleted_at: null,
          deleted_by_id: null,
          delete_reason: null,
          updated_by_id: actor?.id ?? null,
        },
        include: { co_so: true, loai_gcn: true, co_quan: true },
      });

      await writeGxpAudit(tx, {
        module: 'GIAY_CHUNG_NHAN',
        entityType: 'giay_chung_nhan',
        entityId: id,
        action: 'RESTORE',
        actor,
        oldValue: {
          deleted_at: existing.deleted_at,
          delete_reason: existing.delete_reason,
        },
        newValue: {
          ten_gcn: restored.ten_gcn,
          so_gcn: restored.so_gcn,
          deleted_at: null,
        },
        changedFields: ['deleted_at'],
        reasonForChange: reason?.trim() || 'Khôi phục bản ghi đã xóa mềm',
      });

      return restored;
    });
  }

  // ==========================================
  // 2. LỊCH SỬ DUY TRÌ / GIA HẠN / CÔNG VĂN
  // ==========================================

  async addLichSu(gcnId: number, dto: any, userId?: number, actor?: GxpActorContext) {
    const gcn = await this.prisma.giay_chung_nhan.findFirst({
      where: { id: gcnId, deleted_at: null },
      include: { loai_gcn: true },
    });
    if (!gcn) throw new NotFoundException('Không tìm thấy Giấy chứng nhận');

    return this.prisma.$transaction(async (tx) => {
      // Nếu là gia hạn / sửa đổi và chọn cập nhật lên GCN hiện hành, lưu vết bản cũ trước
      if (dto.cap_nhat_gcn_hien_hanh && ['GIA_HAN', 'SUA_DOI', 'CAP_MOI'].includes(dto.loai_su_kien)) {
        if (gcn.file_gcn_url || gcn.ngay_cap || gcn.ngay_het_han) {
          await tx.gcn_lich_su_duy_tri.create({
            data: {
              giay_chung_nhan_id: gcnId,
              loai_su_kien: 'LUU_BAN_CU',
              ngay_thuc_hien: gcn.ngay_cap || new Date(),
              hieu_luc_tu: gcn.ngay_cap,
              hieu_luc_den: gcn.ngay_het_han,
              ten_tai_lieu: gcn.file_gcn_ten || `Bản GCN trước (${gcn.so_gcn || gcn.ten_gcn})`,
              duong_dan_url: gcn.file_gcn_url,
              sha256_hash: gcn.file_gcn_sha256,
              ghi_chu: `Lưu tự động khi ${dto.loai_su_kien === 'GIA_HAN' ? 'gia hạn' : 'cập nhật phiên bản mới'}`,
              nguoi_thuc_hien_id: userId ?? null,
            },
          });
        }

        const newStart = parseDate(dto.hieu_luc_tu) || gcn.ngay_cap;
        const newEnd = parseDate(dto.hieu_luc_den);
        const newStatus = computeGcnStatus(newEnd, !newEnd && gcn.vo_thoi_han, null, gcn.loai_gcn.so_ngay_canh_bao);

        await tx.giay_chung_nhan.update({
          where: { id: gcnId },
          data: {
            ngay_cap: newStart,
            ngay_het_han: newEnd,
            vo_thoi_han: newEnd ? false : gcn.vo_thoi_han,
            trang_thai: newStatus,
            file_gcn_ten: dto.ten_tai_lieu || gcn.file_gcn_ten,
            file_gcn_url: dto.duong_dan_url || gcn.file_gcn_url,
            file_gcn_sha256: dto.sha256_hash || gcn.file_gcn_sha256,
            updated_by_id: actor?.id ?? userId ?? null,
          },
        });
      }

      // Nếu là Công văn duy trì có file, tự đồng bộ làm công văn duy trì mới nhất của GCN
      if (dto.loai_su_kien === 'CONG_VAN_DUY_TRI' && dto.duong_dan_url) {
        await tx.giay_chung_nhan.update({
          where: { id: gcnId },
          data: {
            file_cong_van_ten: dto.ten_tai_lieu || 'Công văn duy trì',
            file_cong_van_url: dto.duong_dan_url,
            file_cong_van_sha256: dto.sha256_hash || gcn.file_cong_van_sha256,
            updated_by_id: actor?.id ?? userId ?? null,
          },
        });
      }

      // Nếu là Thu hồi, đổi trạng thái GCN
      if (dto.loai_su_kien === 'THU_HOI') {
        await tx.giay_chung_nhan.update({
          where: { id: gcnId },
          data: { trang_thai: 'DA_THU_HOI', updated_by_id: actor?.id ?? userId ?? null },
        });
      }

      const created = await tx.gcn_lich_su_duy_tri.create({
        data: {
          giay_chung_nhan_id: gcnId,
          loai_su_kien: dto.loai_su_kien || 'DANH_GIA_GIAM_SAT',
          ngay_thuc_hien: parseDate(dto.ngay_thuc_hien) || new Date(),
          hieu_luc_tu: parseDate(dto.hieu_luc_tu),
          hieu_luc_den: parseDate(dto.hieu_luc_den),
          ten_tai_lieu: dto.ten_tai_lieu || null,
          duong_dan_url: dto.duong_dan_url || null,
          sha256_hash: dto.sha256_hash || null,
          ket_qua: dto.ket_qua || null,
          ghi_chu: dto.ghi_chu || null,
          nguoi_thuc_hien_id: userId ?? null,
        },
        include: {
          nguoi_thuc_hien: { select: { id: true, ho_ten: true, email: true } },
        },
      });

      await writeGxpAudit(tx, {
        module: 'GIAY_CHUNG_NHAN',
        entityType: 'gcn_lich_su_duy_tri',
        entityId: created.id,
        action: 'CREATE',
        actor,
        newValue: {
          giay_chung_nhan_id: gcnId,
          ten_gcn: gcn.ten_gcn,
          loai_su_kien: created.loai_su_kien,
          ten_tai_lieu: created.ten_tai_lieu,
          hieu_luc_tu: created.hieu_luc_tu,
          hieu_luc_den: created.hieu_luc_den,
        },
        reasonForChange: dto.ghi_chu || null,
      });

      return created;
    });
  }

  async deleteLichSu(lichSuId: number, reason?: string, actor?: GxpActorContext) {
    const validReason = assertDeleteReason(reason);
    const existing = await this.prisma.gcn_lich_su_duy_tri.findFirst({
      where: { id: lichSuId, deleted_at: null },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy bản ghi lịch sử');

    return this.prisma.$transaction(async (tx) => {
      const deletedAt = new Date();
      await tx.gcn_lich_su_duy_tri.update({
        where: { id: lichSuId },
        data: {
          deleted_at: deletedAt,
          deleted_by_id: actor?.id ?? null,
          delete_reason: validReason,
        },
      });

      await writeGxpAudit(tx, {
        module: 'GIAY_CHUNG_NHAN',
        entityType: 'gcn_lich_su_duy_tri',
        entityId: lichSuId,
        action: 'SOFT_DELETE',
        actor,
        oldValue: existing,
        newValue: { deleted_at: deletedAt, delete_reason: validReason },
        changedFields: ['deleted_at', 'deleted_by_id', 'delete_reason'],
        reasonForChange: validReason,
      });

      return { message: 'Đã xóa mềm bản ghi lịch sử duy trì (lưu vết ALCOA+)' };
    });
  }

  // ==========================================
  // 3. DANH MỤC CƠ SỞ
  // ==========================================

  async getCoSoList() {
    return this.prisma.dm_co_so.findMany({
      include: {
        cong_ty: { select: { id: true, ma_cong_ty: true, ten_cong_ty: true } },
        _count: { select: { giay_chung_nhan: { where: { deleted_at: null } } } },
      },
      orderBy: [{ thu_tu: 'asc' }, { id: 'asc' }],
    });
  }

  async createCoSo(dto: any) {
    if (!dto.ma_co_so?.trim() || !dto.ten_co_so?.trim()) {
      throw new BadRequestException('Vui lòng nhập mã và tên cơ sở');
    }
    return this.prisma.dm_co_so.create({
      data: {
        ma_co_so: dto.ma_co_so.trim().toUpperCase(),
        ten_co_so: dto.ten_co_so.trim(),
        cong_ty_id: dto.cong_ty_id ? Number(dto.cong_ty_id) : null,
        dia_chi: dto.dia_chi || null,
        thu_tu: dto.thu_tu !== undefined ? Number(dto.thu_tu) : 0,
        trang_thai: dto.trang_thai !== undefined ? !!dto.trang_thai : true,
      },
    });
  }

  async updateCoSo(id: number, dto: any) {
    return this.prisma.dm_co_so.update({
      where: { id },
      data: {
        ma_co_so: dto.ma_co_so ? dto.ma_co_so.trim().toUpperCase() : undefined,
        ten_co_so: dto.ten_co_so ? dto.ten_co_so.trim() : undefined,
        cong_ty_id: dto.cong_ty_id !== undefined ? (dto.cong_ty_id ? Number(dto.cong_ty_id) : null) : undefined,
        dia_chi: dto.dia_chi !== undefined ? (dto.dia_chi || null) : undefined,
        thu_tu: dto.thu_tu !== undefined ? Number(dto.thu_tu) : undefined,
        trang_thai: dto.trang_thai !== undefined ? !!dto.trang_thai : undefined,
      },
    });
  }

  async deleteCoSo(id: number) {
    const count = await this.prisma.giay_chung_nhan.count({ where: { co_so_id: id } });
    if (count > 0) {
      throw new BadRequestException(`Cơ sở này đang có ${count} giấy chứng nhận, không thể xóa`);
    }
    await this.prisma.dm_co_so.delete({ where: { id } });
    return { message: 'Đã xóa cơ sở' };
  }

  // ==========================================
  // 4. DANH MỤC LOẠI GIẤY CHỨNG NHẬN
  // ==========================================

  async getLoaiGcnList() {
    return this.prisma.dm_loai_gcn.findMany({
      include: { _count: { select: { giay_chung_nhan: { where: { deleted_at: null } } } } },
      orderBy: [{ thu_tu: 'asc' }, { id: 'asc' }],
    });
  }

  async createLoaiGcn(dto: any) {
    if (!dto.ma_loai?.trim() || !dto.ten_loai?.trim()) {
      throw new BadRequestException('Vui lòng nhập mã và tên loại GCN');
    }
    return this.prisma.dm_loai_gcn.create({
      data: {
        ma_loai: dto.ma_loai.trim().toUpperCase(),
        ten_loai: dto.ten_loai.trim(),
        nhom: dto.nhom || 'PHAP_LY',
        so_ngay_canh_bao: dto.so_ngay_canh_bao !== undefined ? Number(dto.so_ngay_canh_bao) : 60,
        mau_sac: dto.mau_sac || '#10b981',
        thu_tu: dto.thu_tu !== undefined ? Number(dto.thu_tu) : 0,
        trang_thai: dto.trang_thai !== undefined ? !!dto.trang_thai : true,
      },
    });
  }

  async updateLoaiGcn(id: number, dto: any) {
    return this.prisma.dm_loai_gcn.update({
      where: { id },
      data: {
        ma_loai: dto.ma_loai ? dto.ma_loai.trim().toUpperCase() : undefined,
        ten_loai: dto.ten_loai ? dto.ten_loai.trim() : undefined,
        nhom: dto.nhom !== undefined ? dto.nhom : undefined,
        so_ngay_canh_bao: dto.so_ngay_canh_bao !== undefined ? Number(dto.so_ngay_canh_bao) : undefined,
        mau_sac: dto.mau_sac !== undefined ? dto.mau_sac : undefined,
        thu_tu: dto.thu_tu !== undefined ? Number(dto.thu_tu) : undefined,
        trang_thai: dto.trang_thai !== undefined ? !!dto.trang_thai : undefined,
      },
    });
  }

  async deleteLoaiGcn(id: number) {
    const count = await this.prisma.giay_chung_nhan.count({ where: { loai_gcn_id: id } });
    if (count > 0) {
      throw new BadRequestException(`Loại GCN này đang được sử dụng bởi ${count} bản ghi, không thể xóa`);
    }
    await this.prisma.dm_loai_gcn.delete({ where: { id } });
    return { message: 'Đã xóa loại GCN' };
  }

  // ==========================================
  // 5. DANH BẠ CƠ QUAN LIÊN HỆ
  // ==========================================

  async getCoQuanList(search?: string) {
    const where: any = {};
    if (search?.trim()) {
      const kw = search.trim();
      where.OR = [
        { ten_co_quan: { contains: kw } },
        { nguoi_lien_he: { contains: kw } },
        { phong_ban: { contains: kw } },
        { email: { contains: kw } },
        { so_dien_thoai: { contains: kw } },
        { ghi_chu: { contains: kw } },
      ];
    }
    return this.prisma.co_quan_lien_he.findMany({
      where,
      include: { _count: { select: { giay_chung_nhan: { where: { deleted_at: null } } } } },
      orderBy: { id: 'asc' },
    });
  }

  async createCoQuan(dto: any) {
    if (!dto.ten_co_quan?.trim()) {
      throw new BadRequestException('Vui lòng nhập tên cơ quan / tổ chức');
    }
    return this.prisma.co_quan_lien_he.create({
      data: {
        ten_co_quan: dto.ten_co_quan.trim(),
        loai_co_quan: dto.loai_co_quan || 'SO_Y_TE',
        dia_chi: dto.dia_chi || null,
        phong_ban: dto.phong_ban || null,
        nguoi_lien_he: dto.nguoi_lien_he || null,
        so_dien_thoai: dto.so_dien_thoai || null,
        email: dto.email || null,
        ghi_chu: dto.ghi_chu || null,
      },
    });
  }

  async updateCoQuan(id: number, dto: any) {
    return this.prisma.co_quan_lien_he.update({
      where: { id },
      data: {
        ten_co_quan: dto.ten_co_quan !== undefined ? dto.ten_co_quan.trim() : undefined,
        loai_co_quan: dto.loai_co_quan !== undefined ? dto.loai_co_quan : undefined,
        dia_chi: dto.dia_chi !== undefined ? (dto.dia_chi || null) : undefined,
        phong_ban: dto.phong_ban !== undefined ? (dto.phong_ban || null) : undefined,
        nguoi_lien_he: dto.nguoi_lien_he !== undefined ? (dto.nguoi_lien_he || null) : undefined,
        so_dien_thoai: dto.so_dien_thoai !== undefined ? (dto.so_dien_thoai || null) : undefined,
        email: dto.email !== undefined ? (dto.email || null) : undefined,
        ghi_chu: dto.ghi_chu !== undefined ? (dto.ghi_chu || null) : undefined,
      },
    });
  }

  async deleteCoQuan(id: number) {
    await this.prisma.co_quan_lien_he.delete({ where: { id } });
    return { message: 'Đã xóa cơ quan liên hệ' };
  }

  // ==========================================
  // 6. XUẤT EXCEL TỔNG HỢP
  // ==========================================

  async exportExcel(query: any): Promise<Buffer> {
    const list = await this.findAll(query);
    const coQuanList = await this.getCoQuanList();

    const statusLabel: Record<string, string> = {
      CON_HIEU_LUC: 'Còn hiệu lực',
      SAP_HET_HAN: 'Sắp hết hạn',
      HET_HIEU_LUC: 'Hết hiệu lực',
      DA_THU_HOI: 'Đã thu hồi',
      KHONG_CO: 'Không có',
      DANG_GIA_HAN: 'Đang gia hạn',
    };

    const rows = list.map((item, idx) => ({
      'STT': idx + 1,
      'Địa điểm / Cơ sở': item.co_so?.ten_co_so || '',
      'Loại GCN': item.loai_gcn?.ten_loai || '',
      'Tên Giấy chứng nhận': item.ten_gcn,
      'Số GCN': item.so_gcn || '',
      'Mã số GCN': item.ma_so_gcn || '',
      'Phạm vi GCN': item.pham_vi_gcn || '',
      'Lần cấp': item.lan_cap || '',
      'Hiệu lực': item.vo_thoi_han
        ? (item.ngay_cap ? `${formatDateVN(item.ngay_cap)} - ∞` : 'Vô thời hạn')
        : [formatDateVN(item.ngay_cap), formatDateVN(item.ngay_het_han)].filter(Boolean).join(' - '),
      'Trạng thái': statusLabel[item.trang_thai] || item.trang_thai,
      'File GCN': item.file_gcn_ten || '',
      'Công văn duy trì': item.file_cong_van_ten || '',
      'Thời hạn đánh giá duy trì': item.ghi_chu_danh_gia || formatDateVN(item.ngay_danh_gia_tiep_theo),
      'Tháng': item.thang_danh_gia || '',
      'Hạn nộp báo cáo': formatDateVN(item.han_nop_bao_cao),
      'Yêu cầu nộp báo cáo': item.yeu_cau_bao_cao || '',
      'Cơ quan / Tổ chức': item.co_quan?.ten_co_quan || '',
      'Bộ phận phụ trách': item.bo_phan_phu_trach || '',
      'Ghi chú': item.ghi_chu || '',
    }));

    const contactRows = coQuanList.map((cq, idx) => ({
      'STT': idx + 1,
      'Tên Cơ quan / Tổ chức': cq.ten_co_quan,
      'Địa chỉ': cq.dia_chi || '',
      'Người liên hệ': cq.nguoi_lien_he || '',
      'Số điện thoại': cq.so_dien_thoai || '',
      'Phòng ban': cq.phong_ban || '',
      'Email': cq.email || '',
      'Ghi chú': cq.ghi_chu || '',
    }));

    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(rows);
    ws1['!cols'] = [
      { wch: 6 }, { wch: 28 }, { wch: 24 }, { wch: 38 }, { wch: 16 },
      { wch: 18 }, { wch: 34 }, { wch: 16 }, { wch: 24 }, { wch: 15 },
      { wch: 26 }, { wch: 26 }, { wch: 24 }, { wch: 8 }, { wch: 16 },
      { wch: 40 }, { wch: 24 }, { wch: 16 }, { wch: 30 },
    ];
    XLSX.utils.book_append_sheet(wb, ws1, 'Tổng Dược Khoa');

    const ws2 = XLSX.utils.json_to_sheet(contactRows);
    ws2['!cols'] = [
      { wch: 6 }, { wch: 30 }, { wch: 32 }, { wch: 22 }, { wch: 16 },
      { wch: 24 }, { wch: 28 }, { wch: 40 },
    ];
    XLSX.utils.book_append_sheet(wb, ws2, 'Liên hệ');

    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  }
}
