'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Search, Mail, Phone, Building2, BookUser, Tags } from 'lucide-react';
import {
  CoQuanLienHe,
  DmCoSo,
  DmLoaiGcn,
  gcnService,
} from '@/services/gcnService';
import { usePermissions } from '@/hooks/usePermissions';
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
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, SelectField, Textarea } from '@/components/ui/input';

const LOAI_CQ_BADGE: Record<string, { label: string; variant: 'info' | 'purple' | 'secondary' }> = {
  SO_Y_TE: { label: 'Sở Y tế / Cơ quan QL', variant: 'info' },
  TO_CHUC_CHUNG_NHAN: { label: 'Tổ chức chứng nhận', variant: 'purple' },
  KHAC: { label: 'Khác', variant: 'secondary' },
};

const NHOM_GCN_META: Record<string, { label: string; variant: 'info' | 'success' | 'purple' | 'warning' | 'secondary' }> = {
  PHAP_LY: { label: 'Pháp lý', variant: 'info' },
  GMP_GDP: { label: 'GMP / GDP', variant: 'success' },
  ISO: { label: 'ISO / Quản lý CL', variant: 'purple' },
  SAN_XUAT_CONG_BO: { label: 'Đủ ĐKSX / Công bố', variant: 'warning' },
  KHAC: { label: 'Khác', variant: 'secondary' },
};

