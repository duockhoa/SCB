'use client';

import UploadOrLinkInput from '../../common/UploadOrLinkInput';
import { Input, Label, SelectField } from '@/components/ui/input';

interface Props {
  value: Record<string, any>;
  onChange: (key: string, val: any) => void;
}

export default function FormTbyt({ value, onChange }: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label>Tên TBYT / Chủng loại</Label>
          <Input
            placeholder="Nhập tên TBYT hoặc chủng loại"
            value={value.ten_tbyt_chung_loai || ''}
            onChange={(e) => onChange('ten_tbyt_chung_loai', e.target.value)}
          />
        </div>
        <div>
          <Label>Phân loại</Label>
          <SelectField
            value={value.phan_loai || ''}
            onChange={(e) => onChange('phan_loai', e.target.value)}
          >
            <option value="">-- Chọn phân loại --</option>
            <option value="A">Loại A</option>
            <option value="B">Loại B</option>
            <option value="C">Loại C</option>
            <option value="D">Loại D</option>
          </SelectField>
        </div>
        <div className="sm:col-span-2">
          <Label>Chủ sở hữu</Label>
          <Input
            placeholder="Nhập tên chủ sở hữu"
            value={value.chu_so_huu || ''}
            onChange={(e) => onChange('chu_so_huu', e.target.value)}
          />
        </div>
      </div>

      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-t border-slate-100 pt-3">
        Link Tài Liệu Đặc Thù
      </div>
      <div className="space-y-3">
        {[
          { key: 'phieu_tiep_nhan_url', label: 'Phiếu tiếp nhận' },
          { key: 'tai_lieu_mo_ta_kt_url', label: 'Tài liệu Mô tả Kỹ thuật' },
          { key: 'tieu_chuan_co_so_url', label: 'Tiêu chuẩn Cơ sở' },
          { key: 'nhan_url', label: 'Mẫu nhãn' },
          { key: 'hdsd_url', label: 'Hướng dẫn sử dụng' },
          { key: 'quang_cao_url', label: 'Hồ sơ Quảng cáo' },
        ].map((f) => (
          <div key={f.key}>
            <Label>{f.label}</Label>
            <UploadOrLinkInput
              value={value[f.key] || ''}
              onChange={(v) => onChange(f.key, v)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
