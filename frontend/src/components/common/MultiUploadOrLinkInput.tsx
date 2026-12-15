'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import UploadOrLinkInput from './UploadOrLinkInput';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface MultiUploadOrLinkInputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
}

export interface LinkItem {
  name: string;
  url: string;
}

export const parseUrls = (urlStr: string | undefined | null): LinkItem[] => {
  if (!urlStr) return [];
  try {
    const parsed = JSON.parse(urlStr);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item, idx) => {
          if (typeof item === 'string') return { name: `Tài liệu ${idx + 1}`, url: item };
          if (typeof item === 'object' && item !== null) {
            return { name: item.name || `Tài liệu ${idx + 1}`, url: item.url || '' };
          }
          return null;
        })
        .filter(Boolean) as LinkItem[];
    }
  } catch {
    // not JSON
  }

  const splitFallback = (str: string, delimiter: string) =>
    str
      .split(delimiter)
      .map((u) => u.trim())
      .filter(Boolean)
      .map((url, idx) => ({ name: `Tài liệu ${idx + 1}`, url }));

  if (urlStr.includes('\n')) return splitFallback(urlStr, '\n');
  if (urlStr.includes(',')) return splitFallback(urlStr, ',');

  return [{ name: 'Tài liệu đính kèm', url: urlStr }];
};

const MultiUploadOrLinkInput: React.FC<MultiUploadOrLinkInputProps> = ({
  value,
  onChange,
  placeholder,
}) => {
  const [links, setLinks] = useState<LinkItem[]>([{ name: '', url: '' }]);

  useEffect(() => {
    const parsedLinks = parseUrls(value);
    setLinks(parsedLinks.length > 0 ? parsedLinks : [{ name: '', url: '' }]);
  }, [value]);

  const triggerChange = (newLinks: LinkItem[]) => {
    const validLinks = newLinks.filter((l) => l.url.trim() !== '');
    if (onChange) {
      onChange(validLinks.length === 0 ? '' : JSON.stringify(validLinks));
    }
  };

  const handleLinkChange = (index: number, field: 'name' | 'url', newVal: string) => {
    const newLinks = [...links];
    newLinks[index] = { ...newLinks[index], [field]: newVal };
    setLinks(newLinks);
    triggerChange(newLinks);
  };

  const addLink = () => setLinks([...links, { name: '', url: '' }]);

  const removeLink = (index: number) => {
    const newLinks = links.filter((_, i) => i !== index);
    if (newLinks.length === 0) newLinks.push({ name: '', url: '' });
    setLinks(newLinks);
    triggerChange(newLinks);
  };

  return (
    <div className="flex flex-col gap-2">
      {links.map((link, index) => (
        <div key={index} className="flex items-center gap-2">
          <div className="flex-1 flex flex-col sm:flex-row gap-2 min-w-0">
            <Input
              className="sm:w-[35%]"
              placeholder="Tên tài liệu (VD: Nhãn, HDSD)"
              value={link.name}
              onChange={(e) => handleLinkChange(index, 'name', e.target.value)}
            />
            <div className="sm:w-[65%]">
              <UploadOrLinkInput
                value={link.url}
                onChange={(newVal) => handleLinkChange(index, 'url', newVal)}
                placeholder={placeholder || 'Nhập đường dẫn URL hoặc tải file lên'}
              />
            </div>
          </div>
          {links.length > 1 && (
            <Button
              size="icon"
              variant="destructive-outline"
              title="Xóa link này"
              onClick={() => removeLink(index)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={addLink} className="w-full border-dashed">
        <Plus className="h-3.5 w-3.5" />
        Thêm link
      </Button>
    </div>
  );
};

export default MultiUploadOrLinkInput;
