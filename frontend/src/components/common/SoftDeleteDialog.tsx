'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label, Textarea } from '@/components/ui/input';

interface Props {
  open: boolean;
  title?: string;
  targetName?: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void | Promise<void>;
}

export default function SoftDeleteDialog({
  open,
  title = 'Xóa',
  targetName,
  loading = false,
  onClose,
  onConfirm,
}: Props) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setError('Vui lòng nhập lý do xóa tối thiểu 5 ký tự.');
      return;
    }
    setError('');
    await onConfirm(trimmed);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && !loading && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <Trash2 className="h-4 w-4 shrink-0" />
            {title}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-5 space-y-4">
            {targetName && (
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-sm text-slate-600">
                Bản ghi: <span className="font-semibold text-slate-900">{targetName}</span>
              </div>
            )}
            <div>
              <Label htmlFor="soft-delete-reason">Lý do xóa *</Label>
              <Textarea
                id="soft-delete-reason"
                name="reason"
                rows={3}
                required
                autoFocus
                placeholder="Nhập lý do xóa..."
                className="focus:border-red-400 focus:ring-red-500/15"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError('');
                }}
              />
              {error && <p className="mt-1.5 text-xs text-red-600 m-0">{error}</p>}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Hủy
            </Button>
            <Button type="submit" variant="destructive" disabled={loading}>
              {loading ? 'Đang xóa...' : 'Xóa'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
