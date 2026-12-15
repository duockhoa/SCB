'use client';

import React, { useMemo, useState } from 'react';
import {
  FolderOpen,
  FileText,
  Pencil,
  Plus,
  Trash2,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useNhomTaiLieuList,
  useCreateNhomTaiLieu,
  useUpdateNhomTaiLieu,
  useDeleteNhomTaiLieu,
  useCreateLoaiTaiLieu,
  useUpdateLoaiTaiLieu,
  useDeleteLoaiTaiLieu,
} from '@/hooks/queries/useDanhMuc';
import { usePermissions } from '@/hooks/usePermissions';
import type { LoaiTaiLieu, NhomTaiLieu } from '@/types/ho-so.type';
import { toMaLoaiCode } from '@/utils/loai-ho-so';
import CustomFieldsBuilder, {
  cleanCustomFieldsPayload,
  type EditableCustomField,
} from './CustomFieldsBuilder';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, SelectField, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/table';

export default function LoaiTaiLieuSettingsPanel() {
  const { canDanhMucCreate, canDanhMucUpdate, canDanhMucDelete } = usePermissions();

  const { data: nhomRes, isLoading, refetch } = useNhomTaiLieuList({ includeInactive: true });
  const groups: NhomTaiLieu[] = useMemo(() => nhomRes?.data || [], [nhomRes?.data]);

  const { mutateAsync: createNhom, isPending: creatingNhom } = useCreateNhomTaiLieu();
  const { mutateAsync: updateNhom, isPending: updatingNhom } = useUpdateNhomTaiLieu();
  const { mutateAsync: deleteNhom } = useDeleteNhomTaiLieu();
  const { mutateAsync: createLoai, isPending: creatingLoai } = useCreateLoaiTaiLieu();
  const { mutateAsync: updateLoai, isPending: updatingLoai } = useUpdateLoaiTaiLieu();
  const { mutateAsync: deleteLoai } = useDeleteLoaiTaiLieu();

  // Dialog Nhóm tài liệu
  const [groupOpen, setGroupOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<NhomTaiLieu | null>(null);
  const [groupCodeEdited, setGroupCodeEdited] = useState(false);
  const [groupForm, setGroupForm] = useState({
    ma_nhom: '',
    ten_nhom: '',
    mo_ta: '',
    thu_tu: 1,
    trang_thai: true,
    ap_dung_tat_ca: true,
  });

  // Dialog Loại tài liệu
  const [docOpen, setDocOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<LoaiTaiLieu | null>(null);
  const [docCodeEdited, setDocCodeEdited] = useState(false);
  const [docForm, setDocForm] = useState({
    nhom_tai_lieu_id: 0,
    ma_loai_tai_lieu: '',
    ten_loai_tai_lieu: '',
    mo_ta: '',
    thu_tu: 1,
    trang_thai: true,
    ap_dung_tat_ca: true,
  });
  const [docFields, setDocFields] = useState<EditableCustomField[]>([]);

  const openCreateGroup = () => {
    setEditingGroup(null);
    setGroupCodeEdited(false);
    setGroupForm({
      ma_nhom: '',
      ten_nhom: '',
      mo_ta: '',
      thu_tu: groups.length + 1,
      trang_thai: true,
      ap_dung_tat_ca: true,
    });
    setGroupOpen(true);
  };

  const openEditGroup = (g: NhomTaiLieu) => {
    setEditingGroup(g);
    setGroupCodeEdited(true);
    setGroupForm({
      ma_nhom: g.ma_nhom,
      ten_nhom: g.ten_nhom,
      mo_ta: g.mo_ta || '',
      thu_tu: g.thu_tu ?? 0,
      trang_thai: g.trang_thai !== false,
      ap_dung_tat_ca: g.ap_dung_tat_ca !== false,
    });
    setGroupOpen(true);
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingGroup) {
        await updateNhom({ id: editingGroup.id, data: groupForm });
        toast.success('Đã cập nhật nhóm tài liệu');
      } else {
        await createNhom({
          ...groupForm,
          ma_nhom: groupForm.ma_nhom.trim().toUpperCase(),
          ten_nhom: groupForm.ten_nhom.trim(),
        });
        toast.success('Đã tạo nhóm tài liệu');
      }
      setGroupOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu nhóm tài liệu');
    }
  };

  const openCreateDoc = (groupId: number) => {
    setEditingDoc(null);
    setDocCodeEdited(false);
    setDocForm({
      nhom_tai_lieu_id: groupId,
      ma_loai_tai_lieu: '',
      ten_loai_tai_lieu: '',
      mo_ta: '',
      thu_tu: 1,
      trang_thai: true,
      ap_dung_tat_ca: true,
    });
    setDocFields([]);
    setDocOpen(true);
  };

  const openEditDoc = (doc: LoaiTaiLieu) => {
    setEditingDoc(doc);
    setDocCodeEdited(true);
    setDocForm({
      nhom_tai_lieu_id: doc.nhom_tai_lieu_id || 0,
      ma_loai_tai_lieu: doc.ma_loai_tai_lieu,
      ten_loai_tai_lieu: doc.ten_loai_tai_lieu,
      mo_ta: doc.mo_ta || '',
      thu_tu: doc.thu_tu ?? 0,
      trang_thai: doc.trang_thai !== false,
      ap_dung_tat_ca: doc.ap_dung_tat_ca !== false,
    });
    setDocFields(
      Array.isArray(doc.cau_hinh_truong)
        ? doc.cau_hinh_truong.map((f) => ({ ...f, _manualKey: true }))
        : [],
    );
    setDocOpen(true);
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...docForm,
      ma_loai_tai_lieu: docForm.ma_loai_tai_lieu.trim().toUpperCase(),
      ten_loai_tai_lieu: docForm.ten_loai_tai_lieu.trim(),
      cau_hinh_truong: cleanCustomFieldsPayload(docFields),
    };
    try {
      if (editingDoc) {
        await updateLoai({ id: editingDoc.id, data: payload });
        toast.success('Đã cập nhật loại tài liệu');
      } else {
        await createLoai(payload);
        toast.success('Đã thêm loại tài liệu');
      }
      setDocOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu loại tài liệu');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={() => refetch()}>
          <RefreshCw className="h-3.5 w-3.5" /> Làm mới
        </Button>
        {canDanhMucCreate && (
          <Button size="sm" onClick={openCreateGroup}>
            <Plus className="h-3.5 w-3.5" /> Thêm nhóm tài liệu
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((g) => (
            <Card key={g.id} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 border-b border-slate-100 px-4 py-3">
                <div className="flex items-center gap-2 min-w-0">
                  <FolderOpen className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="font-semibold text-sm text-slate-900 truncate">{g.ten_nhom}</span>
                  <Badge variant="outline" className="font-mono text-[10px] py-0">{g.ma_nhom}</Badge>
                  <Badge variant={g.trang_thai !== false ? 'success' : 'secondary'} className="text-[10px] py-0">
                    {g.trang_thai !== false ? 'Hoạt động' : 'Ngưng'}
                  </Badge>
                </div>

                <div className="flex items-center gap-1">
                  {canDanhMucCreate && (
                    <Button size="xs" variant="outline" onClick={() => openCreateDoc(g.id)}>
                      <Plus className="h-3 w-3" /> Thêm loại TL
                    </Button>
                  )}
                  {canDanhMucUpdate && (
                    <Button size="icon" variant="ghost" onClick={() => openEditGroup(g)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {canDanhMucDelete && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                      onClick={async () => {
                        if (!window.confirm(`Xóa nhóm "${g.ten_nhom}"?`)) return;
                        try {
                          await deleteNhom(g.id);
                          toast.success('Đã xóa nhóm tài liệu');
                        } catch (err: any) {
                          toast.error(err?.response?.data?.message || 'Không thể xóa');
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {(g.loai_tai_lieu || []).length === 0 ? (
                  <div className="py-5 text-center text-xs text-slate-400">
                    Chưa có loại tài liệu nào trong nhóm này
                  </div>
                ) : (
                  (g.loai_tai_lieu || []).map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-slate-50/70"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-800 truncate">{doc.ten_loai_tai_lieu}</span>
                        <Badge variant="outline" className="font-mono text-[10px] py-0">{doc.ma_loai_tai_lieu}</Badge>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {canDanhMucUpdate && (
                          <Button size="icon" variant="ghost" onClick={() => openEditDoc(doc)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {canDanhMucDelete && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                            onClick={async () => {
                              if (!window.confirm(`Xóa loại tài liệu "${doc.ten_loai_tai_lieu}"?`)) return;
                              try {
                                await deleteLoai(doc.id);
                                toast.success('Đã xóa loại tài liệu');
                              } catch (err: any) {
                                toast.error(err?.response?.data?.message || 'Không thể xóa');
                              }
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog Nhóm tài liệu */}
      <Dialog open={groupOpen} onOpenChange={setGroupOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingGroup ? 'Sửa nhóm tài liệu' : 'Thêm nhóm tài liệu'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveGroup}>
            <div className="px-6 py-4 space-y-3">
              <div>
                <Label>Tên nhóm *</Label>
                <Input
                  required
                  value={groupForm.ten_nhom}
                  onChange={(e) => {
                    const val = e.target.value;
                    setGroupForm((p) => ({
                      ...p,
                      ten_nhom: val,
                      ...(!groupCodeEdited ? { ma_nhom: toMaLoaiCode(val) } : {}),
                    }));
                  }}
                />
              </div>
              <div>
                <Label>Mã nhóm *</Label>
                <Input
                  required
                  disabled={!!editingGroup}
                  value={groupForm.ma_nhom}
                  onChange={(e) => {
                    setGroupCodeEdited(true);
                    setGroupForm((p) => ({ ...p, ma_nhom: e.target.value }));
                  }}
                />
              </div>
              <div>
                <Label>Mô tả</Label>
                <Textarea
                  rows={2}
                  value={groupForm.mo_ta}
                  onChange={(e) => setGroupForm((p) => ({ ...p, mo_ta: e.target.value }))}
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <Switch
                    checked={groupForm.trang_thai}
                    onCheckedChange={(v) => setGroupForm((p) => ({ ...p, trang_thai: v }))}
                  />
                  Hoạt động
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <Switch
                    checked={groupForm.ap_dung_tat_ca}
                    onCheckedChange={(v) => setGroupForm((p) => ({ ...p, ap_dung_tat_ca: v }))}
                  />
                  Áp dụng tất cả loại HS
                </label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setGroupOpen(false)}>Hủy</Button>
              <Button type="submit" disabled={creatingNhom || updatingNhom}>
                {(creatingNhom || updatingNhom) && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Loại tài liệu */}
      <Dialog open={docOpen} onOpenChange={setDocOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingDoc ? 'Sửa loại tài liệu' : 'Thêm loại tài liệu'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveDoc} className="flex flex-col min-h-0 flex-1">
            <div className="px-6 py-4 overflow-y-auto space-y-3 flex-1">
              <div>
                <Label>Nhóm tài liệu *</Label>
                <SelectField
                  required
                  value={docForm.nhom_tai_lieu_id}
                  onChange={(e) =>
                    setDocForm((p) => ({ ...p, nhom_tai_lieu_id: Number(e.target.value) }))
                  }
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.ten_nhom}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Tên loại tài liệu *</Label>
                  <Input
                    required
                    value={docForm.ten_loai_tai_lieu}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDocForm((p) => ({
                        ...p,
                        ten_loai_tai_lieu: val,
                        ...(!docCodeEdited ? { ma_loai_tai_lieu: toMaLoaiCode(val) } : {}),
                      }));
                    }}
                  />
                </div>
                <div>
                  <Label>Mã loại tài liệu *</Label>
                  <Input
                    required
                    disabled={!!editingDoc}
                    value={docForm.ma_loai_tai_lieu}
                    onChange={(e) => {
                      setDocCodeEdited(true);
                      setDocForm((p) => ({ ...p, ma_loai_tai_lieu: e.target.value }));
                    }}
                  />
                </div>
              </div>
              <div>
                <Label>Mô tả</Label>
                <Textarea
                  rows={2}
                  value={docForm.mo_ta}
                  onChange={(e) => setDocForm((p) => ({ ...p, mo_ta: e.target.value }))}
                />
              </div>
              <CustomFieldsBuilder
                value={docFields}
                onChange={setDocFields}
                allowFileType={false}
                dividerTitle="Trường metadata bổ sung cho loại tài liệu"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDocOpen(false)}>Hủy</Button>
              <Button type="submit" disabled={creatingLoai || updatingLoai}>
                {(creatingLoai || updatingLoai) && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
