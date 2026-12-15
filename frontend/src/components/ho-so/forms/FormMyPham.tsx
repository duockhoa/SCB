'use client';

import UploadOrLinkInput from '../../common/UploadOrLinkInput';
import { Input, Label, Textarea } from '@/components/ui/input';

interface Props {
  value: Record<string, any>;
  onChange: (key: string, val: any) => void;
}

export default function FormMyPham({ value, onChange }: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label>Nhãn hàng</Label>
          <Input
            placeholder="Nhập nhãn hàng"
            value={value.nhan_hang || ''}
            onChange={(e) => onChange('nhan_hang', e.target.value)}
          />
        </div>
        <div>
          <Label>Dạng mỹ phẩm</Label>
          <Input
            placeholder="Nhập dạng mỹ phẩm"
            value={value.dang_my_pham || ''}
            onChange={(e) => onChange('dang_my_pham', e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Label>Hồ sơ bị thay thế / Ghi chú</Label>
          <Textarea
            rows={2}
            placeholder="Nhập thông tin hồ sơ bị thay thế hoặc ghi chú"
            value={value.hs_thay_the_ghi_chu || ''}
            onChange={(e) => onChange('hs_thay_the_ghi_chu', e.target.value)}
          />
        </div>
      </div>

      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-t border-slate-100 pt-3">
        Link Tài Liệu Đặc Thù
      </div>
      <div className="space-y-3">
        <div>
          <Label>Phiếu công bố</Label>
          <UploadOrLinkInput
            value={value.phieu_cong_bo_url || ''}
            onChange={(v) => onChange('phieu_cong_bo_url', v)}
          />
        </div>
        <div>
          <Label>Xác nhận Quảng cáo</Label>
          <UploadOrLinkInput
            value={value.xn_quang_cao_url || ''}
            onChange={(v) => onChange('xn_quang_cao_url', v)}
          />
        </div>
      </div>
    </div>
  );
}
