'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Building2, Plus, Search, Pencil, Trash2, Loader2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import dayjs from 'dayjs';
import {
  useCongTyList,
  useCreateCongTy,
  useUpdateCongTy,
  useDeleteCongTy,
} from '@/hooks/queries/useCongTy';
import { useUiStore } from '@/store/uiStore';
import { usePermissions } from '@/hooks/usePermissions';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Skeleton,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function CongTyPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [localSearch, setLocalSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [form, setForm] = useState({ ten_cong_ty: '', dia_chi: '', ma_so_thue: '' });

  const { globalSearch } = useUiStore();
  const { canCongTyCreate, canCongTyUpdate, canCongTyDelete } = usePermissions();

  const { data: result, isLoading } = useCongTyList();
  const allCongTy = Array.isArray(result) ? result : result?.data || [];
  const keyword = (localSearch || globalSearch || '').trim().toLowerCase();
  const dsCongTy = keyword
    ? allCongTy.filter(
        (ct: any) =>
          ct.ten_cong_ty?.toLowerCase().includes(keyword) ||
          ct.ma_cong_ty?.toLowerCase().includes(keyword) ||
          ct.dia_chi?.toLowerCase().includes(keyword) ||
          ct.ma_so_thue?.toLowerCase().includes(keyword),
      )
    : allCongTy;

  useEffect(() => {
    setPage(1);
  }, [keyword]);

  const totalPages = Math.max(1, Math.ceil(dsCongTy.length / pageSize));
  const pagedCongTy = dsCongTy.slice((page - 1) * pageSize, page * pageSize);

  const { mutate: createCongTy, isPending: creating } = useCreateCongTy();
  const { mutate: updateCongTy, isPending: updating } = useUpdateCongTy();
  const { mutate: deleteCongTy } = useDeleteCongTy();

  const handleOpenModal = (record?: any) => {
    if (record) {
      setEditingId(record.id);
      setForm({
        ten_cong_ty: record.ten_cong_ty || '',
        dia_chi: record.dia_chi || '',
        ma_so_thue: record.ma_so_thue || '',
      });
    } else {
      setEditingId(null);
      setForm({ ten_cong_ty: '', dia_chi: '', ma_so_thue: '' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ten_cong_ty.trim()) {
      toast.warning('Vui lòng nhập tên công ty');
      return;
    }

    const payload = {
      ten_cong_ty: form.ten_cong_ty.trim(),
      dia_chi: form.dia_chi.trim() || undefined,
      ma_so_thue: form.ma_so_thue.trim() || undefined,
    };

    if (editingId) {
      updateCongTy(
        { id: editingId, data: payload },
        {
          onSuccess: () => {
            toast.success('Cập nhật công ty thành công');
            setIsModalOpen(false);
          },
        },
      );
    } else {
      createCongTy(payload, {
        onSuccess: () => {
          toast.success('Thêm mới công ty thành công');
          setIsModalOpen(false);
        },
      });
    }
  };

  const handleDelete = (record: any) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa công ty "${record.ten_cong_ty}" không? Hành động này không thể hoàn tác.`,
      )
    ) {
      return;
    }
    deleteCongTy(record.id, {
      onSuccess: () => toast.success('Đã xóa công ty'),
    });
  };

  return (
    <div className="p-4 sm:p-6 h-full flex flex-col gap-4 bg-slate-50/60 overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 m-0 flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
              <Building2 className="h-4 w-4" />
            </span>
            Quản lý Công ty
            <Badge variant="secondary" className="tabular-nums ml-1">
              {dsCongTy.length}
            </Badge>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-60 sm:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Tìm tên công ty, MST, địa chỉ..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="pl-9 pr-8"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent p-0 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {canCongTyCreate && (
            <Button size="sm" onClick={() => handleOpenModal()}>
              <Plus className="h-4 w-4" />
              Thêm mới
            </Button>
          )}
        </div>
      </div>

      {/* Data Table */}
      <Card className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto min-h-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14 text-center">STT</TableHead>
                <TableHead className="min-w-[240px]">Tên Công ty</TableHead>
                <TableHead className="min-w-[260px]">Địa chỉ</TableHead>
                <TableHead className="min-w-[140px]">Mã số thuế</TableHead>
                <TableHead className="w-32">Ngày tạo</TableHead>
                {(canCongTyUpdate || canCongTyDelete) && (
                  <TableHead className="w-24 text-right">Thao tác</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}>
                      <Skeleton className="h-9 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : dsCongTy.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-14 text-center">
                    <Building2 className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                    <div className="text-sm font-medium text-slate-700">
                      Không tìm thấy công ty nào
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                pagedCongTy.map((record: any, idx: number) => (
                  <TableRow key={record.id}>
                    <TableCell className="text-center text-xs text-slate-400 tabular-nums">
                      {(page - 1) * pageSize + idx + 1}
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900">
                      {record.ten_cong_ty}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {record.dia_chi || <span className="text-slate-400">—</span>}
                    </TableCell>
                    <TableCell>
                      {record.ma_so_thue ? (
                        <Badge variant="outline" className="font-mono">
                          {record.ma_so_thue}
                        </Badge>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500 tabular-nums">
                      {record.created_at ? dayjs(record.created_at).format('DD/MM/YYYY') : '—'}
                    </TableCell>
                    {(canCongTyUpdate || canCongTyDelete) && (
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          {canCongTyUpdate && (
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Chỉnh sửa"
                              title="Chỉnh sửa"
                              onClick={() => handleOpenModal(record)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {canCongTyDelete && (
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Xóa"
                              title="Xóa"
                              className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                              onClick={() => handleDelete(record)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {dsCongTy.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-2.5 text-xs text-slate-500 shrink-0">
            <span className="tabular-nums">
              Hiển thị {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, dsCongTy.length)} /{' '}
              {dsCongTy.length} công ty
              {totalPages > 1 ? ` • Trang ${page} / ${totalPages}` : ''}
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <Button
                  size="xs"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Trước
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Sau
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Dialog Thêm / Sửa */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Cập nhật Công ty' : 'Thêm mới Công ty'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit}>
            <div className="px-6 py-4 space-y-3.5">
              <div>
                <Label>Tên công ty *</Label>
                <Input
                  required
                  placeholder="Ví dụ: Công ty Cổ phần Dược Khoa"
                  value={form.ten_cong_ty}
                  onChange={(e) => setForm((p) => ({ ...p, ten_cong_ty: e.target.value }))}
                />
              </div>
              <div>
                <Label>Mã số thuế</Label>
                <Input
                  placeholder="Nhập mã số thuế"
                  value={form.ma_so_thue}
                  onChange={(e) => setForm((p) => ({ ...p, ma_so_thue: e.target.value }))}
                />
              </div>
              <div>
                <Label>Địa chỉ trụ sở</Label>
                <Textarea
                  rows={2}
                  placeholder="Nhập địa chỉ trụ sở..."
                  value={form.dia_chi}
                  onChange={(e) => setForm((p) => ({ ...p, dia_chi: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" disabled={creating || updating}>
                {(creating || updating) && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingId ? 'Lưu thay đổi' : 'Thêm mới'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
