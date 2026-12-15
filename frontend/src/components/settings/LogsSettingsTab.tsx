'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  History,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ShieldCheck,
  Download,
  RotateCcw,
  Trash2,
  Search,
} from 'lucide-react';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import { axiosInstance } from '@/services/api';
import { gcnService } from '@/services/gcnService';
import { hoSoService } from '@/services/ho-so.service';
import { usePermissions } from '@/hooks/usePermissions';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const METHOD_VARIANT: Record<string, 'success' | 'warning' | 'destructive' | 'info' | 'secondary'> = {
  POST: 'success',
  PUT: 'warning',
  PATCH: 'warning',
  DELETE: 'destructive',
  GET: 'info',
};

const MODULE_LABELS: Record<string, string> = {
  GIAY_CHUNG_NHAN: 'Giấy chứng nhận',
  HO_SO: 'Hồ sơ Công bố',
  RBAC: 'Phân quyền RBAC',
  AUTH: 'Đăng nhập',
  UPLOAD: 'Tải lên tệp',
  SETTINGS: 'Cài đặt',
};

const ACTION_META: Record<
  string,
  { label: string; variant: 'success' | 'warning' | 'destructive' | 'info' | 'secondary' | 'purple' }
> = {
  CREATE: { label: 'Tạo mới', variant: 'success' },
  UPDATE: { label: 'Cập nhật', variant: 'warning' },
  SOFT_DELETE: { label: 'Xóa', variant: 'destructive' },
  RESTORE: { label: 'Khôi phục', variant: 'info' },
  ROLE_CHANGE: { label: 'Đổi nhóm quyền', variant: 'purple' },
  USER_ROLE_ASSIGN: { label: 'Gán vai trò', variant: 'purple' },
  USER_CUSTOM_PERMISSIONS: { label: 'Quyền riêng', variant: 'purple' },
  FILE_UPLOAD: { label: 'Tải lên tệp', variant: 'info' },
  LOGIN_SUCCESS: { label: 'Đăng nhập', variant: 'success' },
  LOGIN_FAILED: { label: 'Đăng nhập lỗi', variant: 'destructive' },
  LOGIN_DENIED: { label: 'Từ chối truy cập', variant: 'destructive' },
};

