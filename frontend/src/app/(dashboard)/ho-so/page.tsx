'use client';

import { useState, useEffect, useMemo, useRef, useCallback, Suspense, type CSSProperties } from 'react';
import { useSearchParams } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilePlus2,
  FileText,
  Inbox,
  MoreVertical,
  Pencil,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { useHoSoList, useHoSoDetail, useDeleteHoSo } from '@/hooks/queries/useHoSo';
import type { HoSoChung, LoaiHoSo } from '@/types/ho-so.type';
import { useLoaiHoSoList } from '@/hooks/queries/useDanhMuc';
import {
  extractThongTinRieng,
  findFieldConfig,
  getFieldLabel,
  getLoaiHoSoColorClass,
  isFileFieldKey,
} from '@/utils/loai-ho-so';
import { useUiStore } from '@/store/uiStore';
import { usePermissions } from '@/hooks/usePermissions';
import { openDocumentUrl } from '@/utils/file-viewer';
import { cn } from '@/lib/utils';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, SelectField } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Skeleton,
} from '@/components/ui/table';
import SoftDeleteDialog from '@/components/common/SoftDeleteDialog';

import CapSoModal from '@/components/ho-so/CapSoModal';
import GiaHanModal from '@/components/ho-so/GiaHanModal';
import ThayTheModal from '@/components/ho-so/ThayTheModal';
import ThayDoiModal from '@/components/ho-so/ThayDoiModal';
import QuyDinhTamThoiModal from '@/components/ho-so/QuyDinhTamThoiModal';
import HoSoFormModal from '@/components/ho-so/HoSoFormModal';
import HoSoTaiLieuTab from '@/components/ho-so/HoSoTaiLieuTab';
import HoSoTimelineTab from '@/components/ho-so/HoSoTimelineTab';
import HoSoNhatKyTab from '@/components/ho-so/HoSoNhatKyTab';

function getStatusBadgeVariant(
  tenTinhTrang?: string,
): 'success' | 'warning' | 'destructive' | 'info' | 'purple' | 'secondary' {
  if (!tenTinhTrang) return 'secondary';
  if (tenTinhTrang.includes('Còn hiệu lực')) return 'success';
  if (tenTinhTrang.includes('Sắp hết hạn')) return 'warning';
  if (tenTinhTrang.includes('Đang xử lý')) return 'info';
  if (tenTinhTrang.includes('Thay thế') || tenTinhTrang.includes('thay thế')) return 'purple';
  if (tenTinhTrang.includes('hết hạn') || tenTinhTrang.includes('thu hồi')) return 'destructive';
  return 'secondary';
}

function getStatusPriority(tenTinhTrang?: string): number {
  if (!tenTinhTrang) return 5;
  if (tenTinhTrang.includes('Sắp hết hạn')) return 0;
  if (tenTinhTrang.includes('Còn hiệu lực')) return 1;
  if (tenTinhTrang.includes('Đang xử lý')) return 2;
  if (tenTinhTrang.includes('Đã hết hạn')) return 3;
  if (tenTinhTrang.includes('thu hồi') || tenTinhTrang.includes('Thu hồi')) return 6;
  return 4;
}

