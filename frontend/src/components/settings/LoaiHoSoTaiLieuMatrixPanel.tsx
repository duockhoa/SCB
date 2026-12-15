'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Sliders,
  FolderOpen,
  FileText,
  Save,
  Undo2,
  RefreshCw,
  Copy,
  CheckSquare,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useLoaiHoSoList,
  useNhomTaiLieuList,
  useUpdateLoaiHoSoTaiLieuConfig,
} from '@/hooks/queries/useDanhMuc';
import { usePermissions } from '@/hooks/usePermissions';
import type { LoaiHoSo, NhomTaiLieu } from '@/types/ho-so.type';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SelectField } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/table';
import { cn } from '@/lib/utils';

function isEnabledForLoaiHoSo(
  item: { ap_dung_tat_ca?: boolean; loai_ho_so_ids?: number[] },
  loaiHoSoId: number,
): boolean {
  if (item.ap_dung_tat_ca !== false) return true;
  return Array.isArray(item.loai_ho_so_ids) && item.loai_ho_so_ids.includes(loaiHoSoId);
}

function getConfigSetsForLoaiHoSo(groups: NhomTaiLieu[], loaiHoSoId: number) {
  const nhomIds = new Set<number>();
  const loaiIds = new Set<number>();
  for (const g of groups) {
    if (g.trang_thai === false) continue;
    if (isEnabledForLoaiHoSo(g, loaiHoSoId)) nhomIds.add(g.id);
    for (const lt of g.loai_tai_lieu || []) {
      if (lt.trang_thai === false) continue;
      if (isEnabledForLoaiHoSo(lt, loaiHoSoId)) loaiIds.add(lt.id);
    }
  }
  return { nhomIds, loaiIds };
}

function setsEqual(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) return false;
  for (const val of a) if (!b.has(val)) return false;
  return true;
}

