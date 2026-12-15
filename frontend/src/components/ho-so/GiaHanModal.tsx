'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useGiaHan } from '@/hooks/queries/useHoSo';
import type { HoSoChung } from '@/types/ho-so.type';
import LichSuThayDoiFields, { type LichSuFieldsValue } from './LichSuThayDoiFields';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

interface Props {
  open: boolean;
  onCancel: () => void;
  hoSo: HoSoChung;
}

export default function GiaHanModal({ open, onCancel, hoSo }: Props) {
  const { mutate: giaHan, isPending } = useGiaHan();
  const [ngayHetHanMoi, setNgayHetHanMoi] = useState('');
  const [lichSu, setLichSu] = useState<LichSuFieldsValue>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ngayHetHanMoi) {
      toast.warning('Vui lòng chọn ngày hết hạn mới');
      return;
    }

    giaHan(
      {
        id: hoSo.id,
        data: {
          ...lichSu,
          ngay_het_han: ngayHetHanMoi,
          ngay_thay_doi: lichSu.ngay_thay_doi || undefined,
          ngay_phe_duyet: lichSu.ngay_phe_duyet || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success('Gia hạn thành công!');
          setNgayHetHanMoi('');
          setLichSu({});
          onCancel();
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Có lỗi xảy ra');
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Gia hạn hồ sơ: {hoSo.ten_san_pham}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="px-6 py-4 overflow-y-auto space-y-3 flex-1">
            <div>
              <Label>Ngày hết hạn mới *</Label>
              <Input
                type="date"
                required
                value={ngayHetHanMoi}
                onChange={(e) => setNgayHetHanMoi(e.target.value)}
              />
            </div>
            <LichSuThayDoiFields
              value={lichSu}
              onChange={(patch) => setLichSu((p) => ({ ...p, ...patch }))}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onCancel}>Hủy</Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Xác nhận Gia Hạn
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