function HoSoMasterDetailContent() {
  const searchParams = useSearchParams();
  const idFromUrl = searchParams.get('id');
  const [selectedId, setSelectedId] = useState<number | null>(idFromUrl ? Number(idFromUrl) : null);

  // Modal states
  const [capSoOpen, setCapSoOpen] = useState(false);
  const [giaHanOpen, setGiaHanOpen] = useState(false);
  const [thayTheOpen, setThayTheOpen] = useState(false);
  const [thayDoiOpen, setThayDoiOpen] = useState(false);
  const [quyDinhOpen, setQuyDinhOpen] = useState(false);

  // Form CRUD states
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [formOpen, setFormOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<HoSoChung | null>(null);

  // Filters & Pagination
  const [selectedLoaiFilter, setSelectedLoaiFilter] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [localSearch, setLocalSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const pageSize = 25;

  // Resizable master pane
  const [masterWidth, setMasterWidth] = useState(33);
  const isDragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectHoSo = (id: number | null) => {
    setSelectedId(id);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', id ? `/ho-so?id=${id}` : '/ho-so');
    }
  };

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handleMouseMove = (ev: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      setMasterWidth(Math.min(Math.max(pct, 24), 52));
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, []);

  const { globalSearch } = useUiStore();
  const effectiveSearch = (localSearch || globalSearch).trim();
  const [debouncedSearch, setDebouncedSearch] = useState(effectiveSearch);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(effectiveSearch);
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [effectiveSearch]);

  const { data: result, isLoading } = useHoSoList({ limit: 1000, search: debouncedSearch });
  const allHoSo: HoSoChung[] = result?.data?.data || [];

  const {
    canCreate,
    canUpdate,
    canDelete,
    canCapSo,
    canGiaHan,
    canThayThe,
    canThayDoi,
  } = usePermissions();

  const statusOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const hs of allHoSo) {
      const code = hs.tinh_trang?.ma_tinh_trang;
      const name = hs.tinh_trang?.ten_tinh_trang;
      if (code && name && !map.has(code)) map.set(code, name);
    }
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [allHoSo]);

  const dsHoSo = useMemo(() => {
    const filtered = allHoSo.filter((hs) => {
      const matchLoai =
        selectedLoaiFilter.length === 0 ||
        selectedLoaiFilter.includes(hs.loai_ho_so?.ma_loai || '');
      const matchStatus = !statusFilter || hs.tinh_trang?.ma_tinh_trang === statusFilter;
      return matchLoai && matchStatus;
    });
    return [...filtered].sort(
      (a, b) =>
        getStatusPriority(a.tinh_trang?.ten_tinh_trang) -
        getStatusPriority(b.tinh_trang?.ten_tinh_trang),
    );
  }, [allHoSo, selectedLoaiFilter, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [selectedLoaiFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(dsHoSo.length / pageSize));
  const pagedHoSo = useMemo(
    () => dsHoSo.slice((page - 1) * pageSize, page * pageSize),
    [dsHoSo, page],
  );

  const { data: loaiHoSoResult } = useLoaiHoSoList(false);
  const loaiHoSoFilterList: LoaiHoSo[] = loaiHoSoResult?.data || [];

  const { mutate: deleteHoSo, isPending: isDeleting } = useDeleteHoSo();

  const selectedItem = dsHoSo.find((item) => item.id === selectedId) || allHoSo.find((item) => item.id === selectedId);
  const { data: detailData, isLoading: isLoadingDetail } = useHoSoDetail(selectedId as number);

  const currentData = detailData?.data || selectedItem;
  const thong_tin_rieng = extractThongTinRieng(currentData);

  const hasActiveFilter = selectedLoaiFilter.length > 0 || !!statusFilter || !!localSearch.trim();
  const clearFilters = () => {
    setSelectedLoaiFilter([]);
    setStatusFilter('');
    setLocalSearch('');
  };

  const confirmDelete = (reason: string) => {
    if (!deletingItem) return;
    const id = deletingItem.id;
    deleteHoSo(
      { id, reason },
      {
        onSuccess: () => {
          toast.success('Đã xóa hồ sơ');
          if (selectedId === id) selectHoSo(null);
          setDeletingItem(null);
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message || 'Không thể xóa hồ sơ');
        },
      },
    );
  };

  const handleEdit = (item: HoSoChung) => {
    setSelectedId(item.id);
    setFormMode('edit');
    setFormOpen(true);
  };

  const renderItemMenu = (item: HoSoChung) => {
    if (!canUpdate && !canDelete) return null;

    return (
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label="Thao tác"
            title="Thao tác"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer border-0 bg-transparent"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={4}
            className="z-50 min-w-[150px] rounded-lg border border-slate-200 bg-white p-1 shadow-md"
          >
            {canUpdate && (
              <DropdownMenu.Item
                onSelect={() => handleEdit(item)}
                className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer outline-none"
              >
                <Pencil className="h-3.5 w-3.5 text-emerald-600" />
                Sửa hồ sơ
              </DropdownMenu.Item>
            )}
            {canDelete && (
              <DropdownMenu.Item
                onSelect={() => setDeletingItem(item)}
                className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer outline-none"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa hồ sơ
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  };

  const renderThongTinDacThu = () => {
    if (!currentData || !thong_tin_rieng) return null;

    if (isLoadingDetail) {
      return (
        <div className="space-y-3 py-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      );
    }

    const items = Object.entries(thong_tin_rieng)
      .filter(
        ([k, v]) =>
          k !== 'id' &&
          k !== 'ho_so_chung_id' &&
          !isFileFieldKey(k, currentData?.loai_ho_so) &&
          v !== null &&
          v !== undefined &&
          v !== '',
      )
      .map(([k, v], idx) => {
        const fieldCfg = findFieldConfig(k, currentData?.loai_ho_so);
        let displayNode: React.ReactNode = String(v);
        if (fieldCfg?.type === 'date' && dayjs(String(v)).isValid()) {
          displayNode = dayjs(String(v)).format('DD/MM/YYYY');
        }
        return {
          key: idx.toString(),
          label: getFieldLabel(k, currentData?.loai_ho_so),
          value: displayNode,
          wide: String(v).length > 80,
        };
      });

    if (items.length === 0) return null;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 text-sm">
        {items.map((item) => (
          <div
            key={item.key}
            className={cn(
              'min-w-0 border-b border-slate-100 pb-2.5',
              item.wide && 'sm:col-span-2',
            )}
          >
            <div className="text-[11px] font-medium text-slate-500">{item.label}</div>
            <div className="font-medium text-slate-800 break-words mt-0.5 leading-snug">
              {item.value}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const isDangXuLy = selectedItem?.tinh_trang?.ten_tinh_trang?.includes('Đang xử lý');
  const isConHieuLuc =
    selectedItem?.tinh_trang?.ten_tinh_trang?.includes('Còn hiệu lực') ||
    selectedItem?.tinh_trang?.ten_tinh_trang?.includes('Sắp hết hạn');

  const dacThuNode = renderThongTinDacThu();

  // =========================================================================
  // CHẾ ĐỘ 1: DANH SÁCH TOÀN MÀN HÌNH (DATA TABLE CÓ PHÂN TRANG)
  // =========================================================================
  if (!selectedId) {
    return (
      <div className="p-4 sm:p-6 h-full overflow-y-auto space-y-4 bg-slate-50/60">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 m-0 flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
              <FileText className="h-4 w-4" />
            </span>
            Hồ Sơ Công Bố
            <Badge variant="secondary" className="tabular-nums">
              {dsHoSo.length}
            </Badge>
          </h1>

          {canCreate && (
            <Button
              size="sm"
              onClick={() => {
                setFormMode('create');
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Thêm mới
            </Button>
          )}
        </div>

        {/* Segmented Pills Loại hồ sơ */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedLoaiFilter([])}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer border',
              selectedLoaiFilter.length === 0
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900',
            )}
          >
            Tất cả
            <span
              className={cn(
                'rounded-full px-1.5 py-0.2 text-[10px] tabular-nums',
                selectedLoaiFilter.length === 0
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-500',
              )}
            >
              {allHoSo.length}
            </span>
          </button>

          {loaiHoSoFilterList.map((loai) => {
            const isActive = selectedLoaiFilter.includes(loai.ma_loai);
            return (
              <button
                key={loai.id}
                type="button"
                onClick={() =>
                  setSelectedLoaiFilter((prev) =>
                    prev.includes(loai.ma_loai)
                      ? prev.filter((c) => c !== loai.ma_loai)
                      : [...prev, loai.ma_loai],
                  )
                }
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer border',
                  isActive
                    ? getLoaiHoSoColorClass(loai.ma_loai, loai.mau_sac) + ' ring-1 ring-current shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900',
                )}
              >
                {loai.ten_loai}
              </button>
            );
          })}
        </div>

        {/* Filter Toolbar */}
        <Card className="p-3 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              aria-label="Tìm kiếm hồ sơ"
              placeholder="Tìm mã hồ sơ, số công bố, tên sản phẩm, hoạt chất..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <SelectField
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-52"
          >
            <option value="">Tất cả trạng thái</option>
            {statusOptions.map((st) => (
              <option key={st.code} value={st.code}>
                {st.name}
              </option>
            ))}
          </SelectField>
          {hasActiveFilter && (
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              <X className="h-3.5 w-3.5" />
              Xóa lọc
            </Button>
          )}
        </Card>

        {/* Data Table */}
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">#</TableHead>
                <TableHead className="min-w-[280px]">Sản phẩm &amp; Loại hồ sơ</TableHead>
                <TableHead className="min-w-[165px]">Mã HS / Số công bố</TableHead>
                <TableHead className="min-w-[155px]">Hiệu lực</TableHead>
                <TableHead className="min-w-[130px]">Trạng thái</TableHead>
                <TableHead className="w-28 text-right pr-5">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}>
                      <Skeleton className="h-10 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : pagedHoSo.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-16 text-center">
                    <Inbox className="h-9 w-9 text-slate-300 mx-auto mb-2" />
                    <div className="text-sm font-medium text-slate-600">Không tìm thấy hồ sơ nào</div>
                  </TableCell>
                </TableRow>
              ) : (
                pagedHoSo.map((item, idx) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer"
                    onClick={() => selectHoSo(item.id)}
                  >
                    <TableCell className="text-center text-xs text-slate-400 tabular-nums">
                      {(page - 1) * pageSize + idx + 1}
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-sm text-slate-900 hover:text-emerald-700 line-clamp-2 leading-snug">
                        {item.ten_san_pham}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getLoaiHoSoColorClass(
                            item.loai_ho_so?.ma_loai,
                            item.loai_ho_so?.mau_sac,
                          )}`}
                        >
                          {item.loai_ho_so?.ten_loai || 'Khác'}
                        </span>
                        {item.cong_ty_so_huu?.ten_viet_tat && (
                          <span className="text-[11px] text-slate-400">
                            {item.cong_ty_so_huu.ten_viet_tat}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-mono font-medium text-slate-800 whitespace-nowrap">
                        {item.so_chinh || item.ma_ho_so}
                      </div>
                      {item.so_chinh && item.ma_ho_so !== item.so_chinh && (
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {item.ma_ho_so}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="text-xs text-slate-700 tabular-nums">
                        {item.ngay_cong_bo || item.ngay_het_han
                          ? `${item.ngay_cong_bo ? dayjs(item.ngay_cong_bo).format('DD/MM/YYYY') : '—'} – ${
                              item.ngay_het_han ? dayjs(item.ngay_het_han).format('DD/MM/YYYY') : '∞'
                            }`
                          : '—'}
                      </div>
                      {item.ap_dung_quy_dinh_tam_thoi && (
                        <div className="text-[10px] text-violet-600 font-medium mt-0.5">
                          {item.ngay_het_han_quy_dinh
                            ? `QĐ: đến ${dayjs(item.ngay_het_han_quy_dinh).format('DD/MM/YYYY')}`
                            : 'Áp dụng QĐ tạm thời'}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant={getStatusBadgeVariant(item.tinh_trang?.ten_tinh_trang)}>
                        {item.tinh_trang?.ten_tinh_trang || 'Chưa rõ'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-5" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Xem chi tiết"
                          title="Xem chi tiết"
                          onClick={() => selectHoSo(item.id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {canUpdate && (
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="Chỉnh sửa"
                            title="Chỉnh sửa"
                            onClick={() => handleEdit(item)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="Xóa hồ sơ"
                            title="Xóa hồ sơ"
                            className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                            onClick={() => setDeletingItem(item)}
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

          {dsHoSo.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500">
              <span className="tabular-nums">
                Hiển thị {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, dsHoSo.length)} /{' '}
                {dsHoSo.length} hồ sơ (Trang {page} / {totalPages})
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

        <HoSoFormModal
          mode={formMode}
          open={formOpen}
          onCancel={() => setFormOpen(false)}
          initialData={formMode === 'edit' ? currentData || selectedItem : undefined}
        />

        <SoftDeleteDialog
          open={!!deletingItem}
          title="Xóa Hồ sơ công bố"
          targetName={
            deletingItem ? `${deletingItem.ten_san_pham} (${deletingItem.ma_ho_so})` : undefined
          }
          loading={isDeleting}
          onClose={() => setDeletingItem(null)}
          onConfirm={confirmDelete}
        />
      </div>
    );
  }

  // =========================================================================
  // CHẾ ĐỘ 2: MASTER-DETAIL (KHI ĐANG XEM 1 HỒ SƠ CỤ THỂ)
  // =========================================================================
  return (
    <div ref={containerRef} className="flex h-full bg-white overflow-hidden relative">
      {/* Master Pane (Left) */}
      <div
        className="hidden lg:flex flex-col border-r border-slate-200/80 min-w-0 bg-white"
        style={
          {
            width: `${masterWidth}%`,
            transition: isDragging.current ? 'none' : 'width 0.2s',
          } as CSSProperties
        }
      >
        <div className="px-4 py-3 border-b border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-sm text-slate-900 truncate">Hồ sơ Công bố</span>
            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
              {dsHoSo.length}
            </span>
          </div>
          {canCreate && (
            <Button
              size="xs"
              onClick={() => {
                setFormMode('create');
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
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              aria-label="Tìm nhanh hồ sơ"
              placeholder="Tìm mã HS, tên sản phẩm..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {pagedHoSo.map((item) => (
            <div
              key={item.id}
              className={cn(
                'px-4 py-3 cursor-pointer hover:bg-slate-50/90 transition-colors border-l-[3px]',
                selectedId === item.id
                  ? 'bg-emerald-50/60 border-l-emerald-600'
                  : 'border-l-transparent',
              )}
              onClick={() => selectHoSo(item.id)}
            >
              <div className="flex justify-between items-start gap-2">
                <div
                  className={cn(
                    'font-semibold text-xs sm:text-sm flex-1 line-clamp-2 leading-snug',
                    selectedId === item.id ? 'text-emerald-700' : 'text-slate-900',
                  )}
                >
                  {item.ten_san_pham}
                </div>
                <div onClick={(e) => e.stopPropagation()}>{renderItemMenu(item)}</div>
              </div>
              <div className="flex items-center justify-between gap-2 mt-2">
                <span className="text-slate-500 text-[11px] font-mono truncate">
                  {item.ma_ho_so}
                </span>
                <Badge
                  variant={getStatusBadgeVariant(item.tinh_trang?.ten_tinh_trang)}
                  className="text-[10px] py-0 shrink-0"
                >
                  {item.tinh_trang?.ten_tinh_trang || 'Chưa rõ'}
                </Badge>
              </div>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2 text-[11px] text-slate-500 shrink-0 bg-slate-50/60">
            <span className="tabular-nums">
              Trang {page}/{totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button
                size="xs"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3 w-3" />
              </Button>
              <Button
                size="xs"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Drag Handle */}
      <div
        onMouseDown={handleMouseDown}
        className="hidden lg:block w-1.5 hover:w-2 bg-transparent hover:bg-emerald-500/20 cursor-col-resize transition-all shrink-0 relative group"
      >
        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-slate-200 group-hover:bg-emerald-500 transition-colors" />
      </div>

      {/* Detail Pane (Right) */}
      {selectedItem ? (
        <div className="flex-1 flex flex-col h-full bg-slate-50/70 overflow-y-auto overflow-x-hidden min-w-0">
          {/* Sticky Header nền trắng đục sạch sẽ */}
          <div className="px-4 sm:px-6 py-3 border-b border-slate-200/80 flex justify-between items-center gap-2 bg-white shadow-2xs sticky top-0 z-10">
            <div className="flex items-center gap-2 min-w-0">
              <Button
                variant="ghost"
                size="sm"
                className="shrink-0 -ml-2"
                onClick={() => selectHoSo(null)}
              >
                <ArrowLeft className="h-4 w-4" />
                Danh sách
              </Button>
              <span className="h-4 w-px bg-slate-200 shrink-0" />
              <nav className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                <span className="hidden sm:inline">Hồ sơ Công bố</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0 hidden sm:inline" />
                <span className="font-mono font-medium text-slate-800 truncate">
                  {selectedItem.ma_ho_so}
                </span>
              </nav>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Đóng chi tiết"
              title="Đóng chi tiết"
              className="hidden lg:inline-flex shrink-0 h-8 w-8 text-slate-500"
              onClick={() => selectHoSo(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            {/* Hero Header + Horizontal Action Toolbar */}
            <Card className="p-5">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getLoaiHoSoColorClass(
                          selectedItem.loai_ho_so?.ma_loai,
                          selectedItem.loai_ho_so?.mau_sac,
                        )}`}
                      >
                        {selectedItem.loai_ho_so?.ten_loai || 'Hồ sơ'}
                      </span>
                      <Badge variant={getStatusBadgeVariant(selectedItem.tinh_trang?.ten_tinh_trang)}>
                        {selectedItem.tinh_trang?.ten_tinh_trang || 'Chưa rõ'}
                      </Badge>
                    </div>
                    <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 m-0 break-words">
                      {selectedItem.ten_san_pham}
                    </h1>
                    <div className="text-xs font-mono text-slate-500 mt-1">
                      Mã HS: <span className="text-emerald-700 font-semibold">{selectedItem.ma_ho_so}</span>
                      {selectedItem.so_chinh && selectedItem.so_chinh !== selectedItem.ma_ho_so && (
                        <>
                          {' • '}Số CB: <span className="text-slate-800 font-semibold">{selectedItem.so_chinh}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Toolbar ngang gọn gàng, hài hòa tông DKPharma */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  {canCapSo && isDangXuLy && (
                    <Button size="sm" onClick={() => setCapSoOpen(true)}>
                      <PlusCircle className="h-3.5 w-3.5" />
                      Cấp số
                    </Button>
                  )}

                  {canGiaHan && isConHieuLuc && (
                    <Button size="sm" onClick={() => setGiaHanOpen(true)}>
                      <RefreshCw className="h-3.5 w-3.5" />
                      Gia hạn
                    </Button>
                  )}

                  {canUpdate && (
                    <Button size="sm" variant="outline" onClick={() => handleEdit(selectedItem)}>
                      <Pencil className="h-3.5 w-3.5" />
                      Chỉnh sửa
                    </Button>
                  )}

                  {canThayThe && (
                    <Button size="sm" variant="outline" onClick={() => setThayTheOpen(true)}>
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      Thay thế
                    </Button>
                  )}

                  {canThayDoi && (
                    <Button size="sm" variant="outline" onClick={() => setThayDoiOpen(true)}>
                      <FilePlus2 className="h-3.5 w-3.5" />
                      Thêm thay đổi
                    </Button>
                  )}

                  {canUpdate && (
                    <Button size="sm" variant="outline" onClick={() => setQuyDinhOpen(true)}>
                      <ShieldCheck className="h-3.5 w-3.5 text-violet-600" />
                      QĐ tạm thời
                    </Button>
                  )}

                  {canDelete && (
                    <Button
                      size="sm"
                      variant="destructive-outline"
                      className="sm:ml-auto"
                      onClick={() => setDeletingItem(selectedItem)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa hồ sơ
                    </Button>
                  )}
                </div>
              </div>
            </Card>

            {/* Card 2: Thông tin tổng quan (2-column grid gọn gàng) */}
            <Card>
              <CardHeader className="py-3.5 border-b border-slate-100">
                <CardTitle className="text-sm">Thông tin tổng quan</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 text-sm">
                  <div className="border-b border-slate-100 pb-2.5">
                    <div className="text-[11px] font-medium text-slate-500">Mã hồ sơ</div>
                    <div className="font-mono font-medium text-slate-900 mt-0.5 break-words">
                      {currentData?.ma_ho_so}
                    </div>
                  </div>
                  <div className="border-b border-slate-100 pb-2.5">
                    <div className="text-[11px] font-medium text-slate-500">Số công bố</div>
                    <div className="font-mono font-medium text-slate-900 mt-0.5 break-words">
                      {currentData?.so_chinh || 'Chưa cấp'}
                    </div>
                  </div>
                  <div className="border-b border-slate-100 pb-2.5">
                    <div className="text-[11px] font-medium text-slate-500">Loại sản phẩm</div>
                    <div className="font-medium text-slate-800 mt-0.5">
                      {currentData?.loai_ho_so?.ten_loai || '—'}
                    </div>
                  </div>
                  <div className="border-b border-slate-100 pb-2.5">
                    <div className="text-[11px] font-medium text-slate-500">Trạng thái</div>
                    <div className="mt-1">
                      <Badge variant={getStatusBadgeVariant(currentData?.tinh_trang?.ten_tinh_trang)}>
                        {currentData?.tinh_trang?.ten_tinh_trang || 'Chưa rõ'}
                      </Badge>
                    </div>
                  </div>
                  <div className="border-b border-slate-100 pb-2.5">
                    <div className="text-[11px] font-medium text-slate-500">Ngày công bố / cấp</div>
                    <div className="font-medium text-slate-800 tabular-nums mt-0.5">
                      {currentData?.ngay_cong_bo
                        ? dayjs(currentData.ngay_cong_bo).format('DD/MM/YYYY')
                        : '—'}
                    </div>
                  </div>
                  <div className="border-b border-slate-100 pb-2.5">
                    <div className="text-[11px] font-medium text-slate-500">Ngày hết hạn</div>
                    <div className="font-medium text-slate-800 tabular-nums mt-0.5">
                      <div>
                        {currentData?.ngay_het_han
                          ? dayjs(currentData.ngay_het_han).format('DD/MM/YYYY')
                          : '—'}
                      </div>
                      {currentData?.ap_dung_quy_dinh_tam_thoi && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className="inline-block rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700"
                            title={
                              currentData.ngay_het_han_quy_dinh
                                ? `Hạn hiệu lực QĐ: ${dayjs(currentData.ngay_het_han_quy_dinh).format('DD/MM/YYYY')}`
                                : undefined
                            }
                          >
                            {currentData.can_cu_quy_dinh || 'Áp dụng quy định tạm thời'}
                          </span>
                          {currentData.tai_lieu_quy_dinh_url && (
                            <button
                              type="button"
                              onClick={() => openDocumentUrl(currentData.tai_lieu_quy_dinh_url)}
                              className="text-xs text-emerald-700 hover:underline cursor-pointer bg-transparent border-0 p-0 shrink-0"
                            >
                              Xem văn bản
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  {currentData?.cong_ty_so_huu?.ten_cong_ty && (
                    <div className="sm:col-span-2 border-b border-slate-100 pb-2.5">
                      <div className="text-[11px] font-medium text-slate-500">Công ty sở hữu</div>
                      <div className="font-medium text-slate-800 mt-0.5">
                        {currentData.cong_ty_so_huu.ten_cong_ty}
                      </div>
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <div className="text-[11px] font-medium text-slate-500">Ghi chú</div>
                    <div className="text-slate-800 mt-0.5 break-words">
                      {currentData?.ghi_chu || '—'}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {dacThuNode && (
              <Card>
                <CardHeader className="py-3.5 border-b border-slate-100">
                  <CardTitle className="text-sm">Thông tin đặc thù hồ sơ</CardTitle>
                </CardHeader>
                <CardContent className="pt-4">{dacThuNode}</CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="py-3.5 border-b border-slate-100">
                <CardTitle className="text-sm">Tài liệu đính kèm</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <HoSoTaiLieuTab hoSo={currentData} thongTinRieng={thong_tin_rieng} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="py-3.5 border-b border-slate-100">
                <CardTitle className="text-sm">Timeline vòng đời</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                {currentData?.lich_su_thay_doi ? (
                  <HoSoTimelineTab lichSuData={currentData.lich_su_thay_doi} />
                ) : (
                  <div className="py-8 text-center text-xs text-slate-400">Chưa có dữ liệu</div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="py-3.5 border-b border-slate-100">
                <CardTitle className="text-sm">Nhật ký thao tác</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                {currentData?.nhat_ky ? (
                  <HoSoNhatKyTab nhatKyData={currentData.nhat_ky} />
                ) : (
                  <div className="py-8 text-center text-xs text-slate-400">Chưa có dữ liệu</div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {/* Action Modals */}
      {selectedItem && (
        <>
          <CapSoModal open={capSoOpen} onCancel={() => setCapSoOpen(false)} hoSo={selectedItem} />
          <GiaHanModal open={giaHanOpen} onCancel={() => setGiaHanOpen(false)} hoSo={selectedItem} />
          <QuyDinhTamThoiModal
            open={quyDinhOpen}
            onCancel={() => setQuyDinhOpen(false)}
            hoSo={selectedItem}
          />
          <ThayTheModal open={thayTheOpen} onCancel={() => setThayTheOpen(false)} hoSo={selectedItem} />
          <ThayDoiModal open={thayDoiOpen} onCancel={() => setThayDoiOpen(false)} hoSo={selectedItem} />
        </>
      )}

      {/* CRUD Modal */}
      <HoSoFormModal
        mode={formMode}
        open={formOpen}
        onCancel={() => setFormOpen(false)}
        initialData={formMode === 'edit' ? currentData || selectedItem : undefined}
      />

      {/* Soft Delete Dialog */}
      <SoftDeleteDialog
        open={!!deletingItem}
        title="Xóa Hồ sơ công bố"
        targetName={
          deletingItem ? `${deletingItem.ten_san_pham} (${deletingItem.ma_ho_so})` : undefined
        }
        loading={isDeleting}
        onClose={() => setDeletingItem(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function HoSoMasterDetail() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">Đang tải cấu trúc dữ liệu...</div>
      }
    >
      <HoSoMasterDetailContent />
    </Suspense>
  );
}
