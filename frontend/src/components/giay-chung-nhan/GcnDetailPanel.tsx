'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  FileText,
  Plus,
  Upload,
  Trash2,
  Pencil,
  Phone,
  Mail,
  User,
  Copy,
  Check,
  Calendar,
  Building2,
  Clock,
  Loader2,
  Paperclip,
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  X,
  RefreshCw,
  FileCheck2,
} from 'lucide-react';
import dayjs from 'dayjs';
import { GiayChungNhan, gcnService } from '@/services/gcnService';
import { uploadFile } from '@/services/api';
import { usePermissions } from '@/hooks/usePermissions';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectField, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import SoftDeleteDialog from '@/components/common/SoftDeleteDialog';

interface Props {
  gcnId: number;
  onClose: () => void;
  onEdit: (gcn: GiayChungNhan) => void;
  onDeleted: () => void;
  onChanged: () => void;
}

const STATUS_BADGE: Record<
  string,
  { label: string; variant: 'success' | 'warning' | 'destructive' | 'info' | 'secondary' }
> = {
  CON_HIEU_LUC: { label: 'Còn hiệu lực', variant: 'success' },
  SAP_HET_HAN: { label: 'Sắp hết hạn', variant: 'warning' },
  HET_HIEU_LUC: { label: 'Hết hiệu lực', variant: 'destructive' },
  DANG_GIA_HAN: { label: 'Đang gia hạn', variant: 'info' },
  DA_THU_HOI: { label: 'Đã thu hồi', variant: 'destructive' },
  KHONG_CO: { label: 'Không có', variant: 'secondary' },
};

const EVENT_BADGE: Record<
  string,
  { label: string; variant: 'info' | 'success' | 'purple' | 'warning' | 'destructive' | 'secondary' }
> = {
  CAP_MOI: { label: 'Cấp mới', variant: 'info' },
  GIA_HAN: { label: 'Gia hạn / Cấp lại', variant: 'success' },
  SUA_DOI: { label: 'Sửa đổi / Bổ sung', variant: 'info' },
  DANH_GIA_GIAM_SAT: { label: 'Đánh giá giám sát', variant: 'purple' },
  CONG_VAN_DUY_TRI: { label: 'Công văn duy trì', variant: 'info' },
  NOP_BAO_CAO: { label: 'Nộp báo cáo', variant: 'warning' },
  LUU_BAN_CU: { label: 'Phiên bản GCN cũ', variant: 'secondary' },
  THU_HOI: { label: 'Thu hồi', variant: 'destructive' },
};

function fmtDate(val?: string | null) {
  return val ? dayjs(val).format('DD/MM/YYYY') : '—';
}

function getCountdown(ngayHetHan?: string | null, voThoiHan?: boolean) {
  if (voThoiHan || !ngayHetHan) return null;
  const diff = dayjs(ngayHetHan).startOf('day').diff(dayjs().startOf('day'), 'day');
  if (diff < 0) return { text: `Quá hạn ${Math.abs(diff)} ngày`, cls: 'text-red-600 font-medium' };
  if (diff === 0) return { text: 'Hết hạn hôm nay', cls: 'text-red-600 font-semibold' };
  if (diff <= 60) return { text: `Còn ${diff} ngày`, cls: 'text-amber-600 font-medium' };
  return { text: `Còn ${diff} ngày`, cls: 'text-slate-400' };
}

