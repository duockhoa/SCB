'use client';

import { CSSProperties, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  ShieldCheck,
  Plus,
  Search,
  FileText,
  Upload,
  Eye,
  Pencil,
  Trash2,
  CalendarDays,
  X,
  Loader2,
  Lock,
} from 'lucide-react';
import dayjs from 'dayjs';
import {
  CoQuanLienHe,
  DmCoSo,
  DmLoaiGcn,
  GiayChungNhan,
  gcnService,
} from '@/services/gcnService';
import { uploadFile } from '@/services/api';
import { usePermissions } from '@/hooks/usePermissions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input, SelectField } from '@/components/ui/input';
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
import { cn } from '@/lib/utils';
import GcnFormModal from '@/components/giay-chung-nhan/GcnFormModal';
import GcnDetailPanel from '@/components/giay-chung-nhan/GcnDetailPanel';
import SoftDeleteDialog from '@/components/common/SoftDeleteDialog';

const STATUS_META: Record<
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

function fmtDate(val?: string | null) {
  return val ? dayjs(val).format('DD/MM/YYYY') : '';
}

function getExpiryCountdown(ngayHetHan?: string | null, voThoiHan?: boolean) {
  if (voThoiHan) return { text: 'Vô thời hạn (∞)', tone: 'text-slate-500' };
  if (!ngayHetHan) return null;
  const diff = dayjs(ngayHetHan).startOf('day').diff(dayjs().startOf('day'), 'day');
  if (diff < 0) return { text: `Quá hạn ${Math.abs(diff)} ngày`, tone: 'text-red-600 font-medium' };
  if (diff === 0) return { text: 'Hết hạn hôm nay', tone: 'text-red-600 font-semibold' };
  if (diff <= 60) return { text: `Còn ${diff} ngày`, tone: 'text-amber-600 font-medium' };
  return { text: `Còn ${diff} ngày`, tone: 'text-slate-400' };
}

