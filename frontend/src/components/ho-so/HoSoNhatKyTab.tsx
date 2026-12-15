'use client';

import { Clock } from 'lucide-react';
import dayjs from 'dayjs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

interface Props {
  nhatKyData?: any[];
}

const ACTION_META: Record<
  string,
  { label: string; variant: 'success' | 'info' | 'purple' | 'warning' | 'destructive' | 'secondary' }
> = {
  CREATE: { label: 'Tạo mới', variant: 'success' },
  UPDATE: { label: 'Cập nhật', variant: 'info' },
  CAP_SO: { label: 'Cấp số', variant: 'info' },
  GIA_HAN: { label: 'Gia hạn', variant: 'purple' },
  THAY_THE: { label: 'Thay thế', variant: 'warning' },
  IMPORT_EXCEL: { label: 'Nhập Excel', variant: 'secondary' },
  SOFT_DELETE: { label: 'Xóa', variant: 'destructive' },
  RESTORE: { label: 'Khôi phục', variant: 'success' },
};

export default function HoSoNhatKyTab({ nhatKyData }: Props) {
  if (!nhatKyData || nhatKyData.length === 0) {
    return (
      <div className="py-8 text-center">
        <Clock className="h-7 w-7 text-slate-300 mx-auto mb-2" />
        <div className="text-xs text-slate-400">Chưa có nhật ký thao tác</div>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-40">Thời gian</TableHead>
          <TableHead className="w-32">Hành động</TableHead>
          <TableHead>Nội dung thao tác</TableHead>
          <TableHead className="w-40">Người thực hiện</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {nhatKyData.map((r) => {
          const meta = ACTION_META[r.hanh_dong] || {
            label: r.hanh_dong,
            variant: 'secondary' as const,
          };
          return (
            <TableRow key={r.id}>
              <TableCell className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                {dayjs(r.created_at).format('DD/MM/YYYY HH:mm:ss')}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <Badge variant={meta.variant}>{meta.label}</Badge>
              </TableCell>
              <TableCell className="text-xs text-slate-700">{r.noi_dung}</TableCell>
              <TableCell className="text-xs font-medium text-slate-800 whitespace-nowrap">
                {r.nguoi_thuc_hien?.ho_ten || 'Hệ thống'}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