export default function GcnDetailPanel({ gcnId, onClose, onEdit, onDeleted, onChanged }: Props) {
  const {
    canGcnUpdate,
    canGcnUpload,
    canGcnDelete,
    canGcnLichSuView,
    canGcnLichSuCreate,
    canGcnLichSuDelete,
  } = usePermissions();
  const [data, setData] = useState<GiayChungNhan | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [uploadingDirect, setUploadingDirect] = useState<'gcn' | 'cv' | null>(null);
  const gcnFileRef = useRef<HTMLInputElement>(null);
  const cvFileRef = useRef<HTMLInputElement>(null);

  // Dialog thêm sự kiện lịch sử & Xóa mềm (ALCOA+)
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingHist, setUploadingHist] = useState(false);
  const [softDeleteTarget, setSoftDeleteTarget] = useState<
    | { kind: 'gcn'; id: number; name: string }
    | { kind: 'history'; id: number; name: string }
    | null
  >(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const histFileRef = useRef<HTMLInputElement>(null);
  const [histForm, setHistForm] = useState({
    loai_su_kien: 'DANH_GIA_GIAM_SAT',
    ngay_thuc_hien: dayjs().format('YYYY-MM-DD'),
    hieu_luc_tu: '',
    hieu_luc_den: '',
    cap_nhat_gcn_hien_hanh: true,
    ten_tai_lieu: '',
    duong_dan_url: '',
    sha256_hash: '',
    ket_qua: '',
    ghi_chu: '',
  });

  const loadDetail = async (id: number) => {
    try {
      setLoading(true);
      const res = await gcnService.getOne(id);
      setData(res);
    } catch {
      toast.error('Không tải được chi tiết Giấy chứng nhận');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail(gcnId);
  }, [gcnId]);

  const openHistoryModal = (defaultEvent: string) => {
    setHistForm({
      loai_su_kien: defaultEvent,
      ngay_thuc_hien: dayjs().format('YYYY-MM-DD'),
      hieu_luc_tu: '',
      hieu_luc_den: '',
      cap_nhat_gcn_hien_hanh: true,
      ten_tai_lieu: '',
      duong_dan_url: '',
      sha256_hash: '',
      ket_qua: '',
      ghi_chu: '',
    });
    setHistoryOpen(true);
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success('Đã sao chép');
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleDirectUpload = async (file: File | undefined, type: 'gcn' | 'cv') => {
    if (!file || !data) return;
    try {
      setUploadingDirect(type);
      const res = await uploadFile(file);
      await gcnService.update(
        data.id,
        type === 'gcn'
          ? {
              file_gcn_ten: res.originalName || file.name,
              file_gcn_url: res.url,
              file_gcn_sha256: res.sha256 || null,
            }
          : {
              file_cong_van_ten: res.originalName || file.name,
              file_cong_van_url: res.url,
              file_cong_van_sha256: res.sha256 || null,
            },
      );
      toast.success('Tải file lên thành công');
      await loadDetail(data.id);
      onChanged();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi tải file');
    } finally {
      setUploadingDirect(null);
    }
  };

  const handleUploadHistory = async (file?: File) => {
    if (!file) return;
    try {
      setUploadingHist(true);
      const res = await uploadFile(file);
      setHistForm((p) => ({
        ...p,
        ten_tai_lieu: res.originalName || file.name,
        duong_dan_url: res.url,
        sha256_hash: res.sha256 || '',
      }));
      toast.success('Tải file lên thành công');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi tải file');
    } finally {
      setUploadingHist(false);
    }
  };

  const handleSaveHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await gcnService.addLichSu(gcnId, {
        ...histForm,
        hieu_luc_tu: histForm.hieu_luc_tu || null,
        hieu_luc_den: histForm.hieu_luc_den || null,
      });
      toast.success('Đã ghi nhận lịch sử duy trì');
      setHistoryOpen(false);
      await loadDetail(gcnId);
      onChanged();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu lịch sử');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHistory = (id: number) => {
    setSoftDeleteTarget({ kind: 'history', id, name: `Bản ghi lịch sử #${id}` });
  };

  const handleDeleteGcn = () => {
    if (!data) return;
    setSoftDeleteTarget({ kind: 'gcn', id: data.id, name: data.ten_gcn });
  };

  const handleConfirmSoftDelete = async (reason: string) => {
    if (!softDeleteTarget) return;
    try {
      setDeletingBusy(true);
      if (softDeleteTarget.kind === 'gcn') {
        await gcnService.remove(softDeleteTarget.id, reason);
        toast.success('Đã xóa Giấy chứng nhận');
        setSoftDeleteTarget(null);
        onDeleted();
      } else {
        await gcnService.deleteLichSu(softDeleteTarget.id, reason);
        toast.success('Đã xóa bản ghi lịch sử');
        setSoftDeleteTarget(null);
        await loadDetail(gcnId);
        onChanged();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi khi xóa bản ghi');
    } finally {
      setDeletingBusy(false);
    }
  };

  const statusMeta = data
    ? STATUS_BADGE[data.trang_thai] || { label: data.trang_thai, variant: 'secondary' as const }
    : null;
  const cd = data ? getCountdown(data.ngay_het_han, data.vo_thoi_han) : null;

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50/70 overflow-y-auto overflow-x-hidden min-w-0">
      <input
        ref={gcnFileRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
        className="hidden"
        onChange={(e) => {
          handleDirectUpload(e.target.files?.[0], 'gcn');
          e.target.value = '';
        }}
      />
      <input
        ref={cvFileRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
        className="hidden"
        onChange={(e) => {
          handleDirectUpload(e.target.files?.[0], 'cv');
          e.target.value = '';
        }}
      />

      {/* Sticky Topbar giống Hồ Sơ Công Bố */}
      <div className="px-4 sm:px-6 py-3 border-b border-slate-200/80 flex justify-between items-center gap-2 bg-white shadow-2xs sticky top-0 z-10 shrink-0">
        <div className="flex items-center gap-2 min-w-0 text-xs text-slate-500">
          <Button size="sm" variant="ghost" className="shrink-0 -ml-2" onClick={onClose}>
            <ArrowLeft className="h-4 w-4" />
            Danh sách
          </Button>
          <span className="h-4 w-px bg-slate-200 shrink-0" />
          <span className="hidden sm:inline">Giấy chứng nhận</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0 hidden sm:inline" />
          <span className="font-semibold text-slate-800 truncate">
            {data ? data.ten_gcn : `#${gcnId}`}
          </span>
        </div>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Đóng chi tiết"
          title="Đóng chi tiết"
          className="hidden lg:inline-flex shrink-0"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {loading || !data ? (
        <div className="p-6 space-y-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : (
        <div className="p-4 sm:p-6 space-y-5">
          {/* Card 1: Tiêu đề + Action Toolbar ngang hài hòa */}
          <Card className="p-5">
            <div className="flex flex-col gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  {data.loai_gcn && <Badge variant="info">{data.loai_gcn.ten_loai}</Badge>}
                  {statusMeta && <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>}
                </div>
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 m-0 break-words">
                  {data.ten_gcn}
                </h1>
                <div className="mt-1 text-xs font-medium text-emerald-700 flex flex-wrap items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{data.co_so?.ten_co_so}</span>
                  {data.so_gcn && <span className="text-slate-400 font-mono">• Số: {data.so_gcn}</span>}
                  {data.ma_so_gcn && <span className="text-slate-400 font-mono">• Mã số: {data.ma_so_gcn}</span>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                {canGcnUpdate && (
                  <Button size="sm" onClick={() => onEdit(data)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Chỉnh sửa
                  </Button>
                )}

                {canGcnLichSuCreate && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => openHistoryModal('GIA_HAN')}>
                      <RefreshCw className="h-3.5 w-3.5 text-emerald-600" />
                      Gia hạn
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openHistoryModal('DANH_GIA_GIAM_SAT')}>
                      <FileCheck2 className="h-3.5 w-3.5 text-violet-600" />
                      Đánh giá
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openHistoryModal('CONG_VAN_DUY_TRI')}>
                      <Plus className="h-3.5 w-3.5 text-sky-600" />
                      CV duy trì
                    </Button>
                  </>
                )}

                {canGcnDelete && (
                  <Button
                    size="sm"
                    variant="destructive-outline"
                    className="sm:ml-auto"
                    onClick={handleDeleteGcn}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa GCN
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Card 2: Thông tin tổng quan */}
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
              Thông tin tổng quan
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-sm">
              <div>
                <div className="text-xs text-slate-400">Cơ sở / Địa điểm</div>
                <div className="font-semibold text-slate-900 mt-0.5">{data.co_so?.ten_co_so}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Loại Giấy chứng nhận</div>
                <div className="font-semibold text-slate-900 mt-0.5">{data.loai_gcn?.ten_loai}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Số GCN / Lần cấp</div>
                <div className="font-medium text-slate-800 mt-0.5">
                  {[data.so_gcn, data.lan_cap].filter(Boolean).join(' • ') || '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Mã số GCN</div>
                <div className="font-medium text-slate-800 font-mono mt-0.5">{data.ma_so_gcn || '—'}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-slate-400">Phạm vi GCN</div>
                <div className="text-slate-800 whitespace-pre-line mt-0.5 leading-relaxed">
                  {data.pham_vi_gcn || '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Hiệu lực</div>
                <div className="font-semibold text-slate-900 tabular-nums mt-0.5">
                  {data.vo_thoi_han
                    ? data.ngay_cap
                      ? `${fmtDate(data.ngay_cap)} — Vô thời hạn (∞)`
                      : 'Vô thời hạn (∞)'
                    : `${fmtDate(data.ngay_cap)} — ${fmtDate(data.ngay_het_han)}`}
                </div>
                {cd && <div className={cn('text-xs tabular-nums mt-0.5', cd.cls)}>{cd.text}</div>}
              </div>
              <div>
                <div className="text-xs text-slate-400">Bộ phận phụ trách</div>
                <div className="font-medium text-slate-800 mt-0.5">{data.bo_phan_phu_trach || '—'}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Đánh giá duy trì / giám sát</div>
                <div className="font-medium text-slate-800 mt-0.5">
                  {data.ghi_chu_danh_gia || fmtDate(data.ngay_danh_gia_tiep_theo)}
                  {data.thang_danh_gia && (
                    <Badge variant="info" className="ml-2 text-[10px] py-0">
                      Tháng {data.thang_danh_gia}
                    </Badge>
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Hạn nộp báo cáo</div>
                <div className="font-semibold text-amber-700 tabular-nums mt-0.5">
                  {fmtDate(data.han_nop_bao_cao)}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-slate-400">Ghi chú</div>
                <div className="text-slate-700 whitespace-pre-line mt-0.5">{data.ghi_chu || '—'}</div>
              </div>
              {data.yeu_cau_bao_cao && (
                <div className="sm:col-span-2 rounded-lg border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-900">
                  <div className="font-semibold flex items-center gap-1.5 mb-1">
                    <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                    Yêu cầu nộp báo cáo
                  </div>
                  <div className="whitespace-pre-line leading-relaxed">{data.yeu_cau_bao_cao}</div>
                </div>
              )}
            </div>
          </Card>

          {/* Card 3: Tài liệu đính kèm */}
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
              Tài liệu đính kèm
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-400 mb-1">File Giấy chứng nhận</div>
                  {data.file_gcn_url ? (
                    <button
                      type="button"
                      onClick={() => gcnService.openFile(data.file_gcn_url!, data.file_gcn_ten)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline border-0 bg-transparent p-0 cursor-pointer max-w-full"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{data.file_gcn_ten || 'Xem file GCN'}</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Chưa tải lên</span>
                  )}
                </div>
                {canGcnUpload && (
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={uploadingDirect === 'gcn'}
                    onClick={() => gcnFileRef.current?.click()}
                  >
                    {uploadingDirect === 'gcn' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {data.file_gcn_url ? 'Thay' : 'Tải lên'}
                  </Button>
                )}
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-400 mb-1">Công văn duy trì</div>
                  {data.file_cong_van_url ? (
                    <button
                      type="button"
                      onClick={() =>
                        gcnService.openFile(data.file_cong_van_url!, data.file_cong_van_ten)
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline border-0 bg-transparent p-0 cursor-pointer max-w-full"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{data.file_cong_van_ten || 'Xem công văn'}</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Chưa có</span>
                  )}
                </div>
                {canGcnUpload && (
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={uploadingDirect === 'cv'}
                    onClick={() => cvFileRef.current?.click()}
                  >
                    {uploadingDirect === 'cv' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {data.file_cong_van_url ? 'Thay' : 'Tải lên'}
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Card 4: Cơ quan liên hệ */}
          {data.co_quan && (
            <Card className="overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
                Cơ quan / Tổ chức liên hệ
              </div>
              <div className="p-5 space-y-2">
                <div className="text-sm font-semibold text-slate-900">{data.co_quan.ten_co_quan}</div>
                {data.co_quan.phong_ban && (
                  <div className="text-xs text-slate-500">{data.co_quan.phong_ban}</div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  {data.co_quan.nguoi_lien_he && (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs text-slate-700">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      {data.co_quan.nguoi_lien_he}
                    </span>
                  )}
                  {data.co_quan.so_dien_thoai && (
                    <button
                      type="button"
                      onClick={() => copyText(data.co_quan!.so_dien_thoai!, 'phone')}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:border-emerald-400 cursor-pointer"
                    >
                      <Phone className="h-3.5 w-3.5 text-emerald-600" />
                      <span>{data.co_quan.so_dien_thoai}</span>
                      {copiedKey === 'phone' ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3 text-slate-400" />
                      )}
                    </button>
                  )}
                  {data.co_quan.email && (
                    <button
                      type="button"
                      onClick={() => copyText(data.co_quan!.email!, 'email')}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:border-emerald-400 cursor-pointer"
                    >
                      <Mail className="h-3.5 w-3.5 text-sky-600" />
                      <span>{data.co_quan.email}</span>
                      {copiedKey === 'email' ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3 text-slate-400" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Card 5: Timeline Lịch sử duy trì */}
          {canGcnLichSuView && (
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-3 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">
                Timeline Lịch sử duy trì &amp; Phiên bản ({data.lich_su_duy_tri?.length || 0})
              </span>
              {canGcnLichSuCreate && (
                <Button size="xs" onClick={() => openHistoryModal('DANH_GIA_GIAM_SAT')}>
                  <Plus className="h-3.5 w-3.5" />
                  Ghi nhận
                </Button>
              )}
            </div>
            <div className="p-5">
              {!data.lich_su_duy_tri || data.lich_su_duy_tri.length === 0 ? (
                <div className="py-8 text-center">
                  <Clock className="h-7 w-7 text-slate-300 mx-auto mb-2" />
                  <div className="text-xs text-slate-500">Chưa có lịch sử duy trì</div>
                </div>
              ) : (
                <div className="relative pl-5 space-y-3 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
                  {data.lich_su_duy_tri.map((ls) => {
                    const meta = EVENT_BADGE[ls.loai_su_kien] || {
                      label: ls.loai_su_kien,
                      variant: 'secondary' as const,
                    };
                    return (
                      <div key={ls.id} className="relative">
                        <span className="absolute -left-5 top-3 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500 shadow-xs" />
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 text-xs space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Badge variant={meta.variant}>{meta.label}</Badge>
                              <span className="text-slate-500 font-medium tabular-nums flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {fmtDate(ls.ngay_thuc_hien)}
                              </span>
                            </div>
                            {canGcnLichSuDelete && (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6 text-slate-400 hover:text-red-600"
                                onClick={() => handleDeleteHistory(ls.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                          {(ls.hieu_luc_tu || ls.hieu_luc_den) && (
                            <div className="text-slate-600 tabular-nums">
                              Hiệu lực: {fmtDate(ls.hieu_luc_tu)} — {fmtDate(ls.hieu_luc_den)}
                            </div>
                          )}
                          {ls.ket_qua && (
                            <div className="font-semibold text-slate-800">Kết quả: {ls.ket_qua}</div>
                          )}
                          {ls.ghi_chu && (
                            <div className="text-slate-600 whitespace-pre-line">{ls.ghi_chu}</div>
                          )}
                          {ls.duong_dan_url && (
                            <button
                              type="button"
                              onClick={() =>
                                gcnService.openFile(ls.duong_dan_url!, ls.ten_tai_lieu)
                              }
                              className="inline-flex items-center gap-1.5 text-emerald-700 font-medium hover:underline border-0 bg-transparent p-0 cursor-pointer pt-1"
                            >
                              <Paperclip className="h-3.5 w-3.5" />
                              {ls.ten_tai_lieu || 'Xem tài liệu đính kèm'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
          )}
        </div>
      )}

      {/* Dialog ghi nhận lịch sử */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Ghi nhận Lịch sử duy trì / Gia hạn</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveHistory} className="flex flex-col">
            <div className="px-6 py-4 space-y-3.5 overflow-y-auto max-h-[65dvh]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Loại sự kiện</Label>
                  <SelectField
                    value={histForm.loai_su_kien}
                    onChange={(e) => setHistForm((p) => ({ ...p, loai_su_kien: e.target.value }))}
                  >
                    <option value="DANH_GIA_GIAM_SAT">Đánh giá giám sát</option>
                    <option value="CONG_VAN_DUY_TRI">Công văn duy trì</option>
                    <option value="GIA_HAN">Gia hạn / Cấp lại GCN mới</option>
                    <option value="SUA_DOI">Sửa đổi / Cập nhật phạm vi</option>
                    <option value="NOP_BAO_CAO">Nộp báo cáo duy trì</option>
                    <option value="THU_HOI">Thu hồi GCN</option>
                  </SelectField>
                </div>
                <div>
                  <Label>Ngày thực hiện</Label>
                  <Input
                    type="date"
                    value={histForm.ngay_thuc_hien}
                    onChange={(e) => setHistForm((p) => ({ ...p, ngay_thuc_hien: e.target.value }))}
                  />
                </div>
              </div>

              {['GIA_HAN', 'SUA_DOI', 'CAP_MOI'].includes(histForm.loai_su_kien) && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Hiệu lực mới từ</Label>
                      <Input
                        type="date"
                        value={histForm.hieu_luc_tu}
                        onChange={(e) => setHistForm((p) => ({ ...p, hieu_luc_tu: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label>Hiệu lực mới đến</Label>
                      <Input
                        type="date"
                        value={histForm.hieu_luc_den}
                        onChange={(e) => setHistForm((p) => ({ ...p, hieu_luc_den: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <Switch
                      checked={histForm.cap_nhat_gcn_hien_hanh}
                      onCheckedChange={(v) =>
                        setHistForm((p) => ({ ...p, cap_nhat_gcn_hien_hanh: v }))
                      }
                    />
                    <span className="text-xs text-slate-700">
                      Tự động lưu bản GCN cũ &amp; cập nhật bản mới lên hiện hành
                    </span>
                  </div>
                </>
              )}

              <div>
                <Label>File đính kèm</Label>
                <input
                  ref={histFileRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    handleUploadHistory(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={uploadingHist}
                    onClick={() => histFileRef.current?.click()}
                  >
                    {uploadingHist ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {histForm.duong_dan_url ? 'Đổi file khác' : 'Tải lên file'}
                  </Button>
                  {histForm.duong_dan_url && (
                    <span className="text-xs text-emerald-700 truncate max-w-[240px]">
                      {histForm.ten_tai_lieu}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <Label>Kết quả / Trạng thái</Label>
                <Input
                  placeholder="VD: Đạt đánh giá giám sát lần 1..."
                  value={histForm.ket_qua}
                  onChange={(e) => setHistForm((p) => ({ ...p, ket_qua: e.target.value }))}
                />
              </div>
              <div>
                <Label>Ghi chú</Label>
                <Textarea
                  rows={2}
                  value={histForm.ghi_chu}
                  onChange={(e) => setHistForm((p) => ({ ...p, ghi_chu: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setHistoryOpen(false)}>Hủy</Button>
              <Button type="submit" disabled={saving || uploadingHist}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu sự kiện
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <SoftDeleteDialog
        open={!!softDeleteTarget}
        title={
          softDeleteTarget?.kind === 'gcn'
            ? 'Xóa Giấy chứng nhận'
            : 'Xóa Lịch sử duy trì'
        }
        targetName={softDeleteTarget?.name}
        loading={deletingBusy}
        onClose={() => setSoftDeleteTarget(null)}
        onConfirm={handleConfirmSoftDelete}
      />
    </div>
  );
}
