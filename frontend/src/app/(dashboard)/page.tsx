'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FolderOpen,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowLeftRight,
  Ban,
  ShieldCheck,
  LayoutDashboard,
  Clock,
  FileText,
} from 'lucide-react';
import dayjs from 'dayjs';
import { useDashboard } from '@/hooks/queries/useHoSo';
import type { DashboardStats } from '@/utils/dashboard-stats';
import ExpiryAlertTable from '@/components/dashboard/ExpiryAlertTable';
import GcnAlertTable from '@/components/dashboard/GcnAlertTable';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/table';
import { usePermissions } from '@/hooks/usePermissions';
import { GiayChungNhan, gcnService } from '@/services/gcnService';
import { cn } from '@/lib/utils';

const HOSO_CATEGORY_META: Record<
  string,
  { title: string; badgeVariant: 'warning' | 'destructive' | 'info' | 'success' | 'purple' | 'secondary' }
> = {
  SAP_HET_HAN: { title: 'Cảnh báo Hồ sơ Sắp hết hạn ưu tiên xử lý', badgeVariant: 'warning' },
  DA_HET_HAN: { title: 'Cảnh báo Hồ sơ Đã hết hạn', badgeVariant: 'destructive' },
  DANG_XU_LY: { title: 'Danh sách Hồ sơ Đang xử lý', badgeVariant: 'info' },
  CON_HIEU_LUC: { title: 'Danh sách Hồ sơ Còn hiệu lực', badgeVariant: 'success' },
  DA_THAY_THE: { title: 'Danh sách Hồ sơ Đã bị thay thế', badgeVariant: 'purple' },
  BI_THU_HOI: { title: 'Danh sách Hồ sơ Bị thu hồi', badgeVariant: 'secondary' },
};

const GCN_CATEGORY_META: Record<
  string,
  { title: string; badgeVariant: 'warning' | 'destructive' | 'info' | 'success' | 'secondary' }
> = {
  ALL: { title: 'Tất cả Giấy chứng nhận', badgeVariant: 'secondary' },
  CON_HIEU_LUC: { title: 'Giấy chứng nhận Còn hiệu lực', badgeVariant: 'success' },
  SAP_HET_HAN: { title: 'Cảnh báo Giấy chứng nhận Sắp hết hạn', badgeVariant: 'warning' },
  HET_HAN_THU_HOI: { title: 'Cảnh báo Giấy chứng nhận Hết hạn / Đã thu hồi', badgeVariant: 'destructive' },
  SAP_DANH_GIA_BC: { title: 'Giấy chứng nhận Sắp đánh giá / Nộp báo cáo (45 ngày)', badgeVariant: 'info' },
};