export default function LogsSettingsTab() {
  const { canViewSystemLogs } = usePermissions();
  const [subTab, setSubTab] = useState('gxp');

  // --- Tab 1: GxP Audit Trail ---
  const [auditRows, setAuditRows] = useState<any[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(1);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditModule, setAuditModule] = useState('');
  const [auditAction, setAuditAction] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [selectedAudit, setSelectedAudit] = useState<any>(null);
  const [exportingCsv, setExportingCsv] = useState(false);

  // --- Tab 2: Soft-Deleted Records ---
  const [deletedLoading, setDeletedLoading] = useState(false);
  const [deletedGcn, setDeletedGcn] = useState<any[]>([]);
  const [deletedHoSo, setDeletedHoSo] = useState<any[]>([]);
  const [restoringKey, setRestoringKey] = useState<string | null>(null);

  // --- Tab 3: System HTTP Logs ---
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [selectedLog, setSelectedLog] = useState<any>(null);

  const fetchGxpAudit = useCallback(
    async (p = 1) => {
      setAuditLoading(true);
      try {
        const res = await axiosInstance.get('/logs/gxp-audit', {
          params: {
            page: p,
            limit: pageSize,
            module: auditModule || undefined,
            action: auditAction || undefined,
            search: auditSearch.trim() || undefined,
          },
        });
        const payload = res?.data ?? res;
        setAuditRows(payload?.data || []);
        setAuditTotal(payload?.total || 0);
        setAuditPage(p);
      } catch {
        toast.error('Không thể tải Audit Trail GxP');
      } finally {
        setAuditLoading(false);
      }
    },
    [auditModule, auditAction, auditSearch],
  );

  const fetchDeleted = useCallback(async () => {
    setDeletedLoading(true);
    try {
      const res = await axiosInstance.get('/logs/deleted-records');
      const payload = res?.data ?? res;
      setDeletedGcn(payload?.giayChungNhan || []);
      setDeletedHoSo(payload?.hoSo || []);
    } catch {
      toast.error('Không thể tải danh sách bản ghi đã xóa');
    } finally {
      setDeletedLoading(false);
    }
  }, []);

  const fetchLogs = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/logs', { params: { page: p, limit: pageSize } });
      const payload = res?.data ?? res;
      setLogs(payload?.data || []);
      setTotal(payload?.total || 0);
      setPage(p);
    } catch {
      toast.error('Không thể tải dữ liệu nhật ký hệ thống');
    } finally {
      setLoading(false);
    }
  }, []);

  // Tải sẵn cả 3 nguồn khi mở tab để counter các sub-tab chính xác ngay lập tức
  useEffect(() => {
    if (!canViewSystemLogs) return;
    fetchDeleted();
    fetchLogs(1);
  }, [canViewSystemLogs, fetchDeleted, fetchLogs]);

  useEffect(() => {
    if (!canViewSystemLogs) return;
    fetchGxpAudit(1);
  }, [canViewSystemLogs, fetchGxpAudit]);

  const handleExportAuditCsv = async () => {
    setExportingCsv(true);
    try {
      const blob = (await axiosInstance.get('/logs/gxp-audit/export', {
        params: {
          module: auditModule || undefined,
          action: auditAction || undefined,
          search: auditSearch.trim() || undefined,
        },
        responseType: 'blob',
      })) as unknown as Blob;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `GxP_Audit_Trail_${dayjs().format('YYYY-MM-DD')}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Đã xuất file Audit Trail CSV');
    } catch {
      toast.error('Không thể xuất file Audit Trail');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleRestore = async (type: 'gcn' | 'hoso', id: number, label: string) => {
    const key = `${type}-${id}`;
    setRestoringKey(key);
    try {
      if (type === 'gcn') {
        await gcnService.restore(id, `Khôi phục Giấy chứng nhận "${label}" từ màn hình QA/Admin`);
      } else {
        await hoSoService.restore(id, `Khôi phục Hồ sơ "${label}" từ màn hình QA/Admin`);
      }
      toast.success(`Đã khôi phục "${label}" thành công`);
      fetchDeleted();
      fetchGxpAudit(1);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể khôi phục bản ghi');
    } finally {
      setRestoringKey(null);
    }
  };

  if (!canViewSystemLogs) {
    return (
      <Card className="p-8 text-center text-sm text-slate-500">
        Bạn không có quyền xem nhật ký hệ thống.
      </Card>
    );
  }

  const auditTotalPages = Math.max(1, Math.ceil(auditTotal / pageSize));
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const deletedTotal = deletedGcn.length + deletedHoSo.length;

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900 m-0 flex items-center gap-2">
          <History className="h-4 w-4 text-emerald-600" />
          Nhật ký Hệ thống &amp; Audit Trail GxP
        </h2>
      </div>

      <Tabs value={subTab} onValueChange={setSubTab}>
        <TabsList>
          <TabsTrigger value="gxp">
            <ShieldCheck className="h-3.5 w-3.5" />
            Audit Trail GxP ({auditTotal})
          </TabsTrigger>
          <TabsTrigger value="deleted">
            <Trash2 className="h-3.5 w-3.5" />
            Bản ghi đã xóa ({deletedTotal})
          </TabsTrigger>
          <TabsTrigger value="api">
            <History className="h-3.5 w-3.5" />
            Nhật ký API ({total})
          </TabsTrigger>
        </TabsList>

        {/* SUB-TAB 1: GXP AUDIT TRAIL */}
        <TabsContent value="gxp" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  aria-label="Tìm kiếm Audit Trail"
                  placeholder="Tìm người thực hiện, lý do, mã..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  className="pl-8 h-8 text-xs"
                />
              </div>
              <SelectField
                aria-label="Lọc theo phân hệ"
                value={auditModule}
                onChange={(e) => setAuditModule(e.target.value)}
                className="w-40 h-8 text-xs"
              >
                <option value="">Tất cả phân hệ</option>
                {Object.entries(MODULE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </SelectField>
              <SelectField
                aria-label="Lọc theo hành động"
                value={auditAction}
                onChange={(e) => setAuditAction(e.target.value)}
                className="w-40 h-8 text-xs"
              >
                <option value="">Tất cả hành động</option>
                {Object.entries(ACTION_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" disabled={exportingCsv} onClick={handleExportAuditCsv}>
                {exportingCsv ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                Xuất CSV
              </Button>
              <Button size="sm" variant="outline" onClick={() => fetchGxpAudit(1)}>
                <RefreshCw className="h-3.5 w-3.5" />
                Làm mới
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-36">Thời gian</TableHead>
                  <TableHead className="w-36">Phân hệ</TableHead>
                  <TableHead className="w-32">Hành động</TableHead>
                  <TableHead className="min-w-[160px]">Người thực hiện</TableHead>
                  <TableHead className="min-w-[150px]">Đối tượng</TableHead>
                  <TableHead className="min-w-[180px]">Lý do thay đổi</TableHead>
                  <TableHead className="w-24">IP</TableHead>
                  <TableHead className="w-16 text-right">Xem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={8}><Skeleton className="h-8 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : auditRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-10 text-center text-xs text-slate-400">
                      Chưa có bản ghi Audit Trail GxP
                    </TableCell>
                  </TableRow>
                ) : (
                  auditRows.map((r) => {
                    const actMeta = ACTION_META[r.action] || {
                      label: r.action,
                      variant: 'secondary' as const,
                    };
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {dayjs(r.created_at).format('DD/MM/YYYY HH:mm:ss')}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant="outline" className="text-[11px]">
                            {MODULE_LABELS[r.module] || r.module}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant={actMeta.variant} className="text-[11px]">
                            {actMeta.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-medium text-slate-800">{r.actor_name || 'Hệ thống'}</div>
                          {r.actor_email && <div className="text-[11px] text-slate-400">{r.actor_email}</div>}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-slate-600">
                          {r.entity_type}#{r.entity_id}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 max-w-[220px] truncate" title={r.reason_for_change || ''}>
                          {r.reason_for_change || '—'}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-slate-500">{r.ip_address || '—'}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="Xem chi tiết thay đổi"
                            title="Xem chi tiết"
                            onClick={() => setSelectedAudit(r)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>

            {auditTotal > pageSize && (
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-500">
                <span className="tabular-nums">Trang {auditPage} / {auditTotalPages} (Tổng {auditTotal})</span>
                <div className="flex items-center gap-1.5">
                  <Button size="xs" variant="outline" disabled={auditPage <= 1} onClick={() => fetchGxpAudit(auditPage - 1)}>
                    <ChevronLeft className="h-3.5 w-3.5" /> Trước
                  </Button>
                  <Button size="xs" variant="outline" disabled={auditPage >= auditTotalPages} onClick={() => fetchGxpAudit(auditPage + 1)}>
                    Sau <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* SUB-TAB 2: BẢN GHI ĐÃ XÓA */}
        <TabsContent value="deleted" className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
              Giấy chứng nhận đã xóa ({deletedGcn.length})
            </span>
            <Button size="sm" variant="outline" onClick={fetchDeleted}>
              <RefreshCw className="h-3.5 w-3.5" />
              Làm mới
            </Button>
          </div>
          <div className="rounded-xl border border-slate-200/80 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên Giấy chứng nhận</TableHead>
                  <TableHead>Cơ sở</TableHead>
                  <TableHead className="w-36">Thời điểm xóa</TableHead>
                  <TableHead className="w-40">Người xóa</TableHead>
                  <TableHead>Lý do xóa</TableHead>
                  <TableHead className="w-28 text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deletedLoading ? (
                  <TableRow><TableCell colSpan={6}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                ) : deletedGcn.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-xs text-slate-400">
                      Không có Giấy chứng nhận nào đã xóa
                    </TableCell>
                  </TableRow>
                ) : (
                  deletedGcn.map((g) => (
                    <TableRow key={g.id}>
                      <TableCell className="text-xs font-medium text-slate-800">
                        <div>{g.ten_gcn}</div>
                        {g.so_gcn && <div className="text-[11px] font-mono text-slate-400">Số: {g.so_gcn}</div>}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">{g.co_so?.ten_co_so || '—'}</TableCell>
                      <TableCell className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {g.deleted_at ? dayjs(g.deleted_at).format('DD/MM/YYYY HH:mm') : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-slate-700">{g.deleted_by?.ho_ten || '—'}</TableCell>
                      <TableCell className="text-xs text-red-700">{g.delete_reason || '—'}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={restoringKey === `gcn-${g.id}`}
                          onClick={() => handleRestore('gcn', g.id, g.ten_gcn)}
                        >
                          {restoringKey === `gcn-${g.id}` ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3 w-3" />
                          )}
                          Khôi phục
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider pt-1">
            Hồ sơ Công bố đã xóa ({deletedHoSo.length})
          </div>
          <div className="rounded-xl border border-slate-200/80 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sản phẩm / Mã hồ sơ</TableHead>
                  <TableHead>Loại hồ sơ</TableHead>
                  <TableHead className="w-36">Thời điểm xóa</TableHead>
                  <TableHead className="w-40">Người xóa</TableHead>
                  <TableHead>Lý do xóa</TableHead>
                  <TableHead className="w-28 text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deletedLoading ? (
                  <TableRow><TableCell colSpan={6}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                ) : deletedHoSo.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-xs text-slate-400">
                      Không có Hồ sơ Công bố nào đã xóa
                    </TableCell>
                  </TableRow>
                ) : (
                  deletedHoSo.map((h) => (
                    <TableRow key={h.id}>
                      <TableCell className="text-xs font-medium text-slate-800">
                        <div>{h.ten_san_pham}</div>
                        <div className="text-[11px] font-mono text-slate-400">{h.ma_ho_so}</div>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">{h.loai_ho_so?.ten_loai || '—'}</TableCell>
                      <TableCell className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {h.deleted_at ? dayjs(h.deleted_at).format('DD/MM/YYYY HH:mm') : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-slate-700">{h.deleted_by?.ho_ten || '—'}</TableCell>
                      <TableCell className="text-xs text-red-700">{h.delete_reason || '—'}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={restoringKey === `hoso-${h.id}`}
                          onClick={() => handleRestore('hoso', h.id, h.ten_san_pham)}
                        >
                          {restoringKey === `hoso-${h.id}` ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3 w-3" />
                          )}
                          Khôi phục
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* SUB-TAB 3: NHẬT KÝ HTTP API */}
        <TabsContent value="api" className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => fetchLogs(1)}>
              <RefreshCw className="h-3.5 w-3.5" />
              Làm mới
            </Button>
          </div>

          <div className="rounded-xl border border-slate-200/80 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-40">Thời gian</TableHead>
                  <TableHead className="min-w-[180px]">Người dùng</TableHead>
                  <TableHead className="w-24">Phương thức</TableHead>
                  <TableHead className="min-w-[220px]">Đường dẫn (API)</TableHead>
                  <TableHead className="w-24 text-center">Trạng thái</TableHead>
                  <TableHead className="w-28">IP</TableHead>
                  <TableHead className="w-20 text-right">Chi tiết</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={7}><Skeleton className="h-8 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-xs text-slate-400">
                      Chưa có bản ghi nhật ký
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {dayjs(r.created_at).format('DD/MM/YYYY HH:mm:ss')}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-slate-800">
                        {r.nguoi_dung
                          ? `${r.nguoi_dung.ho_ten} (${r.nguoi_dung.ma_nguoi_dung})`
                          : <span className="text-slate-400">N/A</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant={METHOD_VARIANT[r.phuong_thuc] || 'secondary'} className="font-mono">
                          {r.phuong_thuc}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-slate-600 max-w-xs truncate">
                        {r.duong_dan}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={r.status_code >= 200 && r.status_code < 300 ? 'success' : 'destructive'}>
                          {r.status_code || 'N/A'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-slate-500">{r.ip_address || '—'}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Xem payload chi tiết"
                          title="Xem chi tiết"
                          onClick={() => setSelectedLog(r)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {total > pageSize && (
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-500">
                <span className="tabular-nums">Trang {page} / {totalPages} (Tổng {total} bản ghi)</span>
                <div className="flex items-center gap-1.5">
                  <Button size="xs" variant="outline" disabled={page <= 1} onClick={() => fetchLogs(page - 1)}>
                    <ChevronLeft className="h-3.5 w-3.5" /> Trước
                  </Button>
                  <Button size="xs" variant="outline" disabled={page >= totalPages} onClick={() => fetchLogs(page + 1)}>
                    Sau <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog Chi tiết Audit Trail GxP */}
      <Dialog open={!!selectedAudit} onOpenChange={(v) => !v && setSelectedAudit(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              Chi tiết Audit Trail GxP #{selectedAudit?.id} —{' '}
              {ACTION_META[selectedAudit?.action]?.label || selectedAudit?.action}
            </DialogTitle>
          </DialogHeader>
          {selectedAudit && (
            <div className="px-6 py-4 space-y-4 overflow-y-auto max-h-[68dvh] text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg bg-slate-50 border border-slate-200 p-3">
                <div>
                  <div className="text-slate-400">Thời gian</div>
                  <div className="font-mono font-medium text-slate-800">
                    {dayjs(selectedAudit.created_at).format('DD/MM/YYYY HH:mm:ss')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Người thực hiện</div>
                  <div className="font-medium text-slate-800">
                    {selectedAudit.actor_name || 'Hệ thống'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Đối tượng</div>
                  <div className="font-mono text-slate-800">
                    {selectedAudit.entity_type}#{selectedAudit.entity_id}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">IP</div>
                  <div className="font-mono text-slate-800">{selectedAudit.ip_address || '—'}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-slate-400">Lý do thay đổi</div>
                  <div className="font-medium text-slate-800">
                    {selectedAudit.reason_for_change || '—'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="font-semibold text-slate-600 mb-1">Giá trị cũ</div>
                  <pre className="bg-red-50/50 border border-red-200/70 rounded-lg p-3 overflow-auto max-h-64 font-mono text-[11px] m-0">
                    {selectedAudit.old_value ? JSON.stringify(selectedAudit.old_value, null, 2) : '—'}
                  </pre>
                </div>
                <div>
                  <div className="font-semibold text-slate-600 mb-1">Giá trị mới</div>
                  <pre className="bg-emerald-50/50 border border-emerald-200/70 rounded-lg p-3 overflow-auto max-h-64 font-mono text-[11px] m-0">
                    {selectedAudit.new_value ? JSON.stringify(selectedAudit.new_value, null, 2) : '—'}
                  </pre>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setSelectedAudit(null)}>Đóng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Chi tiết API Payload */}
      <Dialog open={!!selectedLog} onOpenChange={(v) => !v && setSelectedLog(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Chi tiết Payload</DialogTitle>
          </DialogHeader>
          <div className="px-6 py-4 overflow-y-auto max-h-[65dvh]">
            {selectedLog?.chi_tiet ? (
              <pre className="bg-slate-50 p-4 rounded-xl border border-slate-200 overflow-auto text-xs font-mono m-0">
                {(() => {
                  try {
                    return JSON.stringify(JSON.parse(selectedLog.chi_tiet), null, 2);
                  } catch {
                    return selectedLog.chi_tiet;
                  }
                })()}
              </pre>
            ) : (
              <div className="text-xs text-slate-400">Không có dữ liệu payload chi tiết.</div>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setSelectedLog(null)}>Đóng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