function GiayChungNhanContent() {
  const searchParams = useSearchParams();
  const { canGcnView, canGcnCreate, canGcnUpdate, canGcnUpload, canGcnDelete } = usePermissions();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'list');
  const [loading, setLoading] = useState(false);
  const [quickUploadingId, setQuickUploadingId] = useState<number | null>(null);
  const quickFileRef = useRef<HTMLInputElement>(null);
  const quickTargetRef = useRef<GiayChungNhan | null>(null);

  const [list, setList] = useState<GiayChungNhan[]>([]);
  const [totalGcn, setTotalGcn] = useState<number>(0);
  const [coSoList, setCoSoList] = useState<DmCoSo[]>([]);
  const [loaiList, setLoaiList] = useState<DmLoaiGcn[]>([]);
  const [coQuanList, setCoQuanList] = useState<CoQuanLienHe[]>([]);

  // Filters
  const [coSoId, setCoSoId] = useState<number | undefined>(undefined);
  const [loaiId, setLoaiId] = useState<string>('');
  const [trangThai, setTrangThai] = useState<string>(searchParams.get('trang_thai') || '');
  const [thangDanhGia, setThangDanhGia] = useState<string>('');
  const [search, setSearch] = useState('');

  // Master-Detail state (giống Hồ sơ công bố)
  const initialIdParam = searchParams.get('id');
  const [selectedId, setSelectedId] = useState<number | null>(
    initialIdParam ? Number(initialIdParam) : null,
  );
  const [masterWidth, setMasterWidth] = useState(34);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // Dialog Thêm / Sửa & Xóa mềm (ALCOA+)
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<GiayChungNhan | null>(null);
  const [deletingGcn, setDeletingGcn] = useState<GiayChungNhan | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const currentMonth = new Date().getMonth() + 1;

  const selectGcn = (id: number | null) => {
    setSelectedId(id);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', id ? `/giay-chung-nhan?id=${id}` : '/giay-chung-nhan');
    }
  };

  const handleMouseDown = () => {
    isDragging.current = true;
    const onMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      if (pct >= 24 && pct <= 55) setMasterWidth(pct);
    };
    const onUp = () => {
      isDragging.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const loadMasterData = useCallback(async () => {
    try {
      const [cs, loai, cq] = await Promise.all([
        gcnService.getCoSoList(),
        gcnService.getLoaiList(),
        gcnService.getCoQuanList(),
      ]);
      setCoSoList(cs || []);
      setLoaiList(loai || []);
      setCoQuanList(cq || []);
      setTotalGcn((cs || []).reduce((sum, item) => sum + (item._count?.giay_chung_nhan ?? 0), 0));
    } catch {
      // ignore
    }
  }, []);

  const loadList = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, any> = {};
      if (coSoId) params.co_so_id = coSoId;
      if (loaiId) params.loai_gcn_id = Number(loaiId);
      if (trangThai) params.trang_thai = trangThai;
      if (thangDanhGia) params.thang_danh_gia = Number(thangDanhGia);
      if (search.trim()) params.search = search.trim();
      const data = await gcnService.getAll(params);
      setList(data || []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không tải được danh sách Giấy chứng nhận');
    } finally {
      setLoading(false);
    }
  }, [coSoId, loaiId, trangThai, thangDanhGia, search]);

  useEffect(() => {
    if (!canGcnView) return;
    loadMasterData();
  }, [canGcnView, loadMasterData]);

  useEffect(() => {
    if (!canGcnView) return;
    loadList();
  }, [canGcnView, loadList]);

  const refreshAll = () => {
    loadMasterData();
    loadList();
  };

  const hasActiveFilter = !!(coSoId || loaiId || trangThai || thangDanhGia || search.trim());
  const clearFilters = () => {
    setCoSoId(undefined);
    setLoaiId('');
    setTrangThai('');
    setThangDanhGia('');
    setSearch('');
  };

  const handleQuickUpload = async (file?: File) => {
    const target = quickTargetRef.current;
    if (!file || !target) return;
    try {
      setQuickUploadingId(target.id);
      const res = await uploadFile(file);
      await gcnService.update(target.id, {
        file_gcn_ten: res.originalName || file.name,
        file_gcn_url: res.url,
        file_gcn_sha256: res.sha256 || null,
      });
      toast.success(`Đã tải lên file cho "${target.ten_gcn}"`);
      refreshAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi tải file lên');
    } finally {
      setQuickUploadingId(null);
      quickTargetRef.current = null;
    }
  };

  if (!canGcnView) {
    return (
      <div className="p-8 h-full flex items-center justify-center">
        <Card className="max-w-md w-full p-8 text-center space-y-3">
          <div className="mx-auto h-12 w-12 rounded-full bg-red-50 flex items-center justify-center text-red-600">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 m-0">Không có quyền truy cập</h2>
          <p className="text-xs text-slate-500 m-0">
            Bạn chưa được cấp quyền xem module Giấy chứng nhận &amp; Pháp lý cơ sở (GCN_VIEW).
          </p>
        </Card>
      </div>
    );
  }

  // CHẾ ĐỘ MASTER-DETAIL (khi đang chọn xem chi tiết 1 GCN — giống hệt Hồ Sơ Công Bố)
  if (selectedId) {
    return (
      <div ref={containerRef} className="flex h-full bg-white overflow-hidden relative">
        {/* Master Pane bên trái */}
        <div
          className="hidden lg:flex flex-col border-r border-slate-200/80 bg-white min-w-0"
          style={
            {
              width: `${masterWidth}%`,
              transition: isDragging.current ? 'none' : 'width 0.2s',
            } as CSSProperties
          }
        >
          <div className="px-4 py-3 border-b border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-sm text-slate-900 truncate">Giấy chứng nhận</span>
              <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
                {list.length}
              </span>
            </div>
            {canGcnCreate && (
              <Button
                size="xs"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm mới
              </Button>
            )}
          </div>

          {/* Search nhanh trong Master Pane */}
          <div className="p-2.5 border-b border-slate-100 shrink-0">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Tìm nhanh GCN, cơ sở..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8 text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {list.map((item) => {
              const meta = STATUS_META[item.trang_thai] || {
                label: item.trang_thai,
                variant: 'secondary' as const,
              };
              const isSelected = selectedId === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => selectGcn(item.id)}
                  className={cn(
                    'px-4 py-3 cursor-pointer hover:bg-slate-50/90 transition-colors border-l-[3px]',
                    isSelected
                      ? 'bg-emerald-50/60 border-l-emerald-600'
                      : 'border-l-transparent',
                  )}
                >
                  <div
                    className={cn(
                      'font-semibold text-xs sm:text-sm line-clamp-2 leading-snug',
                      isSelected ? 'text-emerald-700' : 'text-slate-900',
                    )}
                  >
                    {item.ten_gcn}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 truncate">
                    {item.co_so?.ten_co_so}
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1.5">
                    <Badge variant="outline" className="text-[10px] py-0 max-w-[160px] truncate">
                      {item.loai_gcn?.ten_loai || item.loai_gcn?.ma_loai}
                    </Badge>
                    <Badge variant={meta.variant} className="text-[10px] py-0 shrink-0">
                      {meta.label}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Drag Handle */}
        <div
          onMouseDown={handleMouseDown}
          className="hidden lg:block w-1.5 hover:w-2 bg-transparent hover:bg-emerald-500/20 cursor-col-resize transition-all shrink-0 relative group"
        >
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-slate-200 group-hover:bg-emerald-500 transition-colors" />
        </div>

        {/* Detail Pane bên phải */}
        <GcnDetailPanel
          gcnId={selectedId}
          onClose={() => selectGcn(null)}
          onEdit={(gcn) => {
            setEditing(gcn);
            setFormOpen(true);
          }}
          onDeleted={() => {
            selectGcn(null);
            refreshAll();
          }}
          onChanged={refreshAll}
        />

        <GcnFormModal
          open={formOpen}
          editing={editing}
          coSoList={coSoList}
          loaiList={loaiList}
          coQuanList={coQuanList}
          onClose={() => setFormOpen(false)}
          onSaved={refreshAll}
        />
      </div>
    );
  }

  // CHẾ ĐỘ DANH SÁCH TOÀN MÀN HÌNH
  return (
    <div className="p-4 sm:p-6 h-full overflow-y-auto space-y-5 bg-slate-50/60">
      <input
        ref={quickFileRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
        className="hidden"
        onChange={(e) => {
          handleQuickUpload(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 m-0 flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
            <ShieldCheck className="h-5 w-5" />
          </span>
          Giấy chứng nhận &amp; Pháp lý cơ sở
        </h1>

        {canGcnCreate && (
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Thêm mới
          </Button>
        )}
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="list">
            <ShieldCheck className="h-3.5 w-3.5" />
            Danh sách GCN ({list.length})
          </TabsTrigger>
          <TabsTrigger value="calendar">
            <CalendarDays className="h-3.5 w-3.5" />
            Lịch đánh giá 12 tháng
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: DANH SÁCH GIẤY CHỨNG NHẬN */}
        <TabsContent value="list" className="space-y-3.5">
          {/* Segmented Pills chọn nhanh Cơ sở */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCoSoId(undefined)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer border',
                !coSoId
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900',
              )}
            >
              <span>Tất cả cơ sở</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.2 text-[10px] tabular-nums',
                  !coSoId ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500',
                )}
              >
                {totalGcn || list.length}
              </span>
            </button>
            {coSoList.map((cs) => {
              const active = coSoId === cs.id;
              return (
                <button
                  key={cs.id}
                  type="button"
                  onClick={() => setCoSoId(active ? undefined : cs.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer border',
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900',
                  )}
                >
                  <span>{cs.ten_co_so}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.2 text-[10px] tabular-nums',
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500',
                    )}
                  >
                    {cs._count?.giay_chung_nhan ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Filters */}
          <Card className="p-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  aria-label="Tìm kiếm giấy chứng nhận"
                  placeholder="Tìm tên GCN, số GCN, mã số GCN, phạm vi, bộ phận..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <SelectField
                aria-label="Lọc theo loại GCN"
                value={loaiId}
                onChange={(e) => setLoaiId(e.target.value)}
                className="w-full sm:w-52"
              >
                <option value="">Tất cả loại GCN</option>
                {loaiList.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.ten_loai}
                  </option>
                ))}
              </SelectField>
              <SelectField
                aria-label="Lọc theo trạng thái"
                value={trangThai}
                onChange={(e) => setTrangThai(e.target.value)}
                className="w-full sm:w-44"
              >
                <option value="">Tất cả trạng thái</option>
                {Object.entries(STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </SelectField>
              <SelectField
                aria-label="Lọc theo tháng đánh giá"
                value={thangDanhGia}
                onChange={(e) => setThangDanhGia(e.target.value)}
                className="w-full sm:w-36"
              >
                <option value="">Tất cả tháng</option>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    Tháng {i + 1}
                  </option>
                ))}
              </SelectField>

              {hasActiveFilter && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-slate-500">
                  <X className="h-3.5 w-3.5" />
                  Xóa bộ lọc
                </Button>
              )}
            </div>
          </Card>

          {/* Data Table */}
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-11 text-center">#</TableHead>
                  <TableHead className="min-w-[160px]">Cơ sở / Địa điểm</TableHead>
                  <TableHead className="min-w-[230px]">Giấy chứng nhận</TableHead>
                  <TableHead className="min-w-[165px]">Hiệu lực &amp; Trạng thái</TableHead>
                  <TableHead className="min-w-[160px]">Tài liệu</TableHead>
                  <TableHead className="min-w-[155px]">Đánh giá &amp; Báo cáo</TableHead>
                  <TableHead className="w-28 text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={7}>
                        <Skeleton className="h-9 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : list.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-14 text-center">
                      <ShieldCheck className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                      <div className="text-sm font-medium text-slate-700">
                        Không tìm thấy Giấy chứng nhận nào
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  list.map((r, idx) => {
                    const meta = STATUS_META[r.trang_thai] || {
                      label: r.trang_thai,
                      variant: 'secondary' as const,
                    };
                    const countdown = getExpiryCountdown(r.ngay_het_han, r.vo_thoi_han);
                    const isUploadingThis = quickUploadingId === r.id;

                    return (
                      <TableRow key={r.id} className="group">
                        <TableCell className="text-center text-xs text-slate-400 tabular-nums">
                          {idx + 1}
                        </TableCell>

                        <TableCell>
                          <div className="text-xs font-semibold text-slate-800">
                            {r.co_so?.ten_co_so}
                          </div>
                          {r.co_quan && (
                            <div className="text-[11px] text-slate-400 truncate max-w-[160px] mt-0.5">
                              {r.co_quan.ten_co_quan}
                            </div>
                          )}
                        </TableCell>

                        <TableCell>
                          <button
                            type="button"
                            onClick={() => selectGcn(r.id)}
                            className="text-left text-xs sm:text-sm font-semibold text-slate-900 hover:text-emerald-700 transition-colors border-0 bg-transparent p-0 cursor-pointer leading-snug"
                          >
                            {r.ten_gcn}
                          </button>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {r.loai_gcn?.ten_loai && (
                              <Badge variant="outline" className="text-[10px] py-0 max-w-[200px] truncate">
                                {r.loai_gcn.ten_loai}
                              </Badge>
                            )}
                            {r.so_gcn && (
                              <span className="text-[11px] font-mono text-slate-500">Số: {r.so_gcn}</span>
                            )}
                            {r.ma_so_gcn && (
                              <span className="text-[11px] font-mono text-slate-500">Mã số: {r.ma_so_gcn}</span>
                            )}
                            {r.bo_phan_phu_trach && (
                              <Badge variant="purple" className="text-[10px] py-0">
                                {r.bo_phan_phu_trach}
                              </Badge>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="whitespace-nowrap">
                          <div className="space-y-1">
                            <Badge variant={meta.variant}>{meta.label}</Badge>
                            <div className="text-xs text-slate-700 tabular-nums">
                              {r.vo_thoi_han
                                ? r.ngay_cap
                                  ? `${fmtDate(r.ngay_cap)} – ∞`
                                  : 'Vô thời hạn'
                                : r.ngay_cap || r.ngay_het_han
                                  ? `${fmtDate(r.ngay_cap)}${r.ngay_het_han ? ` – ${fmtDate(r.ngay_het_han)}` : ''}`
                                  : '—'}
                            </div>
                            {countdown && !r.vo_thoi_han && (
                              <div className={cn('text-[11px] tabular-nums', countdown.tone)}>
                                {countdown.text}
                              </div>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col items-start gap-1">
                            {r.file_gcn_url ? (
                              <button
                                type="button"
                                onClick={() => gcnService.openFile(r.file_gcn_url!, r.file_gcn_ten)}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100 cursor-pointer max-w-[155px]"
                              >
                                <FileText className="h-3 w-3 shrink-0" />
                                <span className="truncate">{r.file_gcn_ten || 'File GCN'}</span>
                              </button>
                            ) : canGcnUpload ? (
                              <button
                                type="button"
                                disabled={isUploadingThis}
                                onClick={() => {
                                  quickTargetRef.current = r;
                                  quickFileRef.current?.click();
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-emerald-400 hover:text-emerald-700 hover:bg-emerald-50/50 cursor-pointer transition-colors"
                              >
                                {isUploadingThis ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Upload className="h-3 w-3" />
                                )}
                                Tải lên file GCN
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400">Chưa có file</span>
                            )}

                            {r.file_cong_van_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  gcnService.openFile(r.file_cong_van_url!, r.file_cong_van_ten)
                                }
                                className="inline-flex items-center gap-1 rounded-md bg-sky-50 border border-sky-200/80 px-2 py-0.5 text-[11px] font-medium text-sky-700 hover:bg-sky-100 cursor-pointer max-w-[155px]"
                              >
                                <FileText className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  {r.file_cong_van_ten || 'Công văn duy trì'}
                                </span>
                              </button>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="space-y-1.5 text-xs">
                            {(r.ghi_chu_danh_gia || r.ngay_danh_gia_tiep_theo) && (
                              <div className="text-slate-700 leading-snug">
                                {r.ghi_chu_danh_gia || fmtDate(r.ngay_danh_gia_tiep_theo)}
                              </div>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5">
                              {r.thang_danh_gia && (
                                <Badge variant="info" className="text-[10px] py-0">
                                  Tháng {r.thang_danh_gia}
                                </Badge>
                              )}
                              {r.han_nop_bao_cao && (
                                <span className="text-[11px] font-medium text-amber-700 tabular-nums whitespace-nowrap">
                                  Nộp BC: {fmtDate(r.han_nop_bao_cao)}
                                </span>
                              )}
                            </div>
                            {!r.ghi_chu_danh_gia &&
                              !r.ngay_danh_gia_tiep_theo &&
                              !r.thang_danh_gia &&
                              !r.han_nop_bao_cao && (
                                <span className="text-slate-400">—</span>
                              )}
                          </div>
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Xem chi tiết"
                              title="Xem chi tiết"
                              onClick={() => selectGcn(r.id)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            {canGcnUpdate && (
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Chỉnh sửa"
                                title="Chỉnh sửa"
                                onClick={() => {
                                  setEditing(r);
                                  setFormOpen(true);
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {canGcnDelete && (
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Xóa"
                                title="Xóa"
                                className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                                onClick={() => setDeletingGcn(r)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* TAB 2: LỊCH ĐÁNH GIÁ 12 THÁNG */}
        <TabsContent value="calendar" className="space-y-3.5">
          {/* Lọc nhanh Cơ sở trên lịch 12 tháng */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCoSoId(undefined)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer border',
                !coSoId
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
              )}
            >
              Tất cả cơ sở
            </button>
            {coSoList.map((cs) => (
              <button
                key={cs.id}
                type="button"
                onClick={() => setCoSoId(coSoId === cs.id ? undefined : cs.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer border',
                  coSoId === cs.id
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
                )}
              >
                {cs.ten_co_so}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {Array.from({ length: 12 }, (_, idx) => {
              const month = idx + 1;
              const isCurrent = month === currentMonth;
              const monthItems = list.filter((g) => g.thang_danh_gia === month);
              const today = dayjs().startOf('day');
              return (
                <Card
                  key={month}
                  className={cn(
                    'flex flex-col overflow-hidden transition-all min-h-[150px]',
                    isCurrent && 'border-emerald-500 ring-2 ring-emerald-500/20',
                  )}
                >
                  <div
                    className={cn(
                      'flex items-center justify-between px-4 py-2.5 border-b text-xs font-semibold',
                      isCurrent
                        ? 'bg-emerald-50/90 border-emerald-200 text-emerald-800'
                        : 'bg-slate-50/80 border-slate-100 text-slate-700',
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      Tháng {month}
                      {isCurrent && (
                        <Badge variant="success" className="text-[10px] py-0">
                          Hiện tại
                        </Badge>
                      )}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] tabular-nums',
                        monthItems.length > 0
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200/80 text-slate-500',
                      )}
                    >
                      {monthItems.length}
                    </span>
                  </div>

                  <div
                    className={cn(
                      'p-3 flex-1',
                      monthItems.length === 0 ? 'flex items-center justify-center' : 'space-y-2',
                    )}
                  >
                    {monthItems.length === 0 ? (
                      <div className="text-xs text-slate-400 italic text-center">
                        Không có lịch đánh giá
                      </div>
                    ) : (
                      monthItems.map((item) => {
                        const evalDate = item.ngay_danh_gia_tiep_theo
                          ? dayjs(item.ngay_danh_gia_tiep_theo).startOf('day')
                          : null;
                        const diffDays = evalDate ? evalDate.diff(today, 'day') : null;
                        const isOverdue = diffDays !== null && diffDays < 0;
                        const isUpcoming = diffDays !== null && diffDays >= 0 && diffDays <= 45;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => selectGcn(item.id)}
                            className={cn(
                              'w-full text-left rounded-lg border p-2.5 transition-colors cursor-pointer space-y-0.5',
                              isOverdue
                                ? 'border-red-200/80 bg-red-50/60 hover:bg-red-50'
                                : isUpcoming
                                  ? 'border-amber-200/80 bg-amber-50/60 hover:bg-amber-50'
                                  : 'border-emerald-200/70 bg-emerald-50/45 hover:bg-emerald-50',
                            )}
                          >
                            <div className="text-xs font-semibold text-slate-900 leading-snug">
                              {item.ten_gcn}
                            </div>
                            <div className="text-[11px] text-slate-500">{item.co_so?.ten_co_so}</div>
                            {(item.ghi_chu_danh_gia || item.ngay_danh_gia_tiep_theo) && (
                              <div
                                className={cn(
                                  'text-[11px] font-medium pt-0.5 tabular-nums',
                                  isOverdue
                                    ? 'text-red-700'
                                    : isUpcoming
                                      ? 'text-amber-700'
                                      : 'text-emerald-700',
                                )}
                              >
                                Hạn: {item.ghi_chu_danh_gia || fmtDate(item.ngay_danh_gia_tiep_theo)}
                                {isOverdue && ' (Quá hạn)'}
                              </div>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <GcnFormModal
        open={formOpen}
        editing={editing}
        coSoList={coSoList}
        loaiList={loaiList}
        coQuanList={coQuanList}
        onClose={() => setFormOpen(false)}
        onSaved={refreshAll}
      />

      <SoftDeleteDialog
        open={!!deletingGcn}
        title="Xóa Giấy chứng nhận"
        targetName={deletingGcn ? `${deletingGcn.ten_gcn}${deletingGcn.so_gcn ? ` (Số: ${deletingGcn.so_gcn})` : ''}` : undefined}
        loading={deletingBusy}
        onClose={() => setDeletingGcn(null)}
        onConfirm={async (reason) => {
          if (!deletingGcn) return;
          try {
            setDeletingBusy(true);
            await gcnService.remove(deletingGcn.id, reason);
            toast.success('Đã xóa Giấy chứng nhận');
            setDeletingGcn(null);
            refreshAll();
          } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Không thể xóa Giấy chứng nhận');
          } finally {
            setDeletingBusy(false);
          }
        }}
      />
    </div>
  );
}

export default function GiayChungNhanPage() {
  return (
    <Suspense
      fallback={<div className="p-6 text-sm text-slate-500">Đang tải Giấy chứng nhận...</div>}
    >
      <GiayChungNhanContent />
    </Suspense>
  );
}
