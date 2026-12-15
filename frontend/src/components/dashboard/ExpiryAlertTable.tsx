'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, Clock, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import dayjs from 'dayjs';
import type { HoSoChung } from '@/types/ho-so.type';
import GiaHanModal from '@/components/ho-so/GiaHanModal';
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
  data: HoSoChung[];
  total?: number;
  page?: number;
  onPageChange?: (page: number) => void;
}

function getCountdown(dateStr?: string | null) {
  if (!dateStr) return null;
  const diff = dayjs(dateStr).startOf('day').diff(dayjs().startOf('day'), 'day');
  if (diff < 0) return { diff, text: `Quá hạn ${Math.abs(diff)} ngày`, cls: 'text-red-600 font-medium' };
  if (diff === 0) return { diff, text: 'Hết hạn hôm nay', cls: 'text-red-600 font-semibold' };
  if (diff <= 90) return { diff, text: `Còn ${diff} ngày`, cls: 'text-amber-600 font-medium' };
  return { diff, text: `Còn ${diff} ngày`, cls: 'text-slate-400' };
}

function getStatusVariant(code?: string): 'success' | 'warning' | 'destructive' | 'info' | 'purple' | 'secondary' {
  switch (code) {
    case 'CON_HIEU_LUC': return 'success';
    case 'SAP_HET_HAN': return 'warning';
    case 'DA_HET_HAN': return 'destructive';
    case 'DANG_XU_LY': return 'info';
    case 'DA_THAY_THE': return 'purple';
    default: return 'secondary';
  }
}

export default function ExpiryAlertTable({ data, total, page = 1, onPageChange }: Props) {
  const router = useRouter();
  const [openGiaHan, setOpenGiaHan] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selectedHoSo = data.find((hs) => hs.id === selectedId);
  const pageSize = 20;
  const totalCount = total ?? data.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[280px]">Tên sản phẩm / Loại hồ sơ</TableHead>
            <TableHead className="min-w-[155px]">Số công bố</TableHead>
            <TableHead className="min-w-[155px]">Ngày hết hạn</TableHead>
            <TableHead className="min-w-[130px]">Trạng thái</TableHead>
            <TableHead className="w-44 text-right pr-5">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="py-14 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto mb-2" />
                <div className="text-sm font-medium text-slate-700">
                  Không có hồ sơ nào trong mục này
                </div>
              </TableCell>
            </TableRow>
          ) : (
            data.map((record) => {
              const effectiveDate =
                record.ap_dung_quy_dinh_tam_thoi && record.ngay_het_han_quy_dinh
                  ? record.ngay_het_han_quy_dinh
                  : record.ngay_het_han;
              const cd = getCountdown(effectiveDate);
              const isOverdueByDate =
                cd !== null && cd.diff < 0 && record.tinh_trang?.ma_tinh_trang === 'SAP_HET_HAN';
              const showDistinctMaHs = record.ma_ho_so && record.ma_ho_so !== record.so_chinh;

              return (
                <TableRow key={record.id}>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => router.push(`/ho-so?id=${record.id}`)}
                      className="block text-left border-0 bg-transparent p-0 cursor-pointer group"
                    >
                      <div className="text-sm font-medium text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-2 leading-snug">
                        {record.ten_san_pham}
                      </div>
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      {record.loai_ho_so && (
                        <Badge variant="outline" className="text-[10px] py-0">
                          {record.loai_ho_so.ten_loai}
                        </Badge>
                      )}
                      {showDistinctMaHs && (
                        <span className="text-[11px] font-mono text-slate-400">
                          {record.ma_ho_so}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="text-xs font-mono text-slate-700 whitespace-nowrap">
                    {record.so_chinh || <span className="text-slate-400 font-sans">Chưa cấp</span>}
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    <div className="text-xs font-semibold text-slate-800 tabular-nums">
                      {record.ngay_het_han ? dayjs(record.ngay_het_han).format('DD/MM/YYYY') : '—'}
                    </div>
                    {record.ap_dung_quy_dinh_tam_thoi && record.ngay_het_han_quy_dinh && (
                      <Badge variant="purple" className="mt-1 text-[10px] py-0">
                        Hiệu lực QĐ: {dayjs(record.ngay_het_han_quy_dinh).format('DD/MM/YYYY')}
                      </Badge>
                    )}
                    {cd && (
                      <div className={cn('text-[11px] tabular-nums mt-0.5', cd.cls)}>{cd.text}</div>
                    )}
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    {isOverdueByDate ? (
                      <Badge variant="destructive">Quá hạn</Badge>
                    ) : (
                      <Badge variant={getStatusVariant(record.tinh_trang?.ma_tinh_trang)}>
                        {record.tinh_trang?.ten_tinh_trang || '—'}
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell className="text-right pr-5">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => router.push(`/ho-so?id=${record.id}`)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Xem
                      </Button>
                      {(record.tinh_trang?.ma_tinh_trang === 'SAP_HET_HAN' ||
                        record.tinh_trang?.ma_tinh_trang === 'DA_HET_HAN') && (
                        <Button
                          size="xs"
                          variant="outline"
                          className="border-amber-200 bg-amber-50/60 text-amber-800 hover:bg-amber-100/80"
                          onClick={() => {
                            setSelectedId(record.id);
                            setOpenGiaHan(true);
                          }}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Gia hạn
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {data.length > 0 && (
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/40 px-5 py-2.5 text-xs text-slate-500">
          <span className="tabular-nums">
            Hiển thị {data.length} / {totalCount} hồ sơ
            {totalPages > 1 ? ` • Trang ${page} / ${totalPages}` : ''}
          </span>
          {totalPages > 1 && onPageChange && (
            <div className="flex items-center gap-1.5">
              <Button
                size="xs"
                variant="outline"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Trước
              </Button>
              <Button
                size="xs"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                Sau
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      )}

      {selectedHoSo && (
        <GiaHanModal
          open={openGiaHan}
          hoSo={selectedHoSo}
          onCancel={() => {
            setOpenGiaHan(false);
            setSelectedId(null);
          }}
        />
      )}
    </>
  );
}
