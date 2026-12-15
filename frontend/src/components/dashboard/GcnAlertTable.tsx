'use client';

import React from 'react';
import { Eye, FileText, CheckCircle2 } from 'lucide-react';
import dayjs from 'dayjs';
import { GiayChungNhan, gcnService } from '@/services/gcnService';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Props {
  data: GiayChungNhan[];
  onViewDetail: (id: number) => void;
}

const STATUS_META: Record<
  string,
  { label: string; variant: 'success' | 'warning' | 'destructive' | 'info' | 'secondary' }
> = {
  CON_HIEU_LUC: { label: 'Còn hiệu lực', variant: 'success' },
  SAP_HET_HAN: { label: 'Sắp hết hạn', variant: 'warning' },
  HET_HIEU_LUC: { label: 'Hết hiệu lực', variant: 'destructive' },
  DANG_GIA_HAN: { label: 'Đang gia hạn', variant: 'info' },
  DA_THU_HOI: { label: 'Đã thu hồi', variant: 'destructive' },
  KHONG_CO: { label: 'Không có', variant: 'secondary' },
};

function fmtDate(val?: string | null) {
  return val ? dayjs(val).format('DD/MM/YYYY') : '';
}

function getCountdown(ngayHetHan?: string | null, voThoiHan?: boolean) {
  if (voThoiHan || !ngayHetHan) return null;
  const diff = dayjs(ngayHetHan).startOf('day').diff(dayjs().startOf('day'), 'day');
  if (diff < 0) return { text: `Quá hạn ${Math.abs(diff)} ngày`, cls: 'text-red-600 font-medium' };
  if (diff === 0) return { text: 'Hết hạn hôm nay', cls: 'text-red-600 font-semibold' };
  if (diff <= 60) return { text: `Còn ${diff} ngày`, cls: 'text-amber-600 font-medium' };
  return { text: `Còn ${diff} ngày`, cls: 'text-slate-400' };
}

export default function GcnAlertTable({ data, onViewDetail }: Props) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="min-w-[165px]">Cơ sở / Địa điểm</TableHead>
          <TableHead className="min-w-[250px]">Giấy chứng nhận</TableHead>
          <TableHead className="min-w-[185px]">Hiệu lực</TableHead>
          <TableHead className="min-w-[190px]">Đánh giá / Báo cáo</TableHead>
          <TableHead className="min-w-[125px]">Trạng thái</TableHead>
          <TableHead className="w-28 text-right pr-5">Thao tác</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="py-14 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto mb-2" />
              <div className="text-sm font-medium text-slate-700">
                Không có Giấy chứng nhận nào trong mục này
              </div>
            </TableCell>
          </TableRow>
        ) : (
          data.map((r) => {
            const meta = STATUS_META[r.trang_thai] || {
              label: r.trang_thai,
              variant: 'secondary' as const,
            };
            const cd = getCountdown(r.ngay_het_han, r.vo_thoi_han);

            return (
              <TableRow key={r.id}>
                <TableCell className="text-xs font-semibold text-slate-800">
                  {r.co_so?.ten_co_so}
                </TableCell>

                <TableCell>
                  <button
                    type="button"
                    onClick={() => onViewDetail(r.id)}
                    className="block text-left text-xs sm:text-sm font-semibold text-slate-900 hover:text-emerald-700 border-0 bg-transparent p-0 cursor-pointer leading-snug"
                  >
                    {r.ten_gcn}
                  </button>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {r.loai_gcn?.ten_loai && (
                      <Badge variant="outline" className="text-[10px] py-0 max-w-[200px] truncate">
                        {r.loai_gcn.ten_loai}
                      </Badge>
                    )}
                    {r.so_gcn && (
                      <span className="text-[11px] font-mono text-slate-500">Số: {r.so_gcn}</span>
                    )}
                    {r.ma_so_gcn && (
                      <span className="text-[11px] font-mono text-slate-500">Mã số: {r.ma_so_gcn}</span>
                    )}
                    {r.file_gcn_url && (
                      <button
                        type="button"
                        onClick={() => gcnService.openFile(r.file_gcn_url!, r.file_gcn_ten)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline border-0 bg-transparent p-0 cursor-pointer"
                      >
                        <FileText className="h-3 w-3" />
                        PDF
                      </button>
                    )}
                  </div>
                </TableCell>

                <TableCell className="whitespace-nowrap">
                  <div className="text-xs font-medium text-slate-800 tabular-nums">
                    {r.vo_thoi_han
                      ? r.ngay_cap
                        ? `${fmtDate(r.ngay_cap)} – ∞`
                        : 'Vô thời hạn'
                      : r.ngay_cap || r.ngay_het_han
                        ? `${fmtDate(r.ngay_cap)}${r.ngay_het_han ? ` – ${fmtDate(r.ngay_het_han)}` : ''}`
                        : '—'}
                  </div>
                  {cd && (
                    <div className={cn('text-[11px] tabular-nums mt-0.5', cd.cls)}>{cd.text}</div>
                  )}
                </TableCell>

                <TableCell className="text-xs">
                  <div className="space-y-1.5">
                    {(r.ghi_chu_danh_gia || r.ngay_danh_gia_tiep_theo) && (
                      <div className="text-slate-700 leading-snug">
                        {r.ghi_chu_danh_gia || fmtDate(r.ngay_danh_gia_tiep_theo)}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {r.thang_danh_gia && (
                        <Badge variant="info" className="text-[10px] py-0">
                          Tháng {r.thang_danh_gia}
                        </Badge>
                      )}
                      {r.han_nop_bao_cao && (
                        <span className="text-[11px] font-medium text-amber-700 tabular-nums whitespace-nowrap">
                          Nộp BC: {fmtDate(r.han_nop_bao_cao)}
                        </span>
                      )}
                    </div>
                    {!r.ghi_chu_danh_gia &&
                      !r.ngay_danh_gia_tiep_theo &&
                      !r.thang_danh_gia &&
                      !r.han_nop_bao_cao && <span className="text-slate-400">—</span>}
                  </div>
                </TableCell>

                <TableCell className="whitespace-nowrap">
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </TableCell>

                <TableCell className="text-right pr-5">
                  <Button size="xs" variant="outline" onClick={() => onViewDetail(r.id)}>
                    <Eye className="h-3.5 w-3.5" />
                    Xem
                  </Button>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
