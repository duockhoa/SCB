'use client';

import React, { useEffect, useState } from 'react';
import {
  Users,
  RefreshCw,
  Search,
  KeyRound,
  Save,
  Check,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { axiosInstance } from '@/services/api';
import { usePermissions } from '@/hooks/usePermissions';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, SelectField } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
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

export default function UserSettingsTab() {
  const {
    isDeveloper,
    isAdmin,
    canManageUsers,
    canUsersSync,
    canUsersAssignRole,
    canUsersCustomPerm,
  } = usePermissions();
  const canAccess = isDeveloper || isAdmin || canManageUsers;

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [permissionModules, setPermissionModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [changedRoles, setChangedRoles] = useState<Record<number, number | null>>({});
  const [selectedUserForPerms, setSelectedUserForPerms] = useState<any | null>(null);
  const [customPerms, setCustomPerms] = useState<string[]>([]);
  const [savingCustomPerms, setSavingCustomPerms] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes, permsRes] = await Promise.all([
        axiosInstance.get('/users'),
        axiosInstance.get('/users/roles'),
        axiosInstance.get('/users/permissions'),
      ]);
      setUsers(usersRes.data || []);
      setRoles(rolesRes.data || []);
      setPermissionModules(permsRes.data || []);
      setChangedRoles({});
    } catch {
      toast.error('Không thể tải danh sách người dùng và vai trò');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canAccess) fetchData();
  }, [canAccess]);

  const handleSyncUsers = async () => {
    setSyncing(true);
    try {
      const response = await axiosInstance.post('/sync/users');
      toast.success(`Đã đồng bộ thành công ${response.data.totalSynced} người dùng từ HRM`);
      fetchData();
    } catch {
      toast.error('Lỗi khi đồng bộ người dùng');
    } finally {
      setSyncing(false);
    }
  };

  const handleRoleChange = async (userId: number, roleId: number | null) => {
    try {
      await axiosInstance.put(`/users/${userId}/role`, { roleId });
      toast.success('Cập nhật vai trò người dùng thành công');
      fetchData();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Không thể cập nhật vai trò');
    }
  };

  const handleSaveCustomPermissions = async () => {
    if (!selectedUserForPerms) return;
    setSavingCustomPerms(true);
    try {
      await axiosInstance.put(`/users/${selectedUserForPerms.id}/custom-permissions`, {
        permissions: customPerms,
      });
      toast.success(`Đã cập nhật quyền riêng cho ${selectedUserForPerms.ho_ten}`);
      setSelectedUserForPerms(null);
      fetchData();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Lỗi khi cập nhật quyền riêng');
    } finally {
      setSavingCustomPerms(false);
    }
  };

  if (!canAccess) {
    return (
      <Card className="p-8 text-center text-sm text-slate-500">
        Bạn không có quyền quản lý người dùng.
      </Card>
    );
  }

  const kw = searchText.trim().toLowerCase();
  const filteredUsers = kw
    ? users.filter(
        (u) =>
          u.ma_nguoi_dung?.toLowerCase().includes(kw) ||
          u.ho_ten?.toLowerCase().includes(kw) ||
          u.email?.toLowerCase().includes(kw) ||
          u.phong_ban?.toLowerCase().includes(kw),
      )
    : users;

  const rolePermsOfSelected: string[] = selectedUserForPerms?.rolePermissions || [];
  const isWildcardUser = rolePermsOfSelected.includes('*') || selectedUserForPerms?.vai_tro?.ma_vai_tro === 'ADMIN';

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900 m-0 flex items-center gap-2">
          <Users className="h-4 w-4 text-emerald-600" />
          Người dùng &amp; Tài khoản
          <Badge variant="secondary" className="tabular-nums">{filteredUsers.length}</Badge>
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Tìm mã NS, họ tên, bộ phận..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-9"
            />
          </div>
          {canUsersSync && (
            <Button size="sm" disabled={syncing} onClick={handleSyncUsers}>
              {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Đồng bộ HRM
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={fetchData}>
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-28">Mã NS</TableHead>
            <TableHead className="min-w-[160px]">Họ và tên</TableHead>
            <TableHead className="min-w-[160px]">Bộ phận / Chức vụ</TableHead>
            <TableHead className="min-w-[280px]">Vai trò RBAC</TableHead>
            <TableHead className="w-36 text-right">Quyền riêng</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={5}><Skeleton className="h-9 w-full" /></TableCell>
              </TableRow>
            ))
          ) : filteredUsers.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="py-10 text-center text-xs text-slate-400">
                Không tìm thấy nhân sự nào
              </TableCell>
            </TableRow>
          ) : (
            filteredUsers.map((record) => {
              const currentValue =
                changedRoles[record.id] !== undefined ? changedRoles[record.id] : record.vai_tro_id;
              const isChanged =
                changedRoles[record.id] !== undefined && changedRoles[record.id] !== record.vai_tro_id;
              const customCount = (record.customPermissions || []).length;

              return (
                <TableRow key={record.id}>
                  <TableCell className="font-mono text-xs font-semibold text-slate-800">
                    {record.ma_nguoi_dung}
                  </TableCell>
                  <TableCell>
                    <div className="text-xs sm:text-sm font-semibold text-slate-900">
                      {record.ho_ten}
                    </div>
                    {record.email && <div className="text-[11px] text-slate-400">{record.email}</div>}
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="text-slate-700">{record.phong_ban || '—'}</div>
                    {record.chuc_vu && <div className="text-slate-400">{record.chuc_vu}</div>}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <SelectField
                        aria-label={`Vai trò RBAC của ${record.ho_ten}`}
                        disabled={!canUsersAssignRole}
                        value={currentValue ?? 0}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setChangedRoles((prev) => ({ ...prev, [record.id]: v === 0 ? null : v }));
                        }}
                        className="h-8 text-xs min-w-[255px] max-w-[290px]"
                      >
                        <option value={0}>Chưa cấu hình (Mặc định)</option>
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.ten_vai_tro} ({r.ma_vai_tro})
                          </option>
                        ))}
                      </SelectField>
                      {isChanged && canUsersAssignRole && (
                        <Button
                          size="xs"
                          onClick={async () => {
                            await handleRoleChange(record.id, currentValue);
                            setChangedRoles((prev) => {
                              const next = { ...prev };
                              delete next[record.id];
                              return next;
                            });
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Lưu
                        </Button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="xs"
                      variant={customCount > 0 ? 'default' : 'outline'}
                      onClick={() => {
                        setSelectedUserForPerms(record);
                        setCustomPerms(record.customPermissions || []);
                      }}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      {customCount > 0 ? `Quyền riêng (${customCount})` : 'Phân quyền'}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {/* Dialog Quyền riêng */}
      <Dialog open={!!selectedUserForPerms} onOpenChange={(v) => !v && setSelectedUserForPerms(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Phân quyền chi tiết: {selectedUserForPerms?.ho_ten} ({selectedUserForPerms?.ma_nguoi_dung})
            </DialogTitle>
          </DialogHeader>

          <div className="px-6 py-4 overflow-y-auto max-h-[68dvh] space-y-4">
            {isWildcardUser ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
                Nhân sự này đang thuộc vai trò <strong>ADMIN</strong> (toàn quyền hệ thống <code>*</code>).
              </div>
            ) : (
              permissionModules.map((mod) => (
                <div key={mod.module} className="rounded-xl border border-slate-200/80 overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-100">
                    <div className="text-xs font-semibold text-slate-900">{mod.module}</div>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {mod.permissions.map((p: any) => {
                      const inherited = rolePermsOfSelected.includes(p.code);
                      const checked = inherited || customPerms.includes(p.code);
                      return (
                        <div key={p.code} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                          <div className="min-w-0">
                            <div className="font-medium text-slate-800 flex items-center gap-2">
                              <span>{p.name}</span>
                              {inherited && <Badge variant="info" className="text-[10px] py-0">Từ vai trò</Badge>}
                            </div>
                            <div className="text-[11px] text-slate-400">{p.description}</div>
                          </div>
                          <Switch
                            disabled={inherited || !canUsersCustomPerm}
                            checked={checked}
                            onCheckedChange={(on) => {
                              setCustomPerms((prev) =>
                                on ? Array.from(new Set([...prev, p.code])) : prev.filter((c) => c !== p.code),
                              );
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedUserForPerms(null)}>
              Đóng
            </Button>
            {!isWildcardUser && canUsersCustomPerm && (
              <Button disabled={savingCustomPerms} onClick={handleSaveCustomPermissions}>
                {savingCustomPerms ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Lưu quyền riêng
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
