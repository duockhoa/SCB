'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import { useCreateHoSo, useUpdateHoSo } from '@/hooks/queries/useHoSo';
import { useCongTyList } from '@/hooks/queries/useCongTy';
import { useLoaiHoSoList, useTinhTrangList } from '@/hooks/queries/useDanhMuc';
import type { HoSoChung, LoaiHoSo } from '@/types/ho-so.type';
import { LOAI_HO_SO_CODE } from '@/constants/loai-ho-so';
import { extractThongTinRieng, getCustomFields } from '@/utils/loai-ho-so';

import FormThuoc from './forms/FormThuoc';
import FormMyPham from './forms/FormMyPham';
import FormTbyt from './forms/FormTbyt';
import FormTpbvskCongBo from './forms/FormTpbvskCongBo';
import FormTpbvskTuCongBo from './forms/FormTpbvskTuCongBo';
import FormCfsCpp from './forms/FormCfsCpp';
import DynamicFieldsForm from './forms/DynamicFieldsForm';
import UploadOrLinkInput from '../common/UploadOrLinkInput';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectField, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

interface Props {
  mode: 'create' | 'edit';
  open: boolean;
  onCancel: () => void;
  initialData?: HoSoChung;
}

const LEGACY_CODES = new Set(Object.values(LOAI_HO_SO_CODE));

const EMPTY_FORM = {
  ma_ho_so: '',
  so_chinh: '',
  ten_san_pham: '',
  loai_ho_so_id: '',
  tinh_trang_id: '',
  cong_ty_so_huu_id: '',
  ngay_cong_bo: '',
  ngay_het_han: '',
  ap_dung_quy_dinh_tam_thoi: false,
  ngay_het_han_quy_dinh: '',
  can_cu_quy_dinh: '',
  tai_lieu_quy_dinh_url: '',
  ghi_chu: '',
  ho_so_luu_url: '',
};