// ==========================================
// 1. DANH BẠ CƠ QUAN LIÊN HỆ
// ==========================================
export function GcnCoQuanSettingsTab() {
  const { canGcnCoQuanManage: canGcnCoQuan } = usePermissions();
  const [list, setList] = useState<CoQuanLienHe[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CoQuanLienHe | null>(null);
  const [form, setForm] = useState({
    ten_co_quan: '',
    loai_co_quan: 'SO_Y_TE',
    phong_ban: '',
    nguoi_lien_he: '',
    so_dien_thoai: '',
    email: '',
    dia_chi: '',
    ghi_chu: '',
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await gcnService.getCoQuanList();
      setList(data || []);
    } catch {
      toast.error('Không thể tải danh bạ cơ quan liên hệ');
      setList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = list.filter((item) => {
    if (!search.trim()) return true;
    const kw = search.toLowerCase();
    return (
      item.ten_co_quan.toLowerCase().includes(kw) ||
      (item.nguoi_lien_he || '').toLowerCase().includes(kw) ||
      (item.phong_ban || '').toLowerCase().includes(kw) ||
      (item.email || '').toLowerCase().includes(kw) ||
      (item.so_dien_thoai || '').toLowerCase().includes(kw) ||
      (item.ghi_chu || '').toLowerCase().includes(kw)
    );
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ten_co_quan.trim()) return;
    if (editing) {
      await gcnService.updateCoQuan(editing.id, form);
      toast.success('Đã cập nhật cơ quan liên hệ');
    } else {
      await gcnService.createCoQuan(form);
      toast.success('Đã thêm cơ quan liên hệ');
    }
    setOpen(false);
    loadData();
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 m-0 flex items-center gap-2">
            <BookUser className="h-4 w-4 text-emerald-600" />
            Danh bạ Cơ quan &amp; Tổ chức chứng nhận
            <Badge variant="secondary" className="tabular-nums">{list.length}</Badge>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Tìm cơ quan, đầu mối, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          {canGcnCoQuan && (
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setForm({
                  ten_co_quan: '',
                  loai_co_quan: 'SO_Y_TE',
                  phong_ban: '',
                  nguoi_lien_he: '',
                  so_dien_thoai: '',
                  email: '',
                  dia_chi: '',
                  ghi_chu: '',
                });
                setOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm cơ quan
            </Button>
          )}
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12 text-center">STT</TableHead>
            <TableHead>Cơ quan / Tổ chức</TableHead>
            <TableHead>Phòng ban &amp; Đầu mối</TableHead>
            <TableHead>Liên hệ</TableHead>
            <TableHead>Địa chỉ / Ghi chú</TableHead>
            {canGcnCoQuan && <TableHead className="w-24 text-right">Thao tác</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={6}><Skeleton className="h-9 w-full" /></TableCell>
              </TableRow>
            ))
          ) : filtered.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-10 text-center text-xs text-slate-400">
                Chưa có cơ quan liên hệ nào
              </TableCell>
            </TableRow>
          ) : (
            filtered.map((r, idx) => {
              const badge = LOAI_CQ_BADGE[r.loai_co_quan] || {
                label: r.loai_co_quan,
                variant: 'secondary' as const,
              };
              return (
                <TableRow key={r.id}>
                  <TableCell className="text-center text-xs text-slate-400 tabular-nums">
                    {idx + 1}
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-slate-900 text-xs sm:text-sm">
                      {r.ten_co_quan}
                    </div>
                    <Badge variant={badge.variant} className="mt-1">{badge.label}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-medium text-slate-800">{r.nguoi_lien_he || '—'}</div>
                    <div className="text-slate-500">{r.phong_ban || ''}</div>
                  </TableCell>
                  <TableCell className="text-xs space-y-1">
                    {r.so_dien_thoai && (
                      <div className="flex items-center gap-1.5 text-slate-700 tabular-nums">
                        <Phone className="h-3 w-3 text-emerald-600" />
                        {r.so_dien_thoai}
                      </div>
                    )}
                    {r.email && (
                      <a href={`mailto:${r.email}`} className="flex items-center gap-1.5 text-sky-700 hover:underline">
                        <Mail className="h-3 w-3" />
                        {r.email}
                      </a>
                    )}
                    {!r.so_dien_thoai && !r.email && <span className="text-slate-400">—</span>}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600 max-w-xs">
                    {[r.dia_chi, r.ghi_chu].filter(Boolean).join(' • ') || '—'}
                  </TableCell>
                  {canGcnCoQuan && (
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Sửa cơ quan"
                          title="Chỉnh sửa"
                          onClick={() => {
                            setEditing(r);
                            setForm({
                              ten_co_quan: r.ten_co_quan || '',
                              loai_co_quan: r.loai_co_quan || 'SO_Y_TE',
                              phong_ban: r.phong_ban || '',
                              nguoi_lien_he: r.nguoi_lien_he || '',
                              so_dien_thoai: r.so_dien_thoai || '',
                              email: r.email || '',
                              dia_chi: r.dia_chi || '',
                              ghi_chu: r.ghi_chu || '',
                            });
                            setOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Xóa cơ quan"
                          title="Xóa"
                          className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                          onClick={async () => {
                            if (!window.confirm('Xóa cơ quan liên hệ này?')) return;
                            await gcnService.deleteCoQuan(r.id);
                            toast.success('Đã xóa');
                            loadData();
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Sửa cơ quan liên hệ' : 'Thêm cơ quan liên hệ'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave}>
            <div className="px-6 py-4 space-y-3">
              <div>
                <Label>Tên cơ quan / Tổ chức *</Label>
                <Input
                  required
                  value={form.ten_co_quan}
                  onChange={(e) => setForm((p) => ({ ...p, ten_co_quan: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Phân loại</Label>
                  <SelectField
                    value={form.loai_co_quan}
                    onChange={(e) => setForm((p) => ({ ...p, loai_co_quan: e.target.value }))}
                  >
                    <option value="SO_Y_TE">Sở Y tế / Cơ quan QL</option>
                    <option value="TO_CHUC_CHUNG_NHAN">Tổ chức chứng nhận</option>
                    <option value="KHAC">Khác</option>
                  </SelectField>
                </div>
                <div>
                  <Label>Phòng ban</Label>
                  <Input
                    value={form.phong_ban}
                    onChange={(e) => setForm((p) => ({ ...p, phong_ban: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Người liên hệ</Label>
                  <Input
                    value={form.nguoi_lien_he}
                    onChange={(e) => setForm((p) => ({ ...p, nguoi_lien_he: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Số điện thoại</Label>
                  <Input
                    value={form.so_dien_thoai}
                    onChange={(e) => setForm((p) => ({ ...p, so_dien_thoai: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div>
                <Label>Địa chỉ</Label>
                <Input
                  value={form.dia_chi}
                  onChange={(e) => setForm((p) => ({ ...p, dia_chi: e.target.value }))}
                />
              </div>
              <div>
                <Label>Ghi chú</Label>
                <Textarea
                  rows={2}
                  value={form.ghi_chu}
                  onChange={(e) => setForm((p) => ({ ...p, ghi_chu: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
              <Button type="submit">Lưu</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// ==========================================
// 2. DANH MỤC CƠ SỞ / NHÀ MÁY / CHI NHÁNH
// ==========================================
export function GcnCoSoSettingsTab() {
  const { canGcnCoSoManage: canGcnCoQuan } = usePermissions();
  const [list, setList] = useState<DmCoSo[]>([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DmCoSo | null>(null);
  const [form, setForm] = useState({ ma_co_so: '', ten_co_so: '', dia_chi: '', thu_tu: 1 });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await gcnService.getCoSoList();
      setList(data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ma_co_so.trim() || !form.ten_co_so.trim()) return;
    if (editing) {
      await gcnService.updateCoSo(editing.id, form);
      toast.success('Đã cập nhật cơ sở');
    } else {
      await gcnService.createCoSo(form);
      toast.success('Đã thêm cơ sở mới');
    }
    setOpen(false);
    loadData();
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 m-0 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-emerald-600" />
            Danh mục Cơ sở / Nhà máy / Chi nhánh
            <Badge variant="secondary" className="tabular-nums">{list.length}</Badge>
          </h2>
        </div>
        {canGcnCoQuan && (
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setForm({ ma_co_so: '', ten_co_so: '', dia_chi: '', thu_tu: list.length + 1 });
              setOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Thêm cơ sở
          </Button>
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mã cơ sở</TableHead>
            <TableHead>Tên Cơ sở / Địa điểm</TableHead>
            <TableHead>Địa chỉ</TableHead>
            <TableHead className="w-24 text-center">Số GCN</TableHead>
            {canGcnCoQuan && <TableHead className="w-24 text-right">Thao tác</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={5}><Skeleton className="h-9 w-full" /></TableCell>
              </TableRow>
            ))
          ) : (
            list.map((r) => (
              <TableRow key={r.id}>
                <TableCell><Badge variant="outline" className="font-mono">{r.ma_co_so}</Badge></TableCell>
                <TableCell className="font-semibold text-slate-800">{r.ten_co_so}</TableCell>
                <TableCell className="text-xs text-slate-500">{r.dia_chi || '—'}</TableCell>
                <TableCell className="text-center font-semibold tabular-nums">
                  {r._count?.giay_chung_nhan ?? 0}
                </TableCell>
                {canGcnCoQuan && (
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Sửa cơ sở"
                        title="Chỉnh sửa"
                        onClick={() => {
                          setEditing(r);
                          setForm({
                            ma_co_so: r.ma_co_so,
                            ten_co_so: r.ten_co_so,
                            dia_chi: r.dia_chi || '',
                            thu_tu: r.thu_tu,
                          });
                          setOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Xóa cơ sở"
                        title="Xóa"
                        className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                        onClick={async () => {
                          if (!window.confirm('Xóa cơ sở này?')) return;
                          try {
                            await gcnService.deleteCoSo(r.id);
                            toast.success('Đã xóa cơ sở');
                            loadData();
                          } catch (err: any) {
                            toast.error(err?.response?.data?.message || 'Không thể xóa');
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Sửa cơ sở' : 'Thêm cơ sở mới'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave}>
            <div className="px-6 py-4 space-y-3">
              <div>
                <Label>Mã cơ sở *</Label>
                <Input
                  required
                  placeholder="VD: NM_BAC_NINH"
                  value={form.ma_co_so}
                  onChange={(e) => setForm((p) => ({ ...p, ma_co_so: e.target.value }))}
                />
              </div>
              <div>
                <Label>Tên cơ sở / Địa điểm *</Label>
                <Input
                  required
                  placeholder="VD: Nhà máy Bắc Ninh"
                  value={form.ten_co_so}
                  onChange={(e) => setForm((p) => ({ ...p, ten_co_so: e.target.value }))}
                />
              </div>
              <div>
                <Label>Địa chỉ</Label>
                <Input
                  value={form.dia_chi}
                  onChange={(e) => setForm((p) => ({ ...p, dia_chi: e.target.value }))}
                />
              </div>
              <div>
                <Label>Thứ tự hiển thị</Label>
                <Input
                  type="number"
                  value={form.thu_tu}
                  onChange={(e) => setForm((p) => ({ ...p, thu_tu: Number(e.target.value) }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
              <Button type="submit">Lưu</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// ==========================================
// 3. DANH MỤC LOẠI GIẤY CHỨNG NHẬN
// ==========================================
export function GcnLoaiSettingsTab() {
  const { canGcnLoaiManage: canGcnCoQuan } = usePermissions();
  const [list, setList] = useState<DmLoaiGcn[]>([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DmLoaiGcn | null>(null);
  const [form, setForm] = useState({
    ma_loai: '',
    ten_loai: '',
    nhom: 'PHAP_LY',
    so_ngay_canh_bao: 60,
    mau_sac: '#059669',
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await gcnService.getLoaiList();
      setList(data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ma_loai.trim() || !form.ten_loai.trim()) return;
    if (editing) {
      await gcnService.updateLoai(editing.id, form);
      toast.success('Đã cập nhật loại GCN');
    } else {
      await gcnService.createLoai(form);
      toast.success('Đã thêm loại GCN mới');
    }
    setOpen(false);
    loadData();
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 m-0 flex items-center gap-2">
            <Tags className="h-4 w-4 text-emerald-600" />
            Danh mục Loại Giấy chứng nhận
            <Badge variant="secondary" className="tabular-nums">{list.length}</Badge>
          </h2>
        </div>
        {canGcnCoQuan && (
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setForm({
                ma_loai: '',
                ten_loai: '',
                nhom: 'PHAP_LY',
                so_ngay_canh_bao: 60,
                mau_sac: '#059669',
              });
              setOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Thêm loại GCN
          </Button>
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mã loại</TableHead>
            <TableHead>Tên loại Giấy chứng nhận</TableHead>
            <TableHead>Nhóm</TableHead>
            <TableHead className="text-center">Cảnh báo trước</TableHead>
            <TableHead className="text-center">Số GCN</TableHead>
            {canGcnCoQuan && <TableHead className="w-24 text-right">Thao tác</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={6}><Skeleton className="h-9 w-full" /></TableCell>
              </TableRow>
            ))
          ) : list.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-10 text-center text-xs text-slate-400">
                Chưa có loại Giấy chứng nhận nào
              </TableCell>
            </TableRow>
          ) : (
            list.map((r) => (
              <TableRow key={r.id}>
                <TableCell><Badge variant="outline" className="font-mono">{r.ma_loai}</Badge></TableCell>
                <TableCell className="font-medium text-slate-800">{r.ten_loai}</TableCell>
                <TableCell>
                  {(() => {
                    const nhomMeta = NHOM_GCN_META[r.nhom] || {
                      label: r.nhom,
                      variant: 'secondary' as const,
                    };
                    return <Badge variant={nhomMeta.variant}>{nhomMeta.label}</Badge>;
                  })()}
                </TableCell>
                <TableCell className="text-center text-xs tabular-nums">{r.so_ngay_canh_bao} ngày</TableCell>
                <TableCell className="text-center font-semibold tabular-nums">
                  {r._count?.giay_chung_nhan ?? 0}
                </TableCell>
                {canGcnCoQuan && (
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Sửa loại GCN"
                        title="Chỉnh sửa"
                        onClick={() => {
                          setEditing(r);
                          setForm({
                            ma_loai: r.ma_loai,
                            ten_loai: r.ten_loai,
                            nhom: r.nhom,
                            so_ngay_canh_bao: r.so_ngay_canh_bao,
                            mau_sac: r.mau_sac || '#059669',
                          });
                          setOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Xóa loại GCN"
                        title="Xóa"
                        className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                        onClick={async () => {
                          if (!window.confirm('Xóa loại GCN này?')) return;
                          try {
                            await gcnService.deleteLoai(r.id);
                            toast.success('Đã xóa loại GCN');
                            loadData();
                          } catch (err: any) {
                            toast.error(err?.response?.data?.message || 'Không thể xóa');
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Sửa loại GCN' : 'Thêm loại GCN mới'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave}>
            <div className="px-6 py-4 space-y-3">
              <div>
                <Label>Mã loại *</Label>
                <Input
                  required
                  placeholder="VD: ISO_9001"
                  value={form.ma_loai}
                  onChange={(e) => setForm((p) => ({ ...p, ma_loai: e.target.value }))}
                />
              </div>
              <div>
                <Label>Tên loại GCN *</Label>
                <Input
                  required
                  placeholder="VD: ISO 9001:2015"
                  value={form.ten_loai}
                  onChange={(e) => setForm((p) => ({ ...p, ten_loai: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Nhóm</Label>
                  <SelectField
                    value={form.nhom}
                    onChange={(e) => setForm((p) => ({ ...p, nhom: e.target.value }))}
                  >
                    <option value="PHAP_LY">Pháp lý</option>
                    <option value="GMP_GDP">GMP / GDP</option>
                    <option value="ISO">ISO</option>
                    <option value="SAN_XUAT_CONG_BO">Sản xuất / Công bố</option>
                  </SelectField>
                </div>
                <div>
                  <Label>Cảnh báo trước (ngày)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={365}
                    value={form.so_ngay_canh_bao}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, so_ngay_canh_bao: Number(e.target.value) }))
                    }
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
              <Button type="submit">Lưu</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
