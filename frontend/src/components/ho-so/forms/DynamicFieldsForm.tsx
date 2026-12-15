'use client';

import type { CustomFieldConfig } from '@/types/ho-so.type';
import UploadOrLinkInput from '../../common/UploadOrLinkInput';
import { Input, Label, SelectField, Textarea } from '@/components/ui/input';

interface Props {
  fields: CustomFieldConfig[];
  value?: Record<string, any>;
  onChange?: (key: string, val: any) => void;
  showFileDivider?: boolean;
  fileDividerTitle?: string;
}

export default function DynamicFieldsForm({
  fields,
  value = {},
  onChange,
  showFileDivider = true,
  fileDividerTitle = 'Link Tài Liệu Đặc Thù',
}: Props) {
  if (!fields || fields.length === 0) return null;

  const regularFields = fields.filter((f) => f.type !== 'file');
  const fileFields = fields.filter((f) => f.type === 'file');

  const renderControl = (field: CustomFieldConfig) => {
    const val = value?.[field.key] ?? '';
    const placeholder = field.placeholder || `Nhập ${field.label.toLowerCase()}`;
    switch (field.type) {
      case 'textarea':
        return (
          <Textarea
            rows={3}
            required={field.required}
            placeholder={placeholder}
            value={String(val)}
            onChange={(e) => onChange?.(field.key, e.target.value)}
          />
        );
      case 'number':
        return (
          <Input
            type="number"
            required={field.required}
            placeholder={placeholder}
            value={val}
            onChange={(e) => onChange?.(field.key, e.target.value === '' ? undefined : Number(e.target.value))}
          />
        );
      case 'date':
        return (
          <Input
            type="date"
            required={field.required}
            value={typeof val === 'string' ? val.slice(0, 10) : ''}
            onChange={(e) => onChange?.(field.key, e.target.value)}
          />
        );
      case 'select':
        return (
          <SelectField
            required={field.required}
            value={String(val)}
            onChange={(e) => onChange?.(field.key, e.target.value)}
          >
            <option value="">{field.placeholder || `-- Chọn ${field.label.toLowerCase()} --`}</option>
            {(field.options || []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </SelectField>
        );
      case 'file':
        return (
          <UploadOrLinkInput
            value={String(val)}
            onChange={(v) => onChange?.(field.key, v)}
            placeholder={field.placeholder || 'Dán link hoặc tải file lên...'}
          />
        );
      case 'text':
      default:
        return (
          <Input
            required={field.required}
            placeholder={placeholder}
            value={String(val)}
            onChange={(e) => onChange?.(field.key, e.target.value)}
          />
        );
    }
  };

  const renderFieldList = (list: CustomFieldConfig[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {list.map((field) => {
        const fullWidth = (field.colSpan || (field.type === 'textarea' || field.type === 'file' ? 24 : 12)) >= 24;
        return (
          <div key={field.key} className={fullWidth ? 'sm:col-span-2' : ''}>
            <Label>
              {field.label}
              {field.required ? ' *' : ''}
            </Label>
            {renderControl(field)}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-3">
      {regularFields.length > 0 && renderFieldList(regularFields)}
      {fileFields.length > 0 && (
        <>
          {showFileDivider && (
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-t border-slate-100 pt-3">
              {fileDividerTitle}
            </div>
          )}
          {renderFieldList(fileFields)}
        </>
      )}
    </div>
  );
}
