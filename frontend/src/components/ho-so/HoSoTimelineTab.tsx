'use client';

import React, { useState } from 'react';
import { Pencil, Trash2, Calendar, Paperclip, Clock, Loader2 } from 'lucide-react';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import { useUpdateLichSuThayDoi, useDeleteLichSuThayDoi } from '@/hooks/queries/useHoSo';
import { useLoaiThayDoiList } from '@/hooks/queries/useDanhMuc';
import MultiUploadOrLinkInput, { parseUrls } from '../common/MultiUploadOrLinkInput';
import { axiosInstance } from '@/services/api';
import { usePermissions } from '@/hooks/usePermissions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectField, Textarea } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface Props {
  lichSuData?: any[];
}

export default function HoSoTimelineTab({ lichSuData }: Props) {
  const [editingItem, setEditingItem] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    loai_thay_doi_id: '',
    noi_dung_thay_doi: '',
    tinh_trang: 'DANG_XU_LY',
    ma_so_tham_chieu: '',
    ngay_phe_duyet: '',
    cong_van_url: '',
    ghi_chu: '',
  });
  const updateMutation = useUpdateLichSuThayDoi();
  const deleteMutation = useDeleteLichSuThayDoi();
  const { data: loaiThayDoiList } = useLoaiThayDoiList();
  const { canThayDoiUpdate, canThayDoiDelete } = usePermissions();

  const sortedData = [...(lichSuData || [])].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  const getFullUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    const cleanUrl = url.startsWith('/') ? url : `/${url}`;
    return `${cleanBase}${cleanUrl}`;
  };

  const handleViewFile = async (url: string) => {
    const finalUrl = getFullUrl(url);
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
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

  const handleEditClick = (item: any) => {
    setEditingItem(item);
    setEditForm({
      loai_thay_doi_id: item.loai_thay_doi_id ? String(item.loai_thay_doi_id) : '',
      noi_dung_thay_doi: item.noi_dung_thay_doi || '',
      tinh_trang: item.tinh_trang || 'DANG_XU_LY',
      ma_so_tham_chieu: item.ma_so_tham_chieu || '',
      ngay_phe_duyet: item.ngay_phe_duyet ? dayjs(item.ngay_phe_duyet).format('YYYY-MM-DD') : '',
      cong_van_url: item.cong_van_url || '',
      ghi_chu: item.ghi_chu || '',
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    updateMutation.mutate(
      {
        id: editingItem.ho_so_chung_id,
        lichSuId: editingItem.id,
        data: {
          ...editForm,
          loai_thay_doi_id: editForm.loai_thay_doi_id ? Number(editForm.loai_thay_doi_id) : undefined,
          ngay_phe_duyet: editForm.ngay_phe_duyet || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success('Cập nhật thay đổi thành công');
          setEditingItem(null);
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật');
        },
      },
    );
  };

  const handleDelete = () => {
    if (!editingItem || !window.confirm('Xóa bản ghi lịch sử thay đổi này?')) return;
    deleteMutation.mutate(
      { id: editingItem.ho_so_chung_id, lichSuId: editingItem.id },
      {
        onSuccess: () => {
          toast.success('Đã xóa lịch sử thay đổi');
          setEditingItem(null);
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi xóa');
        },
      },
    );
  };

  const loaiItems = Array.isArray(loaiThayDoiList?.data) ? loaiThayDoiList.data : Array.isArray(loaiThayDoiList) ? loaiThayDoiList : [];

  return (
    <div className="py-2">
      {sortedData.length === 0 ? (
        <div className="py-8 text-center">
          <Clock className="h-7 w-7 text-slate-300 mx-auto mb-2" />
          <div className="text-xs text-slate-400">Chưa có lịch sử thay đổi nào</div>
        </div>
      ) : (
        <div className="relative pl-5 space-y-3 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
          {sortedData.map((item) => {
            const links = parseUrls(item.cong_van_url);
            return (
              <div key={item.id} className="relative">
                <span className="absolute -left-5 top-3 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500 shadow-xs" />
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        Lần {item.lan_thu}: {item.loai_thay_doi?.ten_loai_thay_doi || 'Thay đổi'}
                      </span>
                      {item.tinh_trang && (
                        <Badge
                          variant={
                            item.tinh_trang === 'DA_PHE_DUYET'
                              ? 'success'
                              : item.tinh_trang === 'CHUA_PHE_DUYET'
                                ? 'destructive'
                                : 'warning'
                          }
                        >
                          {item.tinh_trang}
                        </Badge>
                      )}
                      <span className="text-slate-400 tabular-nums flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {dayjs(item.created_at).format('DD/MM/YYYY HH:mm')}
                      </span>
                    </div>
                    {canThayDoiUpdate && (
                      <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleEditClick(item)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>

                  {item.noi_dung_thay_doi && (
                    <div className="text-slate-700 whitespace-pre-line">{item.noi_dung_thay_doi}</div>
                  )}

                  {(item.ma_so_tham_chieu || item.ngay_phe_duyet) && (
                    <div className="text-slate-500">
                      Mã số: <strong className="text-slate-700">{item.ma_so_tham_chieu || 'N/A'}</strong>
                      {item.ngay_phe_duyet && ` • Ngày phê duyệt: ${dayjs(item.ngay_phe_duyet).format('DD/MM/YYYY')}`}
                    </div>
                  )}

                  {links.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {links.map((l, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleViewFile(l.url)}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                        >
                          <Paperclip className="h-3 w-3" />
                          {l.name}
                        </button>
                      ))}
                    </div>
                  )}

                  {item.ghi_chu && <div className="text-slate-500 italic">{item.ghi_chu}</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!editingItem} onOpenChange={(v) => !v && setEditingItem(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Cập nhật lịch sử thay đổi</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="flex flex-col min-h-0 flex-1">
            <div className="px-6 py-4 overflow-y-auto space-y-3 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Loại thay đổi</Label>
                  <SelectField
                    value={editForm.loai_thay_doi_id}
                    onChange={(e) => setEditForm((p) => ({ ...p, loai_thay_doi_id: e.target.value }))}
                  >
                    <option value="">-- Chọn loại --</option>
                    {loaiItems.map((l: any) => (
                      <option key={l.id} value={l.id}>
                        {l.ten_loai_thay_doi}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div>
                  <Label>Tình trạng phê duyệt</Label>
                  <SelectField
                    value={editForm.tinh_trang}
                    onChange={(e) => setEditForm((p) => ({ ...p, tinh_trang: e.target.value }))}
                  >
                    <option value="DA_PHE_DUYET">Đã phê duyệt</option>
                    <option value="CHUA_PHE_DUYET">Chưa phê duyệt</option>
                    <option value="DANG_XU_LY">Đang xử lý</option>
                  </SelectField>
                </div>
              </div>
              <div>
                <Label>Nội dung thay đổi</Label>
                <Textarea
                  rows={2}
                  value={editForm.noi_dung_thay_doi}
                  onChange={(e) => setEditForm((p) => ({ ...p, noi_dung_thay_doi: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Mã số tham chiếu</Label>
                  <Input
                    value={editForm.ma_so_tham_chieu}
                    onChange={(e) => setEditForm((p) => ({ ...p, ma_so_tham_chieu: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Ngày phê duyệt</Label>
                  <Input
                    type="date"
                    value={editForm.ngay_phe_duyet}
                    onChange={(e) => setEditForm((p) => ({ ...p, ngay_phe_duyet: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <Label>Công văn / File đính kèm</Label>
                <MultiUploadOrLinkInput
                  value={editForm.cong_van_url}
                  onChange={(v) => setEditForm((p) => ({ ...p, cong_van_url: v }))}
                />
              </div>
              <div>
                <Label>Ghi chú</Label>
                <Textarea
                  rows={2}
                  value={editForm.ghi_chu}
                  onChange={(e) => setEditForm((p) => ({ ...p, ghi_chu: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="justify-between">
              {canThayDoiDelete ? (
                <Button variant="destructive-outline" size="sm" onClick={handleDelete}>
                  <Trash2 className="h-3.5 w-3.5" /> Xóa
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setEditingItem(null)}>Hủy</Button>
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Lưu
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
