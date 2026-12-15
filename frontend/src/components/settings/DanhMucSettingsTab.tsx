'use client';

import React, { useState } from 'react';
import {
  Database,
  Clock,
  Pencil,
  RefreshCw,
  Plus,
  Trash2,
  FileText,
  Sliders,
  Tags,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import type { LoaiHoSo } from '@/types/ho-so.type';
import {
  useCreateLoaiHoSo,
  useDeleteLoaiHoSo,
  useLoaiHoSoList,
  useUpdateLoaiHoSo,
  useUpdateLoaiHoSoExpiry,
} from '@/hooks/queries/useDanhMuc';
import { usePermissions } from '@/hooks/usePermissions';
import { LOAI_HO_SO_COLORS, toMaLoaiCode } from '@/utils/loai-ho-so';
import CustomFieldsBuilder, {
  cleanCustomFieldsPayload,
  type EditableCustomField,
} from './CustomFieldsBuilder';
import LoaiTaiLieuSettingsPanel from './LoaiTaiLieuSettingsPanel';
import LoaiHoSoTaiLieuMatrixPanel from './LoaiHoSoTaiLieuMatrixPanel';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, SelectField, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function DanhMucSettingsTab() {
  const { canDanhMucCreate, canDanhMucUpdate, canDanhMucDelete } = usePermissions();

  const { data: loaiHoSoRes, isLoading, refetch } = useLoaiHoSoList(true);
  const loaiHoSoList: LoaiHoSo[] = loaiHoSoRes?.data || [];

  const { mutateAsync: createLoaiHoSo, isPending: creating } = useCreateLoaiHoSo();
  const { mutateAsync: updateLoaiHoSo, isPending: updating } = useUpdateLoaiHoSo();
  const { mutateAsync: deleteLoaiHoSo } = useDeleteLoaiHoSo();
  const { mutateAsync: updateLoaiHoSoExpiry, isPending: updatingExpiry } = useUpdateLoaiHoSoExpiry();

  // Dialog Cấu hình hạn
  const [expiryTarget, setExpiryTarget] = useState<LoaiHoSo | null>(null);
  const [expiryForm, setExpiryForm] = useState({ thoi_gian_canh_bao: 6, don_vi_canh_bao: 'THANG' });

  // Dialog Thêm / Sửa Loại hồ sơ
  const [crudOpen, setCrudOpen] = useState(false);
  const [editingLoai, setEditingLoai] = useState<LoaiHoSo | null>(null);
  const [maLoaiEdited, setMaLoaiEdited] = useState(false);
  const [crudForm, setCrudForm] = useState({
    ten_loai: '',
    ma_loai: '',
    mo_ta: '',
    mau_sac: 'blue',
    thu_tu: 1,
    trang_thai: true,
    thoi_gian_canh_bao: 6,
    don_vi_canh_bao: 'THANG',
  });
  const [customFields, setCustomFields] = useState<EditableCustomField[]>([]);

  const handleOpenCreate = () => {
    setEditingLoai(null);
    setMaLoaiEdited(false);
    const maxOrder = loaiHoSoList.reduce((max, item) => Math.max(max, item.thu_tu ?? 0), 0);
    setCrudForm({
      ten_loai: '',
      ma_loai: '',
      mo_ta: '',
      mau_sac: 'blue',
      thu_tu: maxOrder + 1,
      trang_thai: true,
      thoi_gian_canh_bao: 6,
      don_vi_canh_bao: 'THANG',
    });
    setCustomFields([]);
    setCrudOpen(true);
  };

  const handleOpenEdit = (record: LoaiHoSo) => {
    setEditingLoai(record);
    setMaLoaiEdited(true);
    setCrudForm({
      ten_loai: record.ten_loai,
      ma_loai: record.ma_loai,
      mo_ta: record.mo_ta || '',
      mau_sac: record.mau_sac || 'blue',
      thu_tu: record.thu_tu ?? 0,
      trang_thai: record.trang_thai !== false,
      thoi_gian_canh_bao: record.thoi_gian_canh_bao ?? 6,
      don_vi_canh_bao: record.don_vi_canh_bao || 'THANG',
    });
    setCustomFields(
      Array.isArray(record.cau_hinh_truong)
        ? record.cau_hinh_truong.map((f) => ({ ...f, _manualKey: true }))
        : [],
    );
    setCrudOpen(true);
  };

  const handleSaveCrud = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!crudForm.ten_loai.trim() || !crudForm.ma_loai.trim()) return;
    const payload = {
      ...crudForm,
      ten_loai: crudForm.ten_loai.trim(),
      ma_loai: crudForm.ma_loai.trim().toUpperCase(),
      cau_hinh_truong: cleanCustomFieldsPayload(customFields),
    };
    try {
      if (editingLoai) {
        await updateLoaiHoSo({ id: editingLoai.id, data: payload });
        toast.success('Đã cập nhật loại hồ sơ');
      } else {
        await createLoaiHoSo(payload);
        toast.success('Đã tạo mới loại hồ sơ');
      }
      setCrudOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu loại hồ sơ');
    }
  };

  const handleSaveExpiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expiryTarget) return;
    try {
      await updateLoaiHoSoExpiry({
        id: expiryTarget.id,
        data: expiryForm,
      });
      toast.success('Đã cập nhật cấu hình cảnh báo hết hạn');
      setExpiryTarget(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi khi cập nhật hạn cảnh báo');
    }
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900 m-0 flex items-center gap-2">
          <Database className="h-4 w-4 text-emerald-600" />
          Danh mục Hồ sơ Công bố
        </h2>
      </div>

      <Tabs defaultValue="loai-ho-so">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="loai-ho-so">
              <Tags className="h-3.5 w-3.5" />
              Loại hồ sơ ({loaiHoSoList.length})
            </TabsTrigger>
            <TabsTrigger value="loai-tai-lieu">
              <FileText className="h-3.5 w-3.5" />
              Nhóm &amp; Loại tài liệu
            </TabsTrigger>
            <TabsTrigger value="matrix">
              <Sliders className="h-3.5 w-3.5" />
              Cấu hình tài liệu theo Loại HS
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Làm mới
            </Button>
            {canDanhMucCreate && (
              <Button size="sm" onClick={handleOpenCreate}>
                <Plus className="h-3.5 w-3.5" />
                Thêm loại hồ sơ
              </Button>
            )}
          </div>
        </div>

        <TabsContent value="loai-ho-so" className="space-y-3">
          <div className="rounded-xl border border-slate-200/80 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-28">Mã loại</TableHead>
                  <TableHead>Tên loại hồ sơ</TableHead>
                  <TableHead className="w-36 text-center">Cảnh báo hạn</TableHead>
                  <TableHead className="w-28 text-center">Trường riêng</TableHead>
                  <TableHead className="w-28 text-center">Trạng thái</TableHead>
                  <TableHead className="w-36 text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={6}><Skeleton className="h-9 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : (
                  loaiHoSoList.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">{r.ma_loai}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-slate-900 text-xs sm:text-sm">
                          {r.ten_loai}
                        </div>
                        {r.mo_ta && <div className="text-[11px] text-slate-400">{r.mo_ta}</div>}
                      </TableCell>
                      <TableCell className="text-center text-xs tabular-nums">
                        {r.thoi_gian_canh_bao ?? 6}{' '}
                        {r.don_vi_canh_bao === 'NGAY' ? 'ngày' : 'tháng'}
                      </TableCell>
                      <TableCell className="text-center text-xs tabular-nums">
                        {Array.isArray(r.cau_hinh_truong) ? r.cau_hinh_truong.length : 0}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={r.trang_thai !== false ? 'success' : 'secondary'}>
                          {r.trang_thai !== false ? 'Hoạt động' : 'Ngưng'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          {canDanhMucUpdate && (
                            <>
                              <Button
                                size="icon"
                                variant="ghost"
                                title="Cấu hình cảnh báo hết hạn"
                                onClick={() => {
                                  setExpiryTarget(r);
                                  setExpiryForm({
                                    thoi_gian_canh_bao: r.thoi_gian_canh_bao ?? 6,
                                    don_vi_canh_bao: r.don_vi_canh_bao || 'THANG',
                                  });
                                }}
                              >
                                <Clock className="h-3.5 w-3.5 text-amber-600" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                title="Chỉnh sửa"
                                onClick={() => handleOpenEdit(r)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                          {canDanhMucDelete && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                              onClick={async () => {
                                if (!window.confirm(`Xóa loại hồ sơ "${r.ten_loai}"?`)) return;
                                try {
                                  await deleteLoaiHoSo(r.id);
                                  toast.success('Đã xóa loại hồ sơ');
                                } catch (err: any) {
                                  toast.error(err?.response?.data?.message || 'Không thể xóa');
                                }
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="loai-tai-lieu">
          <LoaiTaiLieuSettingsPanel />
        </TabsContent>

        <TabsContent value="matrix">
          <LoaiHoSoTaiLieuMatrixPanel />
        </TabsContent>
      </Tabs>

      {/* Dialog Thêm / Sửa Loại hồ sơ */}
      <Dialog open={crudOpen} onOpenChange={setCrudOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingLoai ? 'Cập nhật Loại hồ sơ' : 'Thêm mới Loại hồ sơ'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveCrud} className="flex flex-col min-h-0 flex-1">
            <div className="px-6 py-4 overflow-y-auto space-y-3.5 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Tên loại hồ sơ *</Label>
                  <Input
                    required
                    value={crudForm.ten_loai}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCrudForm((p) => ({
                        ...p,
                        ten_loai: val,
                        ...(!maLoaiEdited ? { ma_loai: toMaLoaiCode(val) } : {}),
                      }));
                    }}
                  />
                </div>
                <div>
                  <Label>Mã loại *</Label>
                  <Input
                    required
                    disabled={!!editingLoai}
                    value={crudForm.ma_loai}
                    onChange={(e) => {
                      setMaLoaiEdited(true);
                      setCrudForm((p) => ({ ...p, ma_loai: e.target.value }));
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <Label>Màu hiển thị</Label>
                  <SelectField
                    value={crudForm.mau_sac}
                    onChange={(e) => setCrudForm((p) => ({ ...p, mau_sac: e.target.value }))}
                  >
                    {LOAI_HO_SO_COLORS.map((c: any) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div>
                  <Label>Thứ tự</Label>
                  <Input
                    type="number"
                    value={crudForm.thu_tu}
                    onChange={(e) => setCrudForm((p) => ({ ...p, thu_tu: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <Label>Cảnh báo trước</Label>
                  <Input
                    type="number"
                    min={1}
                    value={crudForm.thoi_gian_canh_bao}
                    onChange={(e) =>
                      setCrudForm((p) => ({ ...p, thoi_gian_canh_bao: Number(e.target.value) }))
                    }
                  />
                </div>
                <div>
                  <Label>Đơn vị</Label>
                  <SelectField
                    value={crudForm.don_vi_canh_bao}
                    onChange={(e) => setCrudForm((p) => ({ ...p, don_vi_canh_bao: e.target.value }))}
                  >
                    <option value="THANG">Tháng</option>
                    <option value="NGAY">Ngày</option>
                  </SelectField>
                </div>
              </div>

              <div>
                <Label>Mô tả</Label>
                <Textarea
                  rows={2}
                  value={crudForm.mo_ta}
                  onChange={(e) => setCrudForm((p) => ({ ...p, mo_ta: e.target.value }))}
                />
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  checked={crudForm.trang_thai}
                  onCheckedChange={(v) => setCrudForm((p) => ({ ...p, trang_thai: v }))}
                />
                <span className="text-xs font-medium text-slate-700">Đang hoạt động</span>
              </div>

              <CustomFieldsBuilder value={customFields} onChange={setCustomFields} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCrudOpen(false)}>Hủy</Button>
              <Button type="submit" disabled={creating || updating}>
                {(creating || updating) && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Cấu hình hạn */}
      <Dialog open={!!expiryTarget} onOpenChange={(v) => !v && setExpiryTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cảnh báo hết hạn: {expiryTarget?.ten_loai}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveExpiry}>
            <div className="px-6 py-4 grid grid-cols-2 gap-3">
              <div>
                <Label>Thời gian cảnh báo *</Label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={expiryForm.thoi_gian_canh_bao}
                  onChange={(e) =>
                    setExpiryForm((p) => ({ ...p, thoi_gian_canh_bao: Number(e.target.value) }))
                  }
                />
              </div>
              <div>
                <Label>Đơn vị</Label>
                <SelectField
                  value={expiryForm.don_vi_canh_bao}
                  onChange={(e) => setExpiryForm((p) => ({ ...p, don_vi_canh_bao: e.target.value }))}
                >
                  <option value="THANG">Tháng</option>
                  <option value="NGAY">Ngày</option>
                </SelectField>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setExpiryTarget(null)}>Hủy</Button>
              <Button type="submit" disabled={updatingExpiry}>
                {updatingExpiry && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu cấu hình
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
