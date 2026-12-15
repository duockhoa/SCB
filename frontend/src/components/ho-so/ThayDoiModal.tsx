'use client';

import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useThayDoi } from '@/hooks/queries/useHoSo';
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

interface Props {
  open: boolean;
  onCancel: () => void;
  hoSo: HoSoChung;
}

export default function ThayDoiModal({ open, onCancel, hoSo }: Props) {
  const { mutate: thayDoi, isPending } = useThayDoi();
  const [lichSu, setLichSu] = useState<LichSuFieldsValue>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    thayDoi(
      {
        id: hoSo.id,
        data: {
          ...lichSu,
          ngay_thay_doi: lichSu.ngay_thay_doi || undefined,
          ngay_phe_duyet: lichSu.ngay_phe_duyet || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success('Thêm lịch sử thay đổi thành công!');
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
          <DialogTitle>Thêm lịch sử thay đổi: {hoSo.ten_san_pham}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="px-6 py-4 overflow-y-auto flex-1">
            <LichSuThayDoiFields
              title="Thông tin chi tiết thay đổi"
              value={lichSu}
              onChange={(patch) => setLichSu((p) => ({ ...p, ...patch }))}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onCancel}>Hủy</Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
