'use client';

import React, { useRef, useState } from 'react';
import { Upload, Link2, FileText, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { uploadFile, axiosInstance } from '@/services/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface UploadOrLinkInputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
}

const UploadOrLinkInput: React.FC<UploadOrLinkInputProps> = ({ value, onChange, placeholder }) => {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    if (file.size / 1024 / 1024 >= 50) {
      toast.error('File phải nhỏ hơn 50MB!');
      return;
    }
    setUploading(true);
    try {
      const response = await uploadFile(file);
      if (response && response.url) {
        onChange?.(response.url);
        toast.success('Tải file lên thành công!');
      } else {
        throw new Error('Không nhận được đường dẫn file');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Lỗi khi tải file lên');
    } finally {
      setUploading(false);
    }
  };

  const handleOpen = async () => {
    if (!value) return;
    let finalUrl = value;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    if (!value.startsWith('http')) {
      const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
      const cleanUrl = value.startsWith('/') ? value : `/${value}`;
      finalUrl = `${cleanBase}${cleanUrl}`;
    }

    if (finalUrl.startsWith(baseUrl)) {
      try {
        const response = await axiosInstance.get(finalUrl, { responseType: 'blob' });
        const blobUrl = window.URL.createObjectURL(response as unknown as Blob);
        window.open(blobUrl, '_blank');
      } catch {
        toast.error('Không có quyền xem tài liệu này hoặc file không tồn tại');
      }
    } else {
      window.open(finalUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="flex items-center gap-1.5 w-full">
      <input
        ref={fileRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          handleFileChange(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <div className="relative flex-1 min-w-0">
        <Link2 className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <Input
          value={value || ''}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder || 'Dán đường dẫn (link) hoặc tải file lên...'}
          className="pl-8 pr-7"
        />
        {value && (
          <button
            type="button"
            aria-label="Xóa đường dẫn"
            onClick={() => onChange?.('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent p-0 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <Button
        size="sm"
        variant="outline"
        disabled={uploading}
        onClick={() => fileRef.current?.click()}
        title="Tải file lên từ máy tính"
        className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 shrink-0"
      >
        {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
        <span className="hidden sm:inline">Tải file</span>
      </Button>
      {value && (
        <Button size="icon" variant="outline" onClick={handleOpen} aria-label="Mở file" title="Mở file / đường dẫn">
          <FileText className="h-3.5 w-3.5 text-emerald-700" />
        </Button>
      )}
    </div>
  );
};

export default UploadOrLinkInput;