export default function DashboardPage() {
  const router = useRouter();
  const { canView, canGcnView } = usePermissions();

  // Chế độ tổng quan: 'ho-so' | 'gcn'
  const [moduleMode, setModuleMode] = useState<'ho-so' | 'gcn'>('ho-so');

  useEffect(() => {
    if (!canView && canGcnView) {
      setModuleMode('gcn');
    } else if (canView && !canGcnView) {
      setModuleMode('ho-so');
    }
  }, [canView, canGcnView]);

  // State cho Hồ sơ Công bố
  const [activeCategory, setActiveCategory] = useState<string>('SAP_HET_HAN');
  const [page, setPage] = useState(1);
  const { data: result, isLoading } = useDashboard(activeCategory, page, canView);
  const dashboard = result?.data;

  // State cho Giấy chứng nhận
  const [gcnCategory, setGcnCategory] = useState<string>('SAP_HET_HAN');
  const [gcnAutoSelected, setGcnAutoSelected] = useState(false);
  const [gcnStats, setGcnStats] = useState<any>(null);
  const [gcnAll, setGcnAll] = useState<GiayChungNhan[]>([]);
  const [gcnLoading, setGcnLoading] = useState(false);

  const loadGcnDashboard = useCallback(async () => {
    if (!canGcnView) return;
    try {
      setGcnLoading(true);
      const [st, list] = await Promise.all([
        gcnService.getStats(),
        gcnService.getAll(),
      ]);
      setGcnStats(st);
      setGcnAll(list || []);
    } catch {
      // ignore
    } finally {
      setGcnLoading(false);
    }
  }, [canGcnView]);

  useEffect(() => {
    loadGcnDashboard();
  }, [loadGcnDashboard]);

  // Nếu Sắp hết hạn = 0 nhưng có Hết hạn / Thu hồi hoặc Sắp đánh giá, tự chuyển sang nhóm có dữ liệu ưu tiên
  useEffect(() => {
    if (gcnAutoSelected || !gcnStats) return;
    if ((gcnStats.sapHetHan ?? 0) === 0) {
      if ((gcnStats.hetHieuLuc ?? 0) + (gcnStats.daThuHoi ?? 0) > 0) {
        setGcnCategory('HET_HAN_THU_HOI');
      } else if ((gcnStats.sapDanhGia ?? 0) + (gcnStats.sapNopBaoCao ?? 0) > 0) {
        setGcnCategory('SAP_DANH_GIA_BC');
      } else {
        setGcnCategory('ALL');
      }
    }
    setGcnAutoSelected(true);
  }, [gcnStats, gcnAutoSelected]);

  const chooseCategory = (category: string) => {
    setActiveCategory(category);
    setPage(1);
  };

  const stats: DashboardStats = dashboard?.stats || {
    tongSo: 0,
    dangXuLy: 0,
    conHieuLuc: 0,
    sapHetHan: 0,
    daHetHan: 0,
    thayThe: 0,
    thuHoi: 0,
  };
  const currentList = dashboard?.data || [];
  const hoSoMeta = HOSO_CATEGORY_META[activeCategory] || {
    title: 'Danh sách Hồ sơ',
    badgeVariant: 'info' as const,
  };

  // Lọc danh sách GCN theo thẻ KPI đang chọn
  const filteredGcnList = useMemo(() => {
    const today = dayjs().startOf('day');
    const in45 = today.add(45, 'day');

    switch (gcnCategory) {
      case 'CON_HIEU_LUC':
        return gcnAll.filter((g) => g.trang_thai === 'CON_HIEU_LUC');
      case 'SAP_HET_HAN':
        return gcnAll.filter((g) => g.trang_thai === 'SAP_HET_HAN');
      case 'HET_HAN_THU_HOI':
        return gcnAll.filter((g) => g.trang_thai === 'HET_HIEU_LUC' || g.trang_thai === 'DA_THU_HOI');
      case 'SAP_DANH_GIA_BC':
        return gcnAll.filter((g) => {
          const dg = g.ngay_danh_gia_tiep_theo ? dayjs(g.ngay_danh_gia_tiep_theo).startOf('day') : null;
          const bc = g.han_nop_bao_cao ? dayjs(g.han_nop_bao_cao).startOf('day') : null;
          const inDg = dg && !dg.isBefore(today) && !dg.isAfter(in45);
          const inBc = bc && !bc.isBefore(today) && !bc.isAfter(in45);
          return Boolean(inDg || inBc);
        });
      default:
        return gcnAll;
    }
  }, [gcnAll, gcnCategory]);

  const gcnMeta = GCN_CATEGORY_META[gcnCategory] || GCN_CATEGORY_META.ALL;

  const hoSoAlerts = (stats.sapHetHan || 0) + (stats.daHetHan || 0);
  const gcnAlerts =
    (gcnStats?.sapHetHan || 0) +
    (gcnStats?.hetHieuLuc || 0) +
    (gcnStats?.daThuHoi || 0) +
    (gcnStats?.sapDanhGia || 0) +
    (gcnStats?.sapNopBaoCao || 0);

  const hoSoKpiCards = [
    {
      key: 'ALL',
      label: 'Tổng hồ sơ',
      value: stats.tongSo,
      icon: FolderOpen,
      iconClass: 'bg-sky-50 text-sky-600',
      valClass: 'text-slate-900',
      activeClass: 'border-sky-500 ring-2 ring-sky-500/20',
      active: false,
      onClick: () => router.push('/ho-so'),
    },
    {
      key: 'DANG_XU_LY',
      label: 'Đang xử lý',
      value: stats.dangXuLy,
      icon: RefreshCw,
      iconClass: 'bg-amber-50 text-amber-600',
      valClass: 'text-amber-600',
      activeClass: 'border-amber-500 ring-2 ring-amber-500/20',
      active: activeCategory === 'DANG_XU_LY',
      onClick: () => chooseCategory('DANG_XU_LY'),
    },
    {
      key: 'CON_HIEU_LUC',
      label: 'Còn hiệu lực',
      value: stats.conHieuLuc,
      icon: CheckCircle2,
      iconClass: 'bg-emerald-50 text-emerald-600',
      valClass: 'text-emerald-700',
      activeClass: 'border-emerald-500 ring-2 ring-emerald-500/20',
      active: activeCategory === 'CON_HIEU_LUC',
      onClick: () => chooseCategory('CON_HIEU_LUC'),
    },
    {
      key: 'SAP_HET_HAN',
      label: 'Sắp hết hạn',
      value: stats.sapHetHan,
      icon: AlertTriangle,
      iconClass: 'bg-orange-50 text-orange-600',
      valClass: 'text-orange-600',
      activeClass: 'border-orange-500 ring-2 ring-orange-500/20',
      active: activeCategory === 'SAP_HET_HAN',
      onClick: () => chooseCategory('SAP_HET_HAN'),
    },
    {
      key: 'DA_HET_HAN',
      label: 'Đã hết hạn',
      value: stats.daHetHan,
      icon: XCircle,
      iconClass: 'bg-red-50 text-red-600',
      valClass: 'text-red-600',
      activeClass: 'border-red-500 ring-2 ring-red-500/20',
      active: activeCategory === 'DA_HET_HAN',
      onClick: () => chooseCategory('DA_HET_HAN'),
    },
    {
      key: 'DA_THAY_THE',
      label: 'Thay thế',
      value: stats.thayThe,
      icon: ArrowLeftRight,
      iconClass: 'bg-violet-50 text-violet-600',
      valClass: 'text-violet-700',
      activeClass: 'border-violet-500 ring-2 ring-violet-500/20',
      active: activeCategory === 'DA_THAY_THE',
      onClick: () => chooseCategory('DA_THAY_THE'),
    },
    {
      key: 'BI_THU_HOI',
      label: 'Thu hồi',
      value: stats.thuHoi,
      icon: Ban,
      iconClass: 'bg-slate-100 text-slate-500',
      valClass: 'text-slate-600',
      activeClass: 'border-slate-500 ring-2 ring-slate-400/25',
      active: activeCategory === 'BI_THU_HOI',
      onClick: () => chooseCategory('BI_THU_HOI'),
    },
  ];

  const gcnKpiCards = [
    {
      key: 'ALL',
      label: 'Tổng số GCN',
      value: gcnStats?.total ?? gcnAll.length,
      icon: ShieldCheck,
      iconClass: 'bg-slate-100 text-slate-700',
      valClass: 'text-slate-900',
      activeClass: 'border-emerald-500 ring-2 ring-emerald-500/20',
    },
    {
      key: 'CON_HIEU_LUC',
      label: 'Còn hiệu lực',
      value: gcnStats?.conHieuLuc ?? 0,
      icon: CheckCircle2,
      iconClass: 'bg-emerald-50 text-emerald-600',
      valClass: 'text-emerald-700',
      activeClass: 'border-emerald-500 ring-2 ring-emerald-500/20',
    },
    {
      key: 'SAP_HET_HAN',
      label: 'Sắp hết hạn',
      value: gcnStats?.sapHetHan ?? 0,
      icon: AlertTriangle,
      iconClass: 'bg-amber-50 text-amber-600',
      valClass: 'text-amber-600',
      activeClass: 'border-amber-500 ring-2 ring-amber-500/20',
    },
    {
      key: 'HET_HAN_THU_HOI',
      label: 'Hết hạn / Thu hồi',
      value: (gcnStats?.hetHieuLuc ?? 0) + (gcnStats?.daThuHoi ?? 0),
      icon: XCircle,
      iconClass: 'bg-red-50 text-red-600',
      valClass: 'text-red-600',
      activeClass: 'border-red-500 ring-2 ring-red-500/20',
    },
    {
      key: 'SAP_DANH_GIA_BC',
      label: 'Sắp đánh giá / BC (45n)',
      value: (gcnStats?.sapDanhGia ?? 0) + (gcnStats?.sapNopBaoCao ?? 0),
      icon: Clock,
      iconClass: 'bg-indigo-50 text-indigo-600',
      valClass: 'text-indigo-700',
      activeClass: 'border-indigo-500 ring-2 ring-indigo-500/20',
    },
  ];

  return (
    <div className="p-4 sm:p-6 h-full flex flex-col gap-5 bg-slate-50/60 overflow-y-auto">
      {/* Header + Bộ chuyển đổi chế độ */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 m-0 flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
              <LayoutDashboard className="h-4 w-4" />
            </span>
            Tổng quan Hệ thống
          </h1>

          {canView && canGcnView && (
            <div className="inline-flex items-center rounded-lg bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => setModuleMode('ho-so')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer border-0',
                  moduleMode === 'ho-so'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'bg-transparent text-slate-600 hover:text-slate-900',
                )}
              >
                <FileText className="h-3.5 w-3.5" />
                Hồ sơ Công bố
                {hoSoAlerts > 0 && (
                  <span className="rounded-full bg-amber-100 text-amber-700 px-1.5 py-0.2 text-[10px] tabular-nums">
                    {hoSoAlerts}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setModuleMode('gcn')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer border-0',
                  moduleMode === 'gcn'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'bg-transparent text-slate-600 hover:text-slate-900',
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Giấy chứng nhận
                {gcnAlerts > 0 && (
                  <span className="rounded-full bg-red-100 text-red-700 px-1.5 py-0.2 text-[10px] tabular-nums">
                    {gcnAlerts}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* CHẾ ĐỘ 1: HỒ SƠ CÔNG BỐ */}
      {moduleMode === 'ho-so' ? (
        <>
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3 shrink-0">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton key={i} className="h-[82px] rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3 shrink-0">
              {hoSoKpiCards.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={item.onClick}
                    className={cn(
                      'flex items-center justify-between rounded-xl border bg-white p-3.5 text-left transition-all cursor-pointer shadow-2xs hover:shadow-sm',
                      item.active
                        ? item.activeClass
                        : 'border-slate-200/80 hover:border-slate-300',
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-slate-500 truncate">
                        {item.label}
                      </div>
                      <div className={cn('text-2xl font-bold tabular-nums mt-0.5', item.valClass)}>
                        {item.value}
                      </div>
                    </div>
                    <span
                      className={cn(
                        'inline-flex h-8 w-8 items-center justify-center rounded-lg shrink-0',
                        item.iconClass,
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <Card className="flex-1 min-h-[380px] flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5 shrink-0">
              <div className="flex items-center gap-2">
                {['SAP_HET_HAN', 'DA_HET_HAN'].includes(activeCategory) && (
                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                )}
                <h2 className="text-sm sm:text-base font-semibold text-slate-900 m-0">
                  {hoSoMeta.title}
                </h2>
              </div>
              <Badge variant={hoSoMeta.badgeVariant} className="tabular-nums">
                {dashboard?.total ?? currentList.length} hồ sơ
              </Badge>
            </div>

            <div className="flex-1 min-h-0 overflow-auto">
              {isLoading ? (
                <div className="p-5 space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : (
                <ExpiryAlertTable
                  data={currentList}
                  total={dashboard?.total || 0}
                  page={page}
                  onPageChange={setPage}
                />
              )}
            </div>
          </Card>
        </>
      ) : (
        /* CHẾ ĐỘ 2: GIẤY CHỨNG NHẬN & PHÁP LÝ CƠ SỞ */
        <>
          {gcnLoading && !gcnStats ? (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 shrink-0">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-[82px] rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 shrink-0">
              {gcnKpiCards.map((item) => {
                const Icon = item.icon;
                const active = gcnCategory === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setGcnCategory(item.key)}
                    className={cn(
                      'flex items-center justify-between rounded-xl border bg-white p-3.5 text-left transition-all cursor-pointer shadow-2xs hover:shadow-sm',
                      active
                        ? item.activeClass
                        : 'border-slate-200/80 hover:border-slate-300',
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-slate-500 truncate">
                        {item.label}
                      </div>
                      <div className={cn('text-2xl font-bold tabular-nums mt-0.5', item.valClass)}>
                        {item.value}
                      </div>
                    </div>
                    <span
                      className={cn(
                        'inline-flex h-8 w-8 items-center justify-center rounded-lg shrink-0',
                        item.iconClass,
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <Card className="flex-1 min-h-[380px] flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5 shrink-0">
              <div className="flex items-center gap-2">
                {['SAP_HET_HAN', 'HET_HAN_THU_HOI', 'SAP_DANH_GIA_BC'].includes(gcnCategory) && (
                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                )}
                <h2 className="text-sm sm:text-base font-semibold text-slate-900 m-0">
                  {gcnMeta.title}
                </h2>
              </div>
              <Badge variant={gcnMeta.badgeVariant} className="tabular-nums">
                {filteredGcnList.length} GCN
              </Badge>
            </div>

            <div className="flex-1 min-h-0 overflow-auto">
              {gcnLoading ? (
                <div className="p-5 space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : (
                <GcnAlertTable
                  data={filteredGcnList}
                  onViewDetail={(id) => router.push(`/giay-chung-nhan?id=${id}`)}
                />
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
