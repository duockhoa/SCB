'use client';

import React from 'react';
import MultiUploadOrLinkInput from '../common/MultiUploadOrLinkInput';
import { Input, Label, SelectField, Textarea } from '@/components/ui/input';

export interface LichSuFieldsValue {
  lan_thu?: number | string;
  ngay_thay_doi?: string;
  noi_dung_thay_doi?: string;
  ma_so_tham_chieu?: string;
  ngay_phe_duyet?: string;
  tinh_trang?: string;
  cong_van_url?: string;
  ghi_chu?: string;
}

interface Props {
  title?: string;
  value: LichSuFieldsValue;
  onChange: (patch: Partial<LichSuFieldsValue>) => void;
}

export default function LichSuThayDoiFields({
  title = 'Thông tin Lịch sử / Thay đổi',
  value,
  onChange,
}: Props) {
  return (
    <div className="space-y-3 pt-2">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-t border-slate-100 pt-3">
        {title}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label>Lần thay đổi thứ</Label>
          <Input
            type="number"
            min={1}
            placeholder="Tự động nếu để trống"
            value={value.lan_thu ?? ''}
            onChange={(e) => onChange({ lan_thu: e.target.value ? Number(e.target.value) : undefined })}
          />
        </div>
        <div>
          <Label>Ngày thay đổi / phê duyệt</Label>
          <Input
            type="date"
            value={value.ngay_thay_doi || ''}
            onChange={(e) => onChange({ ngay_thay_doi: e.target.value })}
          />
        </div>
      </div>

      <div>
        <Label>Nội dung thay đổi chi tiết</Label>
        <Textarea
          rows={2}
          placeholder="Nhập chi tiết nội dung thay đổi/bổ sung"
          value={value.noi_dung_thay_doi || ''}
          onChange={(e) => onChange({ noi_dung_thay_doi: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label>Mã số (Quyết định/Công văn)</Label>
          <Input
            placeholder="Ví dụ: 1099/TĐTN"
            value={value.ma_so_tham_chieu || ''}
            onChange={(e) => onChange({ ma_so_tham_chieu: e.target.value })}
          />
        </div>
        <div>
          <Label>Ngày (Quyết định/Công văn)</Label>
          <Input
            type="date"
            value={value.ngay_phe_duyet || ''}
            onChange={(e) => onChange({ ngay_phe_duyet: e.target.value })}
          />
        </div>
      </div>

      <div>
        <Label>Tình trạng phê duyệt</Label>
        <SelectField
          value={value.tinh_trang || ''}
          onChange={(e) => onChange({ tinh_trang: e.target.value || undefined })}
        >
          <option value="">-- Chọn tình trạng --</option>
          <option value="DA_PHE_DUYET">Đã phê duyệt</option>
          <option value="CHUA_PHE_DUYET">Chưa phê duyệt</option>
          <option value="DANG_XU_LY">Đang xử lý</option>
        </SelectField>
      </div>

      <div>
        <Label>Link Công văn phê duyệt / File đính kèm</Label>
        <MultiUploadOrLinkInput
          value={value.cong_van_url || ''}
          onChange={(v) => onChange({ cong_van_url: v })}
          placeholder="Dán link hoặc tải file đính kèm lên"
        />
      </div>

      <div>
        <Label>Ghi chú thêm</Label>
        <Textarea
          rows={2}
          placeholder="Ghi chú"
          value={value.ghi_chu || ''}
          onChange={(e) => onChange({ ghi_chu: e.target.value })}
        />
      </div>
    </div>
  );
}
