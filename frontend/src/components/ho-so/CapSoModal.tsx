'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useCapSo } from '@/hooks/queries/useHoSo';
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

export default function CapSoModal({ open, onCancel, hoSo }: Props) {
  const { mutate: capSo, isPending } = useCapSo();
  const [soChinh, setSoChinh] = useState('');
  const [ngayCongBo, setNgayCongBo] = useState('');
  const [ngayHetHan, setNgayHetHan] = useState('');
  const [lichSu, setLichSu] = useState<LichSuFieldsValue>({});

  const reset = () => {
    setSoChinh('');
    setNgayCongBo('');
    setNgayHetHan('');
    setLichSu({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!soChinh.trim() || !ngayCongBo) {
      toast.warning('Vui lòng nhập Số công bố và Ngày công bố');
      return;
    }

    capSo(
      {
        id: hoSo.id,
        data: {
          ...lichSu,
          so_chinh: soChinh.trim(),
          ngay_cong_bo: ngayCongBo,
          ngay_het_han: ngayHetHan || undefined,
          ngay_thay_doi: lichSu.ngay_thay_doi || undefined,
          ngay_phe_duyet: lichSu.ngay_phe_duyet || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success('Cấp số thành công!');
          reset();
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
          <DialogTitle>Cấp số công bố: {hoSo.ten_san_pham}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="px-6 py-4 overflow-y-auto space-y-3 flex-1">
            <div>
              <Label>Số công bố *</Label>
              <Input
                required
                placeholder="Nhập số công bố"
                value={soChinh}
                onChange={(e) => setSoChinh(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Ngày công bố *</Label>
                <Input
                  type="date"
                  required
                  value={ngayCongBo}
                  onChange={(e) => setNgayCongBo(e.target.value)}
                />
              </div>
              <div>
                <Label>Ngày hết hạn</Label>
                <Input
                  type="date"
                  value={ngayHetHan}
                  onChange={(e) => setNgayHetHan(e.target.value)}
                />
              </div>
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
              Xác nhận
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
