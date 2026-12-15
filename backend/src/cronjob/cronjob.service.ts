import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../prisma/prisma.service';
import { EXPIRY_STATUSES, expiryStatus, reminderDate, todayInVietnam, ExpiryConfig, DEFAULT_EXPIRY_CONFIG, effectiveExpiryDate } from '../ho-so/expiry';
import { computeGcnStatus } from '../giay-chung-nhan/giay-chung-nhan.service';

@Injectable()
export class CronjobService {
  private readonly logger = new Logger(CronjobService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT, { timeZone: 'Asia/Ho_Chi_Minh' })
  async handleExpirationCheck() {
    const today = todayInVietnam();
    const statuses = await this.prisma.dm_tinh_trang.findMany({
      where: { ma_tinh_trang: { in: EXPIRY_STATUSES } },
    });
    const ids = new Map(statuses.map((status) => [status.ma_tinh_trang, status.id]));
    for (const code of EXPIRY_STATUSES) {
      if (!ids.has(code)) throw new InternalServerErrorException(`Thiếu trạng thái hồ sơ ${code}`);
    }

    const loaiHoSoList = await this.prisma.dm_loai_ho_so.findMany({
      select: { id: true, thoi_gian_canh_bao: true, don_vi_canh_bao: true },
    });
    const typeConfigMap = new Map<number, ExpiryConfig>(
      loaiHoSoList.map((l) => [l.id, { value: l.thoi_gian_canh_bao ?? 6, unit: l.don_vi_canh_bao ?? 'THANG' }])
    );

    let cursor = 0;
    let changed = 0;
    for (;;) {
      const dossiers = await this.prisma.ho_so_chung.findMany({
        where: { id: { gt: cursor }, deleted_at: null, tinh_trang_id: { in: [...ids.values()] } },
        select: {
          id: true, ma_ho_so: true, ten_san_pham: true, so_chinh: true,
          ngay_het_han: true, ngay_nhac_han: true, tinh_trang_id: true, loai_ho_so_id: true,
          ap_dung_quy_dinh_tam_thoi: true, ngay_het_han_quy_dinh: true, can_cu_quy_dinh: true,
        },
        orderBy: { id: 'asc' },
        take: 200,
      });
      if (!dossiers.length) break;
      cursor = dossiers[dossiers.length - 1].id;

      for (const dossier of dossiers) {
        const effectiveExpiry = effectiveExpiryDate(
          dossier.ngay_het_han,
          dossier.ap_dung_quy_dinh_tam_thoi,
          dossier.ngay_het_han_quy_dinh
        );
        if (!effectiveExpiry) continue;
        const config = typeConfigMap.get(dossier.loai_ho_so_id) || DEFAULT_EXPIRY_CONFIG;
        const code = expiryStatus(effectiveExpiry, config, today);
        const nextId = ids.get(code)!;
        const nextReminder = reminderDate(effectiveExpiry, config);
        if (dossier.tinh_trang_id === nextId &&
          dossier.ngay_nhac_han?.getTime() === nextReminder?.getTime()) continue;

        const transitioned = dossier.tinh_trang_id !== nextId;
        const updated = await this.prisma.$transaction(async (tx) => {
          const result = await tx.ho_so_chung.updateMany({
            where: {
              id: dossier.id,
              tinh_trang_id: dossier.tinh_trang_id,
              ngay_het_han: dossier.ngay_het_han,
            },
            data: { tinh_trang_id: nextId, ngay_nhac_han: nextReminder },
          });
          if (result.count && transitioned && code === 'SAP_HET_HAN') {
            const extraNote = dossier.ap_dung_quy_dinh_tam_thoi
              ? ` theo quy định tạm thời (${dossier.can_cu_quy_dinh || 'Quy định'})`
              : '';
            await tx.nhac_han_ho_so.create({
              data: {
                ho_so_chung_id: dossier.id,
                loai_nhac: 'SAP_HET_HAN',
                ngay_nhac: today,
                noi_dung: `Hồ sơ ${dossier.ma_ho_so} sắp hết hạn${extraNote} vào ${effectiveExpiry?.toISOString().slice(0, 10)}.`,
              },
            });
          }
          return result.count;
        });
        if (!updated) continue;
        changed++;
        if (transitioned && code !== 'CON_HIEU_LUC') {
          this.eventEmitter.emit('hoSo.expiryChanged', {
            id: dossier.id,
            ma_ho_so: dossier.ma_ho_so,
            ten_san_pham: dossier.ten_san_pham,
            so_chinh: dossier.so_chinh,
            action: code,
            eventName: code === 'SAP_HET_HAN' ? 'HO_SO_SAP_HET_HAN' : 'HO_SO_DA_HET_HAN',
            time: new Date(),
          });
        }
      }
    }
    this.logger.log(`Đã đối soát hạn hồ sơ ngày ${today.toISOString().slice(0, 10)}: ${changed} hồ sơ cập nhật.`);
    await this.handleGcnExpirationCheck();
  }

  async handleGcnExpirationCheck() {
    const gcnList = await this.prisma.giay_chung_nhan.findMany({
      where: {
        deleted_at: null,
        vo_thoi_han: false,
        ngay_het_han: { not: null },
        trang_thai: { in: ['CON_HIEU_LUC', 'SAP_HET_HAN', 'HET_HIEU_LUC'] },
      },
      include: { co_so: true, loai_gcn: true },
    });

    let updatedCount = 0;
    for (const gcn of gcnList) {
      const nextStatus = computeGcnStatus(
        gcn.ngay_het_han,
        gcn.vo_thoi_han,
        gcn.trang_thai,
        gcn.loai_gcn?.so_ngay_canh_bao ?? 60,
      );
      if (nextStatus === gcn.trang_thai) continue;

      await this.prisma.giay_chung_nhan.update({
        where: { id: gcn.id },
        data: { trang_thai: nextStatus },
      });
      updatedCount++;

      if (nextStatus === 'SAP_HET_HAN' || nextStatus === 'HET_HIEU_LUC') {
        this.eventEmitter.emit('gcn.expiryChanged', {
          id: gcn.id,
          ten_gcn: gcn.ten_gcn,
          so_gcn: gcn.so_gcn,
          co_so: gcn.co_so?.ten_co_so,
          ngay_het_han: gcn.ngay_het_han,
          eventName: nextStatus === 'SAP_HET_HAN' ? 'GCN_SAP_HET_HAN' : 'GCN_DA_HET_HAN',
          time: new Date(),
        });
      }
    }
    this.logger.log(`Đã đối soát hạn Giấy chứng nhận: ${updatedCount} bản ghi cập nhật.`);
  }
}
