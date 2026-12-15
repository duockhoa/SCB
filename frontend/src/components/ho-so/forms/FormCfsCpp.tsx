'use client';

import UploadOrLinkInput from '../../common/UploadOrLinkInput';
import { Input, Label, SelectField } from '@/components/ui/input';

interface Props {
  value: Record<string, any>;
  onChange: (key: string, val: any) => void;
}

export default function FormCfsCpp({ value, onChange }: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label>Loại hình</Label>
          <SelectField
            value={value.loai_hinh || ''}
            onChange={(e) => onChange('loai_hinh', e.target.value)}
          >
            <option value="">-- Chọn loại hình --</option>
            <option value="CPP">CPP</option>
            <option value="CFS">CFS</option>
          </SelectField>
        </div>
        <div>
          <Label>Nước xuất khẩu</Label>
          <Input
            placeholder="Nhập nước xuất khẩu"
            value={value.nuoc_xuat_khau || ''}
            onChange={(e) => onChange('nuoc_xuat_khau', e.target.value)}
          />
        </div>
      </div>

      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-t border-slate-100 pt-3">
        Link Tài Liệu Đặc Thù
      </div>
      <div>
        <Label>Công văn cấp</Label>
        <UploadOrLinkInput
          value={value.cong_van_cap_url || ''}
          onChange={(v) => onChange('cong_van_cap_url', v)}
        />
      </div>
    </div>
  );
}
