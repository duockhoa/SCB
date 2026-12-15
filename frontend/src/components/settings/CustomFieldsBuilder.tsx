'use client';

import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import type { CustomFieldConfig } from '@/types/ho-so.type';
import { toFieldSnakeKey } from '@/utils/loai-ho-so';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectField } from '@/components/ui/input';

export const FIELD_TYPE_OPTIONS = [
  { value: 'text', label: 'Văn bản ngắn (Text)' },
  { value: 'textarea', label: 'Văn bản nhiều dòng (Textarea)' },
  { value: 'number', label: 'Số (Number)' },
  { value: 'date', label: 'Ngày tháng (Date)' },
  { value: 'select', label: 'Danh sách chọn (Select)' },
  { value: 'file', label: 'Tệp đính kèm / Link (File)' },
];

export type EditableCustomField = CustomFieldConfig & { _manualKey?: boolean };

interface Props {
  value: EditableCustomField[];
  onChange: (fields: EditableCustomField[]) => void;
  dividerTitle?: string;
  emptyText?: string;
  addButtonText?: string;
  allowFileType?: boolean;
}

export function cleanCustomFieldsPayload(fields?: CustomFieldConfig[]): CustomFieldConfig[] {
  return (fields || [])
    .filter((f) => (f.key || '').trim() && (f.label || '').trim())
    .map((f) => ({
      key: (f.key || '').trim(),
      label: (f.label || '').trim(),
      type: f.type || 'text',
      required: Boolean(f.required),
      placeholder: f.placeholder?.trim() || undefined,
      colSpan: f.colSpan || (f.type === 'textarea' || f.type === 'file' ? 24 : 12),
      ...(f.type === 'select'
        ? { options: (f.options || []).map((o) => o.trim()).filter(Boolean) }
        : {}),
    }));
}

export default function CustomFieldsBuilder({
  value,
  onChange,
  dividerTitle = 'Cấu hình trường thông tin đặc thù (tùy chỉnh)',
  emptyText = 'Chưa có trường tùy chỉnh nào.',
  addButtonText = 'Thêm trường thông tin',
  allowFileType = true,
}: Props) {
  const typeOptions = allowFileType
    ? FIELD_TYPE_OPTIONS
    : FIELD_TYPE_OPTIONS.filter((o) => o.value !== 'file');

  const updateItem = (idx: number, patch: Partial<EditableCustomField>) => {
    const next = [...value];
    next[idx] = { ...next[idx], ...patch };
    onChange(next);
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const removeItem = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  const addItem = () => {
    onChange([
      ...value,
      { key: '', label: '', type: 'text', required: false, colSpan: 12, options: [] },
    ]);
  };

  return (
    <div className="space-y-3 pt-2">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-t border-slate-100 pt-3">
        {dividerTitle}
      </div>

      {value.length === 0 ? (
        <div className="p-4 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl text-xs text-slate-400">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-2.5">
          {value.map((field, index) => (
            <div
              key={index}
              className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-2.5"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-emerald-700">Trường #{index + 1}</span>
                <div className="flex items-center gap-1">
                  {index > 0 && (
                    <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => moveItem(index, index - 1)}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {index < value.length - 1 && (
                    <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => moveItem(index, index + 1)}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50 h-6"
                    onClick={() => removeItem(index)}
                  >
                    <Trash2 className="h-3 w-3" /> Xóa
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <Label>Tên trường hiển thị *</Label>
                  <Input
                    placeholder="VD: Số công văn"
                    value={field.label || ''}
                    onChange={(e) => {
                      const label = e.target.value;
                      updateItem(index, {
                        label,
                        ...(!field._manualKey ? { key: toFieldSnakeKey(label) } : {}),
                      });
                    }}
                  />
                </div>
                <div>
                  <Label>Mã trường (snake_case) *</Label>
                  <Input
                    placeholder="VD: so_cong_van"
                    value={field.key || ''}
                    onChange={(e) =>
                      updateItem(index, { key: e.target.value, _manualKey: true })
                    }
                  />
                </div>
                <div>
                  <Label>Kiểu dữ liệu</Label>
                  <SelectField
                    value={field.type || 'text'}
                    onChange={(e) => updateItem(index, { type: e.target.value as any })}
                  >
                    {typeOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                <div>
                  <Label>Gợi ý nhập (Placeholder)</Label>
                  <Input
                    placeholder="Tùy chọn..."
                    value={field.placeholder || ''}
                    onChange={(e) => updateItem(index, { placeholder: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Độ rộng</Label>
                  <SelectField
                    value={field.colSpan || 12}
                    onChange={(e) => updateItem(index, { colSpan: Number(e.target.value) as any })}
                  >
                    <option value={12}>Nửa dòng (50%)</option>
                    <option value={24}>Toàn dòng (100%)</option>
                  </SelectField>
                </div>
                <label className="flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!field.required}
                    onChange={(e) => updateItem(index, { required: e.target.checked })}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Bắt buộc nhập
                </label>
              </div>

              {field.type === 'select' && (
                <div>
                  <Label>Danh sách lựa chọn (ngăn cách bằng dấu phẩy)</Label>
                  <Input
                    placeholder="VD: Loại A, Loại B, Loại C"
                    value={(field.options || []).join(', ')}
                    onChange={(e) =>
                      updateItem(index, {
                        options: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Button variant="outline" size="sm" onClick={addItem} className="w-full border-dashed">
        <Plus className="h-3.5 w-3.5" />
        {addButtonText}
      </Button>
    </div>
  );
}
