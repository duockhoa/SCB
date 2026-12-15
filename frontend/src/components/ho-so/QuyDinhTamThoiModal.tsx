'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Info, Loader2 } from 'lucide-react';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import { useApDungQuyDinh } from '@/hooks/queries/useHoSo';
import type { HoSoChung } from '@/types/ho-so.type';
import UploadOrLinkInput from '../common/UploadOrLinkInput';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

interface Props {
  open: boolean;
  onCancel: () => void;
  hoSo: HoSoChung;
}

export default function QuyDinhTamThoiModal({ open, onCancel, hoSo }: Props) {
  const { mutate: apDungQuyDinh, isPending } = useApDungQuyDinh();
  const [apDung, setApDung] = useState(false);
  const [canCu, setCanCu] = useState('');
  const [ngayHetHanQd, setNgayHetHanQd] = useState('');
  const [taiLieuUrl, setTaiLieuUrl] = useState('');
  const [ghiChu, setGhiChu] = useState('');

  useEffect(() => {
    if (open && hoSo) {
      setApDung(hoSo.ap_dung_quy_dinh_tam_thoi ?? false);
      setCanCu(hoSo.can_cu_quy_dinh || '');
      setNgayHetHanQd(
        hoSo.ngay_het_han_quy_dinh ? dayjs(hoSo.ngay_het_han_quy_dinh).format('YYYY-MM-DD') : '',
      );
      setTaiLieuUrl(hoSo.tai_lieu_quy_dinh_url || '');
      setGhiChu('');
    }
  }, [open, hoSo]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (apDung && !canCu.trim()) {
      toast.warning('Vui lòng nhập căn cứ quy định (VD: NĐ 07/2023, NQ 80/2023)');
      return;
    }

    const payload = {
      ap_dung_quy_dinh_tam_thoi: apDung,
      ngay_het_han_quy_dinh: apDung && ngayHetHanQd ? ngayHetHanQd : null,
      can_cu_quy_dinh: apDung ? canCu.trim() : null,
      tai_lieu_quy_dinh_url: apDung ? taiLieuUrl || null : null,
      ghi_chu: ghiChu.trim() || undefined,
    };

    apDungQuyDinh(
      { id: hoSo.id, data: payload },
      {
        onSuccess: () => {
          toast.success(
            apDung
              ? 'Đã áp dụng quy định tạm thời duy trì hiệu lực hồ sơ!'
              : 'Đã hủy áp dụng quy định tạm thời!',
          );
          onCancel();
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật quy định');
        },
      },
    );
  };

  const ngayHetHanGoc = hoSo.ngay_het_han
    ? dayjs(hoSo.ngay_het_han).format('DD/MM/YYYY')
    : 'Không xác định';

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Quy định tạm thời duy trì hiệu lực số công bố
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="px-6 py-4 overflow-y-auto space-y-4 flex-1">
            <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs text-slate-700">
              <Info className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div>
                  <strong>Hồ sơ:</strong> {hoSo.ten_san_pham} ({hoSo.ma_ho_so})
                </div>
                <div>
                  <strong>Hạn sử dụng gốc:</strong>{' '}
                  <span className="font-semibold text-red-600">{ngayHetHanGoc}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
              <span className="text-xs font-medium text-slate-800">
                Áp dụng quy định cho phép tiếp tục sử dụng số công bố
              </span>
              <Switch checked={apDung} onCheckedChange={setApDung} />
            </div>

            {apDung && (
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-3">
                <div>
                  <Label>Căn cứ pháp lý / Văn bản quy định *</Label>
                  <Input
                    required
                    placeholder="VD: Nghị quyết 80/2023/QH15, Nghị định 07/2023/NĐ-CP..."
                    value={canCu}
                    onChange={(e) => setCanCu(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Hạn hiệu lực theo quy định (không bắt buộc)</Label>
                  <Input
                    type="date"
                    value={ngayHetHanQd}
                    onChange={(e) => setNgayHetHanQd(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Tài liệu / Công văn quy định đính kèm</Label>
                  <UploadOrLinkInput
                    value={taiLieuUrl}
                    onChange={setTaiLieuUrl}
                    placeholder="Dán link hoặc tải file công văn/văn bản quy định..."
                  />
                </div>
                <div>
                  <Label>Ghi chú nội bộ</Label>
                  <Textarea
                    rows={2}
                    value={ghiChu}
                    onChange={(e) => setGhiChu(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onCancel}>Đóng</Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Lưu thiết lập
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
