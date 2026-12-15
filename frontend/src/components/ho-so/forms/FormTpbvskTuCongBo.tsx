'use client';

import { Input, Label } from '@/components/ui/input';

interface Props {
  value: Record<string, any>;
  onChange: (key: string, val: any) => void;
}

export default function FormTpbvskTuCongBo({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <Label>Cơ sở đứng tên</Label>
        <Input
          placeholder="Nhập tên cơ sở đứng tên"
          value={value.co_so_dung_ten || ''}
          onChange={(e) => onChange('co_so_dung_ten', e.target.value)}
        />
      </div>
      <div>
        <Label>Dạng sản phẩm</Label>
        <Input
          placeholder="Nhập dạng sản phẩm"
          value={value.dang_san_pham || ''}
          onChange={(e) => onChange('dang_san_pham', e.target.value)}
        />
      </div>
    </div>
  );
}
