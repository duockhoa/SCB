'use client';

import { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useThayThe } from '@/hooks/queries/useHoSo';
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

export default function ThayTheModal({ open, onCancel, hoSo }: Props) {
  const { mutate: thayThe, isPending } = useThayThe();
  const [maHoSoMoi, setMaHoSoMoi] = useState('');
  const [soChinhMoi, setSoChinhMoi] = useState('');
  const [ngayCongBo, setNgayCongBo] = useState('');
  const [ngayHetHan, setNgayHetHan] = useState('');
  const [lichSu, setLichSu] = useState<LichSuFieldsValue>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!maHoSoMoi.trim() || !soChinhMoi.trim() || !ngayCongBo) {
      toast.warning('Vui lòng nhập đầy đủ Mã hồ sơ mới, Số công bố mới và Ngày công bố');
      return;
    }

    thayThe(
      {
        id: hoSo.id,
        data: {
          ...lichSu,
          ten_san_pham: hoSo.ten_san_pham,
          ma_ho_so_moi: maHoSoMoi.trim(),
          so_chinh_moi: soChinhMoi.trim(),
          ngay_cong_bo: ngayCongBo,
          ngay_het_han: ngayHetHan || undefined,
          ngay_thay_doi: lichSu.ngay_thay_doi || undefined,
          ngay_phe_duyet: lichSu.ngay_phe_duyet || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success('Thay thế thành công! Hồ sơ cũ đã chuyển trạng thái Bị thay thế.');
          setMaHoSoMoi('');
          setSoChinhMoi('');
          setNgayCongBo('');
          setNgayHetHan('');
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
          <DialogTitle>Thay thế hồ sơ: {hoSo.ten_san_pham}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="px-6 py-4 overflow-y-auto space-y-3 flex-1">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Thao tác này sẽ tạo một hồ sơ mới và cập nhật trạng thái hồ sơ hiện tại thành{' '}
                <strong>Bị thay thế</strong>.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Mã hồ sơ mới *</Label>
                <Input
                  required
                  placeholder="Nhập mã hồ sơ mới"
                  value={maHoSoMoi}
                  onChange={(e) => setMaHoSoMoi(e.target.value)}
                />
              </div>
              <div>
                <Label>Số công bố / đăng ký mới *</Label>
                <Input
                  required
                  placeholder="Nhập số công bố mới"
                  value={soChinhMoi}
                  onChange={(e) => setSoChinhMoi(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Ngày công bố mới *</Label>
                <Input
                  type="date"
                  required
                  value={ngayCongBo}
                  onChange={(e) => setNgayCongBo(e.target.value)}
                />
              </div>
              <div>
                <Label>Ngày hết hạn mới</Label>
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
              Thực hiện Thay Thế
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
