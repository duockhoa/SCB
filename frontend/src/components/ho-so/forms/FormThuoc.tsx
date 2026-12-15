'use client';

import UploadOrLinkInput from '../../common/UploadOrLinkInput';
import { Input, Label, Textarea } from '@/components/ui/input';

interface Props {
  value: Record<string, any>;
  onChange: (key: string, val: any) => void;
}

export default function FormThuoc({ value, onChange }: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <Label>Hoạt chất - Hàm lượng</Label>
          <Textarea
            rows={2}
            placeholder="Nhập hoạt chất và hàm lượng"
            value={value.hoat_chat_ham_luong || ''}
            onChange={(e) => onChange('hoat_chat_ham_luong', e.target.value)}
          />
        </div>
        <div>
          <Label>Dạng bào chế</Label>
          <Input
            placeholder="Nhập dạng bào chế"
            value={value.bao_che || ''}
            onChange={(e) => onChange('bao_che', e.target.value)}
          />
        </div>
        <div>
          <Label>Quy cách đóng gói</Label>
          <Input
            placeholder="Nhập quy cách đóng gói"
            value={value.quy_cach_dong_goi || ''}
            onChange={(e) => onChange('quy_cach_dong_goi', e.target.value)}
          />
        </div>
        <div>
          <Label>Đợt cấp số</Label>
          <Input
            placeholder="Nhập đợt cấp số"
            value={value.dot_cap_so || ''}
            onChange={(e) => onChange('dot_cap_so', e.target.value)}
          />
        </div>
        <div>
          <Label>Gia hạn</Label>
          <Input
            placeholder="Nhập thông tin gia hạn"
            value={value.gia_han || ''}
            onChange={(e) => onChange('gia_han', e.target.value)}
          />
        </div>
      </div>

      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-t border-slate-100 pt-3">
        Link Tài Liệu Đặc Thù
      </div>
      <div className="space-y-3">
        {[
          { key: 'quyet_dinh_cap_sdk_url', label: 'Quyết định cấp SĐK' },
          { key: 'ke_khai_gia_url', label: 'Kê khai / Công bố giá' },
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
