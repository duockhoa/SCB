'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Table2,
  LayoutGrid,
  Search,
  Users,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { axiosInstance } from '@/services/api';
import { usePermissions } from '@/hooks/usePermissions';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface PermissionItem {
  code: string;
  name: string;
  description: string;
  isDangerous?: boolean;
}

interface PermissionModule {
  module: string;
  description: string;
  permissions: PermissionItem[];
}

interface RoleItem {
  id: number;
  ma_vai_tro: string;
  ten_vai_tro: string;
  mo_ta: string | null;
  quyen_han: string | null;
  permissions: string[];
  userCount: number;
}

interface UserSummary {
  id: number;
  ma_nguoi_dung: string;
  ho_ten: string;
  phong_ban: string | null;
  chuc_vu: string | null;
}

export default function RolesManagementTab() {
  const { canManageRoles, canRolesCreate, canRolesUpdate, canRolesDelete, isAdmin, isDeveloper } =
    usePermissions();
  const canAccess = isDeveloper || isAdmin || canManageRoles;

  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissionModules, setPermissionModules] = useState<PermissionModule[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'matrix' | 'inspector'>('matrix');

  const [matrixState, setMatrixState] = useState<Record<number, string[]>>({});
  const [matrixSearch, setMatrixSearch] = useState('');

  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [roleUsers, setRoleUsers] = useState<UserSummary[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [roleForm, setRoleForm] = useState({ ma_vai_tro: '', ten_vai_tro: '', mo_ta: '' });
  const [submittingRole, setSubmittingRole] = useState(false);

  const fetchRoles = async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/users/roles');
      const roleList: RoleItem[] = res.data || [];
      setRoles(roleList);
      const stateMap: Record<number, string[]> = {};
      roleList.forEach((r) => {
        stateMap[r.id] = r.permissions || [];
      });
      setMatrixState(stateMap);
      if (!selectedRoleId && roleList.length > 0) setSelectedRoleId(roleList[0].id);
    } catch {
      toast.error('Không thể tải danh sách nhóm vai trò');
    } finally {
      setLoading(false);
    }
  };

  const fetchPermissions = async () => {
    try {
      const res = await axiosInstance.get('/users/permissions');
      const modules: PermissionModule[] = (res.data || []).map((m: PermissionModule) => ({
        ...m,
        permissions: m.permissions.map((p: PermissionItem) => ({
          ...p,
          isDangerous: Boolean(p.isDangerous) || ['HOSO_DELETE', 'HOSO_THAY_THE'].includes(p.code),
        })),
      }));
      setPermissionModules(modules);
    } catch {
      // ignore
    }
  };

  const fetchUsersForRole = async (roleId: number) => {
    setLoadingUsers(true);
    try {
      const res = await axiosInstance.get('/users');
      const allUsers: any[] = res.data || [];
      setRoleUsers(
        allUsers
          .filter((u) => u.vai_tro_id === roleId)
          .map((u) => ({
            id: u.id,
            ma_nguoi_dung: u.ma_nguoi_dung,
            ho_ten: u.ho_ten,
            phong_ban: u.phong_ban,
            chuc_vu: u.chuc_vu,
          })),
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (canAccess) {
      fetchRoles();
      fetchPermissions();
    }
  }, [canAccess]);

  useEffect(() => {
    if (selectedRoleId) fetchUsersForRole(selectedRoleId);
  }, [selectedRoleId]);

  const selectedRole = roles.find((r) => r.id === selectedRoleId) || roles[0];

  const handleTogglePermInMatrix = async (roleId: number, permCode: string, checked: boolean) => {
    if (!canRolesUpdate) return;
    const role = roles.find((r) => r.id === roleId);
    if (role?.ma_vai_tro === 'ADMIN') return;

    const currentList = matrixState[roleId] || [];
    const nextList = checked
      ? Array.from(new Set([...currentList, permCode]))
      : currentList.filter((c) => c !== permCode);

    setMatrixState((prev) => ({ ...prev, [roleId]: nextList }));

    try {
      await axiosInstance.put(`/users/roles/${roleId}`, { quyen_han: nextList });
      toast.success(`Đã ${checked ? 'cấp' : 'thu hồi'} quyền cho ${role?.ten_vai_tro || ''}`, {
        id: `matrix-${roleId}`,
      });
      setRoles((prev) => prev.map((r) => (r.id === roleId ? { ...r, permissions: nextList } : r)));
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Lỗi khi cập nhật quyền');
      setMatrixState((prev) => ({ ...prev, [roleId]: currentList }));
    }
  };

  const handleToggleAllForRole = async (roleId: number, checkAll: boolean) => {
    if (!canRolesUpdate) return;
    const role = roles.find((r) => r.id === roleId);
    if (role?.ma_vai_tro === 'ADMIN') return;

    const allCodes = permissionModules.flatMap((m) => m.permissions.map((p) => p.code));
    const nextList = checkAll ? allCodes : [];
    setMatrixState((prev) => ({ ...prev, [roleId]: nextList }));

    try {
      await axiosInstance.put(`/users/roles/${roleId}`, { quyen_han: nextList });
      toast.success(`Đã ${checkAll ? 'cấp tất cả' : 'xóa hết'} quyền cho ${role?.ten_vai_tro || ''}`);
      setRoles((prev) => prev.map((r) => (r.id === roleId ? { ...r, permissions: nextList } : r)));
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Lỗi khi cập nhật quyền');
      fetchRoles();
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleForm.ten_vai_tro.trim()) return;
    setSubmittingRole(true);
    try {
      if (editingRole) {
        await axiosInstance.put(`/users/roles/${editingRole.id}`, {
          ten_vai_tro: roleForm.ten_vai_tro.trim(),
          mo_ta: roleForm.mo_ta.trim() || null,
        });
        toast.success('Đã cập nhật vai trò');
      } else {
        await axiosInstance.post('/users/roles', {
          ma_vai_tro: roleForm.ma_vai_tro.trim().toUpperCase(),
          ten_vai_tro: roleForm.ten_vai_tro.trim(),
          mo_ta: roleForm.mo_ta.trim() || null,
          quyen_han: ['HOSO_VIEW'],
        });
        toast.success('Đã tạo mới nhóm vai trò');
      }
      setIsRoleModalOpen(false);
      fetchRoles();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Lỗi khi lưu vai trò');
    } finally {
      setSubmittingRole(false);
    }
  };

  const handleDeleteRole = async (role: RoleItem) => {
    if (role.ma_vai_tro === 'ADMIN') return;
    if (!window.confirm(`Xóa nhóm vai trò "${role.ten_vai_tro}"?`)) return;
    try {
      await axiosInstance.delete(`/users/roles/${role.id}`);
      toast.success('Đã xóa nhóm vai trò');
      fetchRoles();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Không thể xóa vai trò');
    }
  };

  if (!canAccess) {
    return (
      <Card className="p-8 text-center text-sm text-slate-500">
        Bạn không có quyền quản lý nhóm quyền (RBAC).
      </Card>
    );
  }

  const kw = matrixSearch.trim().toLowerCase();
  const filteredModules = permissionModules
    .map((m) => ({
      ...m,
      permissions: kw
        ? m.permissions.filter(
            (p) =>
              p.name.toLowerCase().includes(kw) ||
              p.code.toLowerCase().includes(kw) ||
              p.description.toLowerCase().includes(kw) ||
              m.module.toLowerCase().includes(kw),
          )
        : m.permissions,
    }))
    .filter((m) => m.permissions.length > 0);

  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base font-semibold text-slate-900 m-0 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Quản lý Nhóm quyền (RBAC)
          </h2>

          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer border-0',
                viewMode === 'matrix'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'bg-transparent text-slate-600 hover:text-slate-900',
              )}
            >
              <Table2 className="h-3.5 w-3.5" />
              Ma trận phân quyền
            </button>
            <button
              type="button"
              onClick={() => setViewMode('inspector')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer border-0',
                viewMode === 'inspector'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'bg-transparent text-slate-600 hover:text-slate-900',
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Chi tiết vai trò
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={fetchRoles} title="Làm mới danh sách vai trò">
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </Button>
          {canRolesCreate && (
            <Button
              size="sm"
              onClick={() => {
                setEditingRole(null);
                setRoleForm({ ma_vai_tro: '', ten_vai_tro: '', mo_ta: '' });
                setIsRoleModalOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Tạo vai trò
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-5 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : viewMode === 'matrix' ? (
        <div className="p-4 space-y-3">
          <div className="relative max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Tìm tên quyền, mã quyền, phân hệ..."
              value={matrixSearch}
              onChange={(e) => setMatrixSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="w-full overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="sticky left-0 z-10 bg-slate-50 px-3.5 py-3 text-left font-semibold text-slate-600 min-w-[205px] max-w-[235px] border-r border-slate-200 shadow-[4px_0_8px_-4px_rgba(15,23,42,0.08)]">
                    Phân hệ / Quyền hạn
                  </th>
                  {roles.map((r) => {
                    const isRoleAdmin = r.ma_vai_tro === 'ADMIN';
                    return (
                      <th
                        key={r.id}
                        title={`${r.ten_vai_tro} (${r.ma_vai_tro})`}
                        className="px-2 py-2.5 text-center font-semibold text-slate-800 min-w-[106px] max-w-[128px] border-r border-slate-100 last:border-r-0 align-top"
                      >
                        <div className="line-clamp-2 leading-tight text-[11px] font-semibold text-slate-800">
                          {r.ten_vai_tro}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                          {r.ma_vai_tro} ({r.userCount})
                        </div>
                        {!isRoleAdmin && canRolesUpdate && (
                          <div className="flex items-center justify-center gap-1 mt-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleAllForRole(r.id, true)}
                              className="text-[10px] text-emerald-700 hover:underline border-0 bg-transparent p-0 cursor-pointer"
                            >
                              Tất cả
                            </button>
                            <span className="text-slate-300">|</span>
                            <button
                              type="button"
                              onClick={() => handleToggleAllForRole(r.id, false)}
                              className="text-[10px] text-slate-400 hover:text-red-600 hover:underline border-0 bg-transparent p-0 cursor-pointer"
                            >
                              Bỏ hết
                            </button>
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredModules.map((mod) => (
                  <React.Fragment key={mod.module}>
                    <tr className="bg-emerald-50/50">
                      <td
                        colSpan={roles.length + 1}
                        className="px-4 py-2 font-semibold text-emerald-800 text-xs"
                      >
                        {mod.module}
                      </td>
                    </tr>
                    {mod.permissions.map((perm) => (
                      <tr key={perm.code} className="hover:bg-slate-50/70">
                        <td className="sticky left-0 z-10 bg-white px-3.5 py-2.5 border-r border-slate-200 min-w-[205px] max-w-[235px] shadow-[4px_0_8px_-4px_rgba(15,23,42,0.08)]">
                          <div className="font-medium text-slate-800 flex items-center gap-1.5 leading-snug">
                            {perm.isDangerous && (
                              <AlertTriangle className="h-3.5 w-3.5 text-red-500 shrink-0" />
                            )}
                            <span>{perm.name}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{perm.description}</div>
                        </td>
                        {roles.map((r) => {
                          const isRoleAdmin = r.ma_vai_tro === 'ADMIN';
                          const perms = matrixState[r.id] || [];
                          const checked = isRoleAdmin || perms.includes('*') || perms.includes(perm.code);
                          return (
                            <td
                              key={r.id}
                              className="px-2 py-2 text-center border-r border-slate-100 last:border-r-0"
                            >
                              <input
                                type="checkbox"
                                aria-label={`${perm.name} - ${r.ten_vai_tro}`}
                                checked={checked}
                                disabled={isRoleAdmin || !canRolesUpdate}
                                onChange={(e) =>
                                  handleTogglePermInMatrix(r.id, perm.code, e.target.checked)
                                }
                                className="h-4 w-4 rounded border-slate-300 accent-emerald-600 cursor-pointer disabled:opacity-50"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* INSPECTOR MODE */
        <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-2">
            {roles.map((r) => {
              const active = selectedRole?.id === r.id;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedRoleId(r.id)}
                  className={cn(
                    'rounded-xl border p-3 cursor-pointer transition-all',
                    active
                      ? 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/15'
                      : 'border-slate-200/80 bg-white hover:border-slate-300',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {r.ten_vai_tro}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">{r.ma_vai_tro}</div>
                    </div>
                    <Badge variant="secondary" className="tabular-nums shrink-0">
                      {r.userCount} NS
                    </Badge>
                  </div>
                  {r.mo_ta && (
                    <div className="text-xs text-slate-500 mt-1.5 line-clamp-2">{r.mo_ta}</div>
                  )}
                  <div className="flex items-center gap-1.5 mt-2.5" onClick={(e) => e.stopPropagation()}>
                    {canRolesUpdate && (
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          setEditingRole(r);
                          setRoleForm({
                            ma_vai_tro: r.ma_vai_tro,
                            ten_vai_tro: r.ten_vai_tro,
                            mo_ta: r.mo_ta || '',
                          });
                          setIsRoleModalOpen(true);
                        }}
                      >
                        <Pencil className="h-3 w-3" /> Sửa
                      </Button>
                    )}
                    {canRolesDelete && r.ma_vai_tro !== 'ADMIN' && (
                      <Button
                        size="xs"
                        variant="destructive-outline"
                        onClick={() => handleDeleteRole(r)}
                      >
                        <Trash2 className="h-3 w-3" /> Xóa
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-8">
            {selectedRole && (
              <Card className="p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-base font-semibold text-slate-900">
                      {selectedRole.ten_vai_tro}
                    </div>
                    <div className="text-xs text-slate-500">{selectedRole.mo_ta || '—'}</div>
                  </div>
                  <Badge variant="info" className="font-mono">{selectedRole.ma_vai_tro}</Badge>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-emerald-600" />
                    Nhân sự thuộc vai trò ({roleUsers.length})
                  </div>
                  {loadingUsers ? (
                    <Skeleton className="h-20 w-full" />
                  ) : roleUsers.length === 0 ? (
                    <div className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                      Chưa có nhân sự nào thuộc vai trò này
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {roleUsers.map((u) => (
                        <div
                          key={u.id}
                          className="rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2 text-xs"
                        >
                          <div className="font-semibold text-slate-800">
                            {u.ho_ten} <span className="font-mono text-slate-400">({u.ma_nguoi_dung})</span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {[u.chuc_vu, u.phong_ban].filter(Boolean).join(' • ') || '—'}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Dialog Tạo / Sửa vai trò */}
      <Dialog open={isRoleModalOpen} onOpenChange={setIsRoleModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingRole ? 'Chỉnh sửa thông tin vai trò' : 'Tạo mới nhóm vai trò'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveRole}>
            <div className="px-6 py-4 space-y-3">
              <div>
                <Label>Mã vai trò *</Label>
                <Input
                  required
                  disabled={!!editingRole}
                  placeholder="VD: QA_STAFF"
                  value={roleForm.ma_vai_tro}
                  onChange={(e) => setRoleForm((p) => ({ ...p, ma_vai_tro: e.target.value }))}
                />
              </div>
              <div>
                <Label>Tên vai trò *</Label>
                <Input
                  required
                  placeholder="VD: Chuyên viên QA"
                  value={roleForm.ten_vai_tro}
                  onChange={(e) => setRoleForm((p) => ({ ...p, ten_vai_tro: e.target.value }))}
                />
              </div>
              <div>
                <Label>Mô tả</Label>
                <Textarea
                  rows={2}
                  value={roleForm.mo_ta}
                  onChange={(e) => setRoleForm((p) => ({ ...p, mo_ta: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRoleModalOpen(false)}>Hủy</Button>
              <Button type="submit" disabled={submittingRole}>
                {submittingRole && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingRole ? 'Lưu thay đổi' : 'Tạo vai trò'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
