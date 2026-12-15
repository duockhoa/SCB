'use client';

import UploadOrLinkInput from '../../common/UploadOrLinkInput';
import { Input, Label, Textarea } from '@/components/ui/input';

interface Props {
  value: Record<string, any>;
  onChange: (key: string, val: any) => void;
}

export default function FormTpbvskCongBo({ value, onChange }: Props) {
  return (
    <div className="space-y-3">
      <div>
        <Label>Thành phần</Label>
        <Textarea
          rows={3}
          placeholder="Nhập thành phần"
          value={value.thanh_phan || ''}
          onChange={(e) => onChange('thanh_phan', e.target.value)}
        />
      </div>
      <div>
        <Label>Chủ sở hữu</Label>
        <Input
          placeholder="Nhập tên chủ sở hữu"
          value={value.chu_so_huu || ''}
          onChange={(e) => onChange('chu_so_huu', e.target.value)}
        />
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