export default function HoSoFormModal({ mode, open, onCancel, initialData }: Props) {
  const { mutate: createHoSo, isPending: creating } = useCreateHoSo();
  const { mutate: updateHoSo, isPending: updating } = useUpdateHoSo();

  const { data: congTyResult } = useCongTyList({ limit: 1000 });
  const dsCongTy = congTyResult?.data || [];

  const { data: loaiHoSoResult } = useLoaiHoSoList(false);
  const loaiHoSoList = useMemo(() => {
    const activeLoaiHoSoList: LoaiHoSo[] = loaiHoSoResult?.data || [];
    if (
      mode === 'edit' &&
      initialData?.loai_ho_so &&
      !activeLoaiHoSoList.some((l) => l.id === initialData.loai_ho_so_id)
    ) {
      return [...activeLoaiHoSoList, initialData.loai_ho_so];
    }
    return activeLoaiHoSoList;
  }, [loaiHoSoResult?.data, mode, initialData]);

  const { data: tinhTrangResult } = useTinhTrangList();
  const tinhTrangList = tinhTrangResult?.data || [];

  const [form, setForm] = useState(EMPTY_FORM);
  const [thongTinRieng, setThongTinRieng] = useState<Record<string, any>>({});

  const currentLoaiHoSoId = form.loai_ho_so_id ? Number(form.loai_ho_so_id) : undefined;
  const currentLoaiObj =
    loaiHoSoList.find((l) => l.id === currentLoaiHoSoId) ||
    (initialData?.loai_ho_so_id === currentLoaiHoSoId ? initialData?.loai_ho_so : undefined);
  const currentMaLoai = currentLoaiObj?.ma_loai;
  const currentCustomFields = getCustomFields(currentLoaiObj);
  const hasLegacyForm = Boolean(currentMaLoai && LEGACY_CODES.has(currentMaLoai));
  const hasSpecificSection = hasLegacyForm || currentCustomFields.length > 0;

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialData) {
      const rawRieng = extractThongTinRieng(initialData);
      const editLoai =
        loaiHoSoList.find((l) => l.id === initialData.loai_ho_so_id) || initialData.loai_ho_so;
      const editCustomFields = getCustomFields(editLoai);
      const riengCopy: Record<string, any> = rawRieng ? { ...rawRieng } : {};

      for (const field of editCustomFields) {
        const val = riengCopy[field.key];
        if (field.type === 'date' && val) {
          riengCopy[field.key] = dayjs(val).format('YYYY-MM-DD');
        }
      }

      setForm({
        ma_ho_so: initialData.ma_ho_so || '',
        so_chinh: initialData.so_chinh || '',
        ten_san_pham: initialData.ten_san_pham || '',
        loai_ho_so_id: initialData.loai_ho_so_id ? String(initialData.loai_ho_so_id) : '',
        tinh_trang_id: initialData.tinh_trang_id ? String(initialData.tinh_trang_id) : '',
        cong_ty_so_huu_id: initialData.cong_ty_so_huu_id ? String(initialData.cong_ty_so_huu_id) : '',
        ngay_cong_bo: initialData.ngay_cong_bo ? dayjs(initialData.ngay_cong_bo).format('YYYY-MM-DD') : '',
        ngay_het_han: initialData.ngay_het_han ? dayjs(initialData.ngay_het_han).format('YYYY-MM-DD') : '',
        ap_dung_quy_dinh_tam_thoi: initialData.ap_dung_quy_dinh_tam_thoi ?? false,
        ngay_het_han_quy_dinh: initialData.ngay_het_han_quy_dinh
          ? dayjs(initialData.ngay_het_han_quy_dinh).format('YYYY-MM-DD')
          : '',
        can_cu_quy_dinh: initialData.can_cu_quy_dinh || '',
        tai_lieu_quy_dinh_url: initialData.tai_lieu_quy_dinh_url || '',
        ghi_chu: initialData.ghi_chu || '',
        ho_so_luu_url: initialData.ho_so_luu_url || '',
      });
      setThongTinRieng(riengCopy);
    } else {
      setForm(EMPTY_FORM);
      setThongTinRieng({});
    }
  }, [open, mode, initialData, loaiHoSoList]);

  const handleLoaiChange = (newLoaiId: string) => {
    if (
      mode === 'edit' &&
      initialData?.loai_ho_so_id &&
      newLoaiId !== String(initialData.loai_ho_so_id)
    ) {
      if (
        !window.confirm(
          'Việc đổi loại hồ sơ sẽ xóa toàn bộ dữ liệu đặc thù đã nhập trước đó. Bạn có chắc chắn muốn đổi?',
        )
      ) {
        return;
      }
    }
    setForm((p) => ({ ...p, loai_ho_so_id: newLoaiId }));
    setThongTinRieng({});
  };

  const updateRieng = (key: string, val: any) => {
    setThongTinRieng((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ma_ho_so.trim() || !form.ten_san_pham.trim() || !form.loai_ho_so_id) {
      toast.warning('Vui lòng nhập Mã hồ sơ, Tên sản phẩm và Loại hồ sơ');
      return;
    }

    const { id: _id, ho_so_chung_id: _cid, ...cleanRieng } = thongTinRieng;

    const payload: any = {
      ma_ho_so: form.ma_ho_so.trim(),
      so_chinh: form.so_chinh.trim() || undefined,
      ten_san_pham: form.ten_san_pham.trim(),
      loai_ho_so_id: Number(form.loai_ho_so_id),
      tinh_trang_id: form.tinh_trang_id ? Number(form.tinh_trang_id) : undefined,
      cong_ty_so_huu_id: form.cong_ty_so_huu_id ? Number(form.cong_ty_so_huu_id) : undefined,
      ngay_cong_bo: form.ngay_cong_bo || undefined,
      ngay_het_han: form.ngay_het_han || (mode === 'edit' ? null : undefined),
      ap_dung_quy_dinh_tam_thoi: form.ap_dung_quy_dinh_tam_thoi,
      ngay_het_han_quy_dinh:
        form.ap_dung_quy_dinh_tam_thoi && form.ngay_het_han_quy_dinh
          ? form.ngay_het_han_quy_dinh
          : null,
      can_cu_quy_dinh: form.ap_dung_quy_dinh_tam_thoi ? form.can_cu_quy_dinh.trim() || null : null,
      tai_lieu_quy_dinh_url: form.ap_dung_quy_dinh_tam_thoi
        ? form.tai_lieu_quy_dinh_url || null
        : null,
      ghi_chu: form.ghi_chu.trim() || undefined,
      ho_so_luu_url: form.ho_so_luu_url || undefined,
      thong_tin_rieng: Object.keys(cleanRieng).length > 0 ? cleanRieng : undefined,
    };

    if (mode === 'create') {
      createHoSo(payload, {
        onSuccess: () => {
          toast.success('Tạo mới hồ sơ thành công!');
          setForm(EMPTY_FORM);
          setThongTinRieng({});
          onCancel();
        },
        onError: (err: any) => {
          const errMsg = Array.isArray(err?.response?.data?.message)
            ? err.response.data.message.join(', ')
            : err?.response?.data?.message || err?.message || 'Lỗi khi tạo mới';
          toast.error(errMsg);
        },
      });
    } else if (initialData?.id) {
      updateHoSo(
        { id: initialData.id, data: payload },
        {
          onSuccess: () => {
            toast.success('Cập nhật hồ sơ thành công!');
            onCancel();
          },
          onError: (err: any) => {
            const errMsg = Array.isArray(err?.response?.data?.message)
              ? err.response.data.message.join(', ')
              : err?.response?.data?.message || err?.message || 'Lỗi khi cập nhật';
            toast.error(errMsg);
          },
        },
      );
    }
  };

  const renderLegacyFields = () => {
    if (!currentMaLoai) return null;
    switch (currentMaLoai) {
      case LOAI_HO_SO_CODE.THUOC:
        return <FormThuoc value={thongTinRieng} onChange={updateRieng} />;
      case LOAI_HO_SO_CODE.MY_PHAM:
        return <FormMyPham value={thongTinRieng} onChange={updateRieng} />;
      case LOAI_HO_SO_CODE.TBYT:
        return <FormTbyt value={thongTinRieng} onChange={updateRieng} />;
      case LOAI_HO_SO_CODE.TPBVSK_CONG_BO:
        return <FormTpbvskCongBo value={thongTinRieng} onChange={updateRieng} />;
      case LOAI_HO_SO_CODE.TPBVSK_TU_CONG_BO:
        return <FormTpbvskTuCongBo value={thongTinRieng} onChange={updateRieng} />;
      case LOAI_HO_SO_CODE.CFS_CPP:
        return <FormCfsCpp value={thongTinRieng} onChange={updateRieng} />;
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? 'Tạo mới Hồ sơ Công bố' : `Cập nhật Hồ sơ: ${initialData?.ma_ho_so || ''}`}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="px-6 py-4 overflow-y-auto space-y-4 flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="hoso-ma">Mã hồ sơ *</Label>
                <Input
                  id="hoso-ma"
                  name="ma_ho_so"
                  required
                  disabled={mode === 'edit'}
                  placeholder="VD: HS-2026-001"
                  value={form.ma_ho_so}
                  onChange={(e) => setForm((p) => ({ ...p, ma_ho_so: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="hoso-so-chinh">Số công bố / Đăng ký</Label>
                <Input
                  id="hoso-so-chinh"
                  name="so_chinh"
                  placeholder="Nhập số công bố (nếu có)"
                  value={form.so_chinh}
                  onChange={(e) => setForm((p) => ({ ...p, so_chinh: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="hoso-ten-sp">Tên sản phẩm *</Label>
              <Input
                id="hoso-ten-sp"
                name="ten_san_pham"
                required
                placeholder="Nhập tên sản phẩm"
                value={form.ten_san_pham}
                onChange={(e) => setForm((p) => ({ ...p, ten_san_pham: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="hoso-loai">Loại hồ sơ *</Label>
                <SelectField
                  id="hoso-loai"
                  name="loai_ho_so_id"
                  required
                  value={form.loai_ho_so_id}
                  onChange={(e) => handleLoaiChange(e.target.value)}
                >
                  <option value="">-- Chọn loại hồ sơ --</option>
                  {loaiHoSoList.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.ten_loai}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div>
                <Label htmlFor="hoso-tinh-trang">Trạng thái</Label>
                <SelectField
                  id="hoso-tinh-trang"
                  name="tinh_trang_id"
                  value={form.tinh_trang_id}
                  onChange={(e) => setForm((p) => ({ ...p, tinh_trang_id: e.target.value }))}
                >
                  <option value="">-- Chọn trạng thái --</option>
                  {tinhTrangList.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.ten_tinh_trang}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div>
                <Label htmlFor="hoso-cong-ty">Công ty sở hữu</Label>
                <Input
                  id="hoso-cong-ty"
                  name="cong_ty_so_huu"
                  list="hoso-cong-ty-datalist"
                  placeholder="Gõ tên công ty để tìm nhanh..."
                  value={
                    dsCongTy.find((ct: any) => String(ct.id) === String(form.cong_ty_so_huu_id))
                      ?.ten_cong_ty || ''
                  }
                  onChange={(e) => {
                    const text = e.target.value;
                    const matched = dsCongTy.find(
                      (ct: any) => ct.ten_cong_ty.toLowerCase() === text.trim().toLowerCase(),
                    );
                    setForm((p) => ({ ...p, cong_ty_so_huu_id: matched ? String(matched.id) : '' }));
                  }}
                />
                <datalist id="hoso-cong-ty-datalist">
                  {dsCongTy.map((ct: any) => (
                    <option key={ct.id} value={ct.ten_cong_ty} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="hoso-ngay-cb">Ngày công bố / cấp</Label>
                <Input
                  id="hoso-ngay-cb"
                  name="ngay_cong_bo"
                  type="date"
                  value={form.ngay_cong_bo}
                  onChange={(e) => setForm((p) => ({ ...p, ngay_cong_bo: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="hoso-ngay-hh">Ngày hết hạn</Label>
                <Input
                  id="hoso-ngay-hh"
                  name="ngay_het_han"
                  type="date"
                  value={form.ngay_het_han}
                  onChange={(e) => setForm((p) => ({ ...p, ngay_het_han: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
              <span className="text-xs font-medium text-slate-700">
                Áp dụng quy định tạm thời duy trì hiệu lực
              </span>
              <Switch
                checked={form.ap_dung_quy_dinh_tam_thoi}
                onCheckedChange={(v) => setForm((p) => ({ ...p, ap_dung_quy_dinh_tam_thoi: v }))}
              />
            </div>

            {form.ap_dung_quy_dinh_tam_thoi && (
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Căn cứ quy định</Label>
                    <Input
                      placeholder="VD: NĐ 07/2023, NQ 80/2023..."
                      value={form.can_cu_quy_dinh}
                      onChange={(e) => setForm((p) => ({ ...p, can_cu_quy_dinh: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Hạn hiệu lực theo quy định</Label>
                    <Input
                      type="date"
                      value={form.ngay_het_han_quy_dinh}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, ngay_het_han_quy_dinh: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div>
                  <Label>Văn bản quy định đính kèm</Label>
                  <UploadOrLinkInput
                    value={form.tai_lieu_quy_dinh_url}
                    onChange={(v) => setForm((p) => ({ ...p, tai_lieu_quy_dinh_url: v }))}
                  />
                </div>
              </div>
            )}

            <div>
              <Label>Hồ sơ lưu trữ (URL / File)</Label>
              <UploadOrLinkInput
                value={form.ho_so_luu_url}
                onChange={(v) => setForm((p) => ({ ...p, ho_so_luu_url: v }))}
              />
            </div>

            <div>
              <Label htmlFor="hoso-ghi-chu">Ghi chú</Label>
              <Textarea
                id="hoso-ghi-chu"
                name="ghi_chu"
                rows={2}
                placeholder="Nhập ghi chú thêm nếu có..."
                value={form.ghi_chu}
                onChange={(e) => setForm((p) => ({ ...p, ghi_chu: e.target.value }))}
              />
            </div>

            {hasSpecificSection && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Thông tin đặc thù ({currentLoaiObj?.ten_loai})
                </div>
                {renderLegacyFields()}
                {currentCustomFields.length > 0 && (
                  <DynamicFieldsForm
                    fields={currentCustomFields}
                    value={thongTinRieng}
                    onChange={updateRieng}
                  />
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onCancel}>Hủy</Button>
            <Button type="submit" disabled={creating || updating}>
              {(creating || updating) && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'create' ? 'Thêm mới' : 'Lưu thay đổi'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