export default function LoaiHoSoTaiLieuMatrixPanel() {
  const { canDanhMucUpdate } = usePermissions();

  const { data: loaiHoSoRes, isLoading: loadingLoaiHoSo, refetch: refetchLoaiHoSo } =
    useLoaiHoSoList(true);
  const { data: nhomRes, isLoading: loadingNhom, refetch: refetchNhom } = useNhomTaiLieuList({
    includeInactive: false,
  });

  const loaiHoSoList: LoaiHoSo[] = useMemo(
    () => (Array.isArray(loaiHoSoRes?.data) ? loaiHoSoRes.data : []),
    [loaiHoSoRes?.data],
  );
  const activeGroups: NhomTaiLieu[] = useMemo(
    () => (Array.isArray(nhomRes?.data) ? nhomRes.data : []),
    [nhomRes?.data],
  );

  const { mutateAsync: saveConfig, isPending: saving } = useUpdateLoaiHoSoTaiLieuConfig();

  const [selectedLoaiHoSoId, setSelectedLoaiHoSoId] = useState<number | null>(null);
  const [draftNhomIds, setDraftNhomIds] = useState<Set<number>>(new Set());
  const [draftLoaiIds, setDraftLoaiIds] = useState<Set<number>>(new Set());

  const activeSelectedId = useMemo(() => {
    if (selectedLoaiHoSoId && loaiHoSoList.some((l) => l.id === selectedLoaiHoSoId)) {
      return selectedLoaiHoSoId;
    }
    return loaiHoSoList[0]?.id ?? null;
  }, [selectedLoaiHoSoId, loaiHoSoList]);

  const selectedLoaiHoSo = useMemo(
    () => loaiHoSoList.find((l) => l.id === activeSelectedId) || null,
    [loaiHoSoList, activeSelectedId],
  );

  const serverConfig = useMemo(() => {
    if (!activeSelectedId) return { nhomIds: new Set<number>(), loaiIds: new Set<number>() };
    return getConfigSetsForLoaiHoSo(activeGroups, activeSelectedId);
  }, [activeGroups, activeSelectedId]);

  useEffect(() => {
    setDraftNhomIds(new Set(serverConfig.nhomIds));
    setDraftLoaiIds(new Set(serverConfig.loaiIds));
  }, [serverConfig]);

  const isDirty = useMemo(
    () => !setsEqual(draftNhomIds, serverConfig.nhomIds) || !setsEqual(draftLoaiIds, serverConfig.loaiIds),
    [draftNhomIds, draftLoaiIds, serverConfig],
  );

  const toggleGroup = (group: NhomTaiLieu, enabled: boolean) => {
    const nextNhom = new Set(draftNhomIds);
    const nextLoai = new Set(draftLoaiIds);
    if (enabled) {
      nextNhom.add(group.id);
      (group.loai_tai_lieu || []).forEach((lt) => {
        if (lt.trang_thai !== false) nextLoai.add(lt.id);
      });
    } else {
      nextNhom.delete(group.id);
      (group.loai_tai_lieu || []).forEach((lt) => nextLoai.delete(lt.id));
    }
    setDraftNhomIds(nextNhom);
    setDraftLoaiIds(nextLoai);
  };

  const toggleDocType = (group: NhomTaiLieu, docId: number, checked: boolean) => {
    const nextNhom = new Set(draftNhomIds);
    const nextLoai = new Set(draftLoaiIds);
    if (checked) {
      nextLoai.add(docId);
      nextNhom.add(group.id);
    } else {
      nextLoai.delete(docId);
    }
    setDraftNhomIds(nextNhom);
    setDraftLoaiIds(nextLoai);
  };

  const handleSelectAll = () => {
    const nextNhom = new Set<number>();
    const nextLoai = new Set<number>();
    activeGroups.forEach((g) => {
      nextNhom.add(g.id);
      (g.loai_tai_lieu || []).forEach((lt) => {
        if (lt.trang_thai !== false) nextLoai.add(lt.id);
      });
    });
    setDraftNhomIds(nextNhom);
    setDraftLoaiIds(nextLoai);
  };

  const handleCopyFrom = (sourceId: number) => {
    const cfg = getConfigSetsForLoaiHoSo(activeGroups, sourceId);
    setDraftNhomIds(new Set(cfg.nhomIds));
    setDraftLoaiIds(new Set(cfg.loaiIds));
    toast.info('Đã sao chép cấu hình, bấm Lưu để áp dụng');
  };

  const handleSave = async () => {
    if (!activeSelectedId) return;
    try {
      await saveConfig({
        id: activeSelectedId,
        data: {
          nhom_tai_lieu_ids: Array.from(draftNhomIds),
          loai_tai_lieu_ids: Array.from(draftLoaiIds),
        },
      });
      toast.success(`Đã lưu cấu hình tài liệu cho ${selectedLoaiHoSo?.ten_loai || ''}`);
      refetchNhom();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu cấu hình');
    }
  };

  if (loadingLoaiHoSo || loadingNhom) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Cột trái: Danh sách Loại hồ sơ */}
      <Card className="lg:col-span-4 p-3 space-y-1.5">
        <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Chọn Loại hồ sơ ({loaiHoSoList.length})
        </div>
        {loaiHoSoList.map((loai) => {
          const active = loai.id === activeSelectedId;
          const cfg = getConfigSetsForLoaiHoSo(activeGroups, loai.id);
          return (
            <button
              key={loai.id}
              type="button"
              onClick={() => setSelectedLoaiHoSoId(loai.id)}
              className={cn(
                'w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-all cursor-pointer border',
                active
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-transparent hover:bg-slate-50 text-slate-700',
              )}
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{loai.ten_loai}</div>
                <div className="text-[10px] font-mono text-slate-400">{loai.ma_loai}</div>
              </div>
              <Badge variant="secondary" className="tabular-nums shrink-0 text-[10px]">
                {cfg.loaiIds.size} TL
              </Badge>
            </button>
          );
        })}
      </Card>

      {/* Cột phải: Cấu hình nhóm & loại tài liệu */}
      <Card className="lg:col-span-8 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-semibold text-slate-900">
              {selectedLoaiHoSo?.ten_loai || 'Chọn loại hồ sơ'}
            </span>
            {isDirty && <Badge variant="warning">Chưa lưu</Badge>}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {canDanhMucUpdate && (
              <>
                <SelectField
                  value=""
                  onChange={(e) => {
                    if (e.target.value) handleCopyFrom(Number(e.target.value));
                  }}
                  className="h-8 text-xs w-44"
                >
                  <option value="">Sao chép từ loại khác...</option>
                  {loaiHoSoList
                    .filter((l) => l.id !== activeSelectedId)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.ten_loai}
                      </option>
                    ))}
                </SelectField>
                <Button size="xs" variant="outline" onClick={handleSelectAll}>
                  <CheckSquare className="h-3.5 w-3.5" /> Chọn hết
                </Button>
                {isDirty && (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      setDraftNhomIds(new Set(serverConfig.nhomIds));
                      setDraftLoaiIds(new Set(serverConfig.loaiIds));
                    }}
                  >
                    <Undo2 className="h-3.5 w-3.5" /> Hoàn tác
                  </Button>
                )}
                <Button size="xs" disabled={!isDirty || saving} onClick={handleSave}>
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Lưu cấu hình
                </Button>
              </>
            )}
            <Button
              size="icon"
              variant="ghost"
              onClick={() => {
                refetchLoaiHoSo();
                refetchNhom();
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          {activeGroups.map((group) => {
            const groupOn = draftNhomIds.has(group.id);
            const activeDocs = (group.loai_tai_lieu || []).filter((d) => d.trang_thai !== false);
            return (
              <div
                key={group.id}
                className={cn(
                  'rounded-xl border overflow-hidden transition-colors',
                  groupOn ? 'border-emerald-200 bg-white' : 'border-slate-200/70 bg-slate-50/50 opacity-75',
                )}
              >
                <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50/80 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <FolderOpen className="h-4 w-4 text-emerald-600" />
                    <span>{group.ten_nhom}</span>
                    <Badge variant="outline" className="font-mono text-[10px] py-0">{group.ma_nhom}</Badge>
                  </div>
                  <Switch
                    disabled={!canDanhMucUpdate}
                    checked={groupOn}
                    onCheckedChange={(v) => toggleGroup(group, v)}
                  />
                </div>
                {activeDocs.length > 0 && (
                  <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeDocs.map((doc) => (
                      <label
                        key={doc.id}
                        className="flex items-center gap-2 rounded-lg border border-slate-100 bg-white px-2.5 py-2 text-xs text-slate-700 cursor-pointer hover:border-emerald-200"
                      >
                        <input
                          type="checkbox"
                          disabled={!canDanhMucUpdate}
                          checked={draftLoaiIds.has(doc.id)}
                          onChange={(e) => toggleDocType(group, doc.id, e.target.checked)}
                          className="h-4 w-4 accent-emerald-600"
                        />
                        <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{doc.ten_loai_tai_lieu}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
