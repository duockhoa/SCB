'use client';

import { useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';
import {
  Calendar,
  Eye,
  FileText,
  FolderOpen,
  History,
  Inbox,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import type {
  CustomFieldConfig,
  HoSoChung,
  LoaiTaiLieu,
  NhomTaiLieu,
  TaiLieuHoSo,
} from '@/types/ho-so.type';
import { uploadFile, axiosInstance } from '@/services/api';
import {
  useUpdateHoSo,
  useAddTaiLieu,
  useUpdateTaiLieu,
  useReplaceTaiLieu,
  useDeleteTaiLieu,
} from '@/hooks/queries/useHoSo';
import { useNhomTaiLieuList } from '@/hooks/queries/useDanhMuc';
import { usePermissions } from '@/hooks/usePermissions';
import {
  getCustomFields,
  getFieldLabel,
  getLoaiHoSoColorClass,
  isFileFieldKey,
  stripVietnameseAccents,
  toMaLoaiCode,
} from '@/utils/loai-ho-so';
import UploadOrLinkInput from '../common/UploadOrLinkInput';
import SoftDeleteDialog from '../common/SoftDeleteDialog';
import DynamicFieldsForm from './forms/DynamicFieldsForm';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, SelectField, Textarea } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const BUILTIN_FIELD_TO_DOC_TYPE_ALIASES: Record<string, string[]> = {
  tieu_chuan_co_so_url: ['TCCS', 'TIEU_CHUAN_CO_SO'],
  cong_van_cap_url: ['CONG_VAN', 'CONG_VAN_CAP'],
  phieu_cong_bo_url: ['PHIEU_CONG_BO'],
  nhan_url: ['NHAN', 'NHAN_SAN_PHAM', 'MAU_NHAN'],
  nhan_san_pham_url: ['NHAN', 'NHAN_SAN_PHAM', 'MAU_NHAN'],
  hdsd_url: ['HDSD', 'HUONG_DAN_SU_DUNG'],
  huong_dan_su_dung_url: ['HDSD', 'HUONG_DAN_SU_DUNG'],
  quang_cao_url: ['QUANG_CAO', 'XN_QUANG_CAO', 'XAC_NHAN_QUANG_CAO'],
  xn_quang_cao_url: ['QUANG_CAO', 'XN_QUANG_CAO', 'XAC_NHAN_QUANG_CAO'],
  phieu_tiep_nhan_url: ['PHIEU_TIEP_NHAN'],
  tai_lieu_mo_ta_kt_url: ['TAI_LIEU_MO_TA_KT', 'TAI_LIEU_MO_TA_KY_THUAT'],
  quyet_dinh_cap_sdk_url: ['QUYET_DINH_CAP_SDK', 'QD_CAP_SDK'],
  ke_khai_gia_url: ['KE_KHAI_GIA'],
  ban_tu_cong_bo_url: ['BAN_TU_CONG_BO'],
  ho_so_luu_url: ['HO_SO_LUU', 'THU_MUC_HO_SO_LUU_TRU'],
  tai_lieu_quy_dinh_url: ['TAI_LIEU_QUY_DINH', 'VAN_BAN_QUY_DINH_TAM_THOI'],
};

interface Props {
  hoSo: HoSoChung;
  thongTinRieng: Record<string, unknown> | null;
}

interface BuiltInDocItem {
  id: string;
  ten_tai_lieu: string;
  field_key: string;
  is_chung: boolean;
  url: string;
  raw_url: string;
}

interface DynamicDocItem {
  id: number;
  real_id: number;
  ten_tai_lieu: string;
  loai_tai_lieu_id: number;
  loai_tai_lieu?: LoaiTaiLieu | null;
  ma_nhom: string;
  url: string;
  raw_url: string;
  ghi_chu?: string | null;
  so_phien_ban: number;
  tai_lieu_hien_hanh: boolean;
  ngay_tai_len?: string;
  ngay_hieu_luc?: string | null;
  ngay_het_hieu_luc?: string | null;
  du_lieu_dac_thu?: Record<string, unknown> | null;
}

interface DocFormState {
  loai_tai_lieu_id: string;
  ten_tai_lieu: string;
  ngay_hieu_luc: string;
  ngay_het_hieu_luc: string;
  ghi_chu: string;
  duong_dan_url: string;
  du_lieu_dac_thu: Record<string, unknown>;
}

const EMPTY_FORM: DocFormState = {
  loai_tai_lieu_id: '',
  ten_tai_lieu: '',
  ngay_hieu_luc: '',
  ngay_het_hieu_luc: '',
  ghi_chu: '',
  duong_dan_url: '',
  du_lieu_dac_thu: {},
};

function getFullUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const cleanUrl = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (cleanBase.endsWith('/api') && cleanUrl.startsWith('/api/')) {
    return `${cleanBase.slice(0, -4)}${cleanUrl}`;
  }
  return `${cleanBase}${cleanUrl}`;
}

function isLinkValue(val: unknown, field?: CustomFieldConfig): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return (
    field?.type === 'file' ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/upload/') ||
    trimmed.startsWith('/api/upload')
  );
}

function normalizeMatchText(value: string): string {
  return stripVietnameseAccents(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeComparableUrl(url: string): string {
  return getFullUrl(url).trim().replace(/\/+$/, '').toLowerCase();
}

function matchBuiltInFieldToDocType<T extends LoaiTaiLieu>(
  fieldKey: string,
  label: string,
  types: T[],
): T | undefined {
  if (types.length === 0) return undefined;

  const aliases = BUILTIN_FIELD_TO_DOC_TYPE_ALIASES[fieldKey] || [];
  const derivedCode = toMaLoaiCode(fieldKey.replace(/_url$/i, ''));
  const candidateCodes = [...aliases, ...(derivedCode ? [derivedCode] : [])];

  for (const code of candidateCodes) {
    const matched = types.find((lt) => lt.ma_loai_tai_lieu === code);
    if (matched) return matched;
  }

  const normalizedLabel = normalizeMatchText(label);
  if (normalizedLabel) {
    return types.find((lt) => normalizeMatchText(lt.ten_loai_tai_lieu) === normalizedLabel);
  }
  return undefined;
}

function formatDateDisplay(val: unknown): string {
  if (!val) return '';
  const d = dayjs(val as string | number | Date);
  return d.isValid() ? d.format('DD/MM/YYYY') : String(val);
}

function toInputDate(val?: string | null): string {
  if (!val) return '';
  const d = dayjs(val);
  return d.isValid() ? d.format('YYYY-MM-DD') : '';
}

function serializeDynamicDocValues(
  raw: Record<string, unknown> | undefined,
  fields: CustomFieldConfig[],
): Record<string, unknown> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const dateKeys = new Set(fields.filter((f) => f.type === 'date').map((f) => f.key));
  const result: Record<string, unknown> = {};

  for (const [k, v] of Object.entries(raw)) {
    if (v === undefined || v === null || v === '') continue;
    if (dateKeys.has(k) && dayjs(String(v)).isValid()) {
      result[k] = dayjs(String(v)).format('YYYY-MM-DD');
    } else {
      result[k] = v;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function hydrateDynamicDocValues(
  raw: Record<string, unknown> | null | undefined,
  fields: CustomFieldConfig[],
): Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return {};
  const dateKeys = new Set(fields.filter((f) => f.type === 'date').map((f) => f.key));
  const result: Record<string, unknown> = { ...raw };

  for (const key of dateKeys) {
    const val = result[key];
    if (val) {
      const parsed = dayjs(val as string | number | Date);
      if (parsed.isValid()) result[key] = parsed.format('YYYY-MM-DD');
    }
  }
  return result;
}

export default function HoSoTaiLieuTab({ hoSo, thongTinRieng }: Props) {
  const { mutate: updateHoSo } = useUpdateHoSo();
  const { mutateAsync: addTaiLieu, isPending: addingTaiLieu } = useAddTaiLieu();
  const { mutateAsync: updateTaiLieu, isPending: updatingTaiLieu } = useUpdateTaiLieu();
  const { mutateAsync: replaceTaiLieu, isPending: replacingTaiLieu } = useReplaceTaiLieu();
  const { mutate: deleteTaiLieu } = useDeleteTaiLieu();
  const { canUpdate, hasTaiLieuGroupPermission } = usePermissions();

  const { data: nhomRes } = useNhomTaiLieuList({ loaiHoSoId: hoSo.loai_ho_so_id });
  const nhomList: NhomTaiLieu[] = useMemo(
    () => (Array.isArray(nhomRes?.data) ? nhomRes.data : []),
    [nhomRes?.data],
  );

  const queryClient = useQueryClient();
  const [uploadingId, setUploadingId] = useState<string | number | null>(null);
  const [viewingId, setViewingId] = useState<string | number | null>(null);
  const [activeGroupTab, setActiveGroupTab] = useState<string | undefined>(undefined);
  const [showHistoryMap, setShowHistoryMap] = useState<Record<number, boolean>>({});
  const [deletingDoc, setDeletingDoc] = useState<DynamicDocItem | null>(null);

  const [docModalMode, setDocModalMode] = useState<'create' | 'edit' | 'replace' | null>(null);
  const [activeDocRecord, setActiveDocRecord] = useState<DynamicDocItem | null>(null);
  const [formState, setFormState] = useState<DocFormState>(EMPTY_FORM);

  // Hidden file input for built-in doc replacement
  const builtInFileInputRef = useRef<HTMLInputElement>(null);
  const builtInTargetRef = useRef<BuiltInDocItem | null>(null);

  const visibleGroups = useMemo(
    () => nhomList.filter((g) => hasTaiLieuGroupPermission(g.ma_nhom, 'VIEW')),
    [nhomList, hasTaiLieuGroupPermission],
  );

  const allActiveTypes = useMemo(() => {
    const list: Array<LoaiTaiLieu & { parentNhomCode: string; parentNhomName: string }> = [];
    for (const g of nhomList) {
      for (const lt of g.loai_tai_lieu || []) {
        list.push({
          ...lt,
          parentNhomCode: g.ma_nhom,
          parentNhomName: g.ten_nhom,
        });
      }
    }
    return list;
  }, [nhomList]);

  const uploadableTypes = useMemo(
    () => allActiveTypes.filter((t) => hasTaiLieuGroupPermission(t.parentNhomCode, 'UPLOAD')),
    [allActiveTypes, hasTaiLieuGroupPermission],
  );

  const modalLoaiTaiLieuOptions = useMemo(() => {
    const allowedList = allActiveTypes.filter((item) => {
      if (docModalMode === 'replace') {
        return hasTaiLieuGroupPermission(item.parentNhomCode, 'REPLACE');
      }
      if (docModalMode === 'edit') {
        return (
          hasTaiLieuGroupPermission(item.parentNhomCode, 'UPLOAD') ||
          hasTaiLieuGroupPermission(item.parentNhomCode, 'REPLACE')
        );
      }
      return hasTaiLieuGroupPermission(item.parentNhomCode, 'UPLOAD');
    });

    if (
      activeDocRecord?.loai_tai_lieu &&
      !allowedList.some((item) => item.id === activeDocRecord.loai_tai_lieu?.id)
    ) {
      return [
        ...allowedList,
        {
          ...activeDocRecord.loai_tai_lieu,
          parentNhomCode: activeDocRecord.ma_nhom,
          parentNhomName:
            activeDocRecord.loai_tai_lieu.nhom_tai_lieu?.ten_nhom || activeDocRecord.ma_nhom,
        },
      ];
    }
    return allowedList;
  }, [allActiveTypes, activeDocRecord, docModalMode, hasTaiLieuGroupPermission]);

  const selectedLoaiTaiLieu = useMemo(() => {
    const numId = Number(formState.loai_tai_lieu_id);
    return modalLoaiTaiLieuOptions.find((item) => item.id === numId) || null;
  }, [modalLoaiTaiLieuOptions, formState.loai_tai_lieu_id]);

  const selectedCustomFields = useMemo(
    () => getCustomFields(selectedLoaiTaiLieu),
    [selectedLoaiTaiLieu],
  );

  const builtInChungItems: BuiltInDocItem[] = useMemo(() => {
    const items: BuiltInDocItem[] = [];
    if (hoSo.ho_so_luu_url) {
      items.push({
        id: 'builtin-chung-ho_so_luu_url',
        ten_tai_lieu: 'Thư mục Hồ sơ lưu trữ',
        field_key: 'ho_so_luu_url',
        is_chung: true,
        url: getFullUrl(hoSo.ho_so_luu_url),
        raw_url: hoSo.ho_so_luu_url,
      });
    }
    if (hoSo.tai_lieu_quy_dinh_url) {
      items.push({
        id: 'builtin-chung-tai_lieu_quy_dinh_url',
        ten_tai_lieu: 'Văn bản quy định tạm thời',
        field_key: 'tai_lieu_quy_dinh_url',
        is_chung: true,
        url: getFullUrl(hoSo.tai_lieu_quy_dinh_url),
        raw_url: hoSo.tai_lieu_quy_dinh_url,
      });
    }
    return items;
  }, [hoSo.ho_so_luu_url, hoSo.tai_lieu_quy_dinh_url]);

  const builtInDacThuItems: BuiltInDocItem[] = useMemo(() => {
    if (!thongTinRieng) return [];
    const items: BuiltInDocItem[] = [];
    Object.keys(thongTinRieng).forEach((key) => {
      const val = thongTinRieng[key];
      if (
        key !== 'id' &&
        key !== 'ho_so_chung_id' &&
        typeof val === 'string' &&
        val.trim() !== '' &&
        (isFileFieldKey(key, hoSo.loai_ho_so) || isLinkValue(val))
      ) {
        items.push({
          id: `builtin-dacthu-${key}`,
          ten_tai_lieu: getFieldLabel(key, hoSo.loai_ho_so),
          field_key: key,
          is_chung: false,
          url: getFullUrl(val),
          raw_url: val.trim(),
        });
      }
    });
    return items;
  }, [thongTinRieng, hoSo.loai_ho_so]);

  const { syncedBuiltInsByLoaiId, unmatchedBuiltInChung, unmatchedBuiltInDacThu } = useMemo(() => {
    const byLoaiId = new Map<number, BuiltInDocItem[]>();
    const unmatchedChung: BuiltInDocItem[] = [];
    const unmatchedDacThu: BuiltInDocItem[] = [];

    for (const item of [...builtInChungItems, ...builtInDacThuItems]) {
      const matchedLoai = matchBuiltInFieldToDocType(
        item.field_key,
        item.ten_tai_lieu,
        allActiveTypes,
      );
      if (matchedLoai) {
        const list = byLoaiId.get(matchedLoai.id) || [];
        list.push(item);
        byLoaiId.set(matchedLoai.id, list);
      } else if (item.is_chung) {
        unmatchedChung.push(item);
      } else {
        unmatchedDacThu.push(item);
      }
    }

    return {
      syncedBuiltInsByLoaiId: byLoaiId,
      unmatchedBuiltInChung: unmatchedChung,
      unmatchedBuiltInDacThu: unmatchedDacThu,
    };
  }, [builtInChungItems, builtInDacThuItems, allActiveTypes]);

  const dynamicDocs: DynamicDocItem[] = useMemo(() => {
    if (!hoSo.tai_lieu || hoSo.tai_lieu.length === 0) return [];
    const list: DynamicDocItem[] = [];
    for (const tl of hoSo.tai_lieu as TaiLieuHoSo[]) {
      const maNhom = tl.loai_tai_lieu?.nhom_tai_lieu?.ma_nhom || 'TAI_LIEU_CHUNG';
      if (!hasTaiLieuGroupPermission(maNhom, 'VIEW')) continue;
      list.push({
        id: tl.id,
        real_id: tl.id,
        ten_tai_lieu: tl.ten_tai_lieu,
        loai_tai_lieu_id: tl.loai_tai_lieu_id,
        loai_tai_lieu: tl.loai_tai_lieu || null,
        ma_nhom: maNhom,
        url: getFullUrl(tl.duong_dan_url),
        raw_url: tl.duong_dan_url,
        ghi_chu: tl.ghi_chu,
        so_phien_ban: tl.so_phien_ban || 1,
        tai_lieu_hien_hanh: tl.tai_lieu_hien_hanh !== false,
        ngay_tai_len: tl.ngay_tai_len,
        ngay_hieu_luc: tl.ngay_hieu_luc,
        ngay_het_hieu_luc: tl.ngay_het_hieu_luc,
        du_lieu_dac_thu: tl.du_lieu_dac_thu || null,
      });
    }
    return list;
  }, [hoSo.tai_lieu, hasTaiLieuGroupPermission]);

  const docsByLoaiId = useMemo(() => {
    const map = new Map<number, DynamicDocItem[]>();
    for (const doc of dynamicDocs) {
      const arr = map.get(doc.loai_tai_lieu_id) || [];
      arr.push(doc);
      map.set(doc.loai_tai_lieu_id, arr);
    }
    return map;
  }, [dynamicDocs]);

  const orphanDocs = useMemo(() => {
    const knownTypeIds = new Set<number>();
    for (const g of visibleGroups) {
      for (const lt of g.loai_tai_lieu || []) {
        knownTypeIds.add(lt.id);
      }
    }
    return dynamicDocs.filter((doc) => !knownTypeIds.has(doc.loai_tai_lieu_id));
  }, [dynamicDocs, visibleGroups]);

  const handleOpenCreateModal = (presetLoai?: LoaiTaiLieu) => {
    setActiveDocRecord(null);
    setDocModalMode('create');
    const defaultLoai = presetLoai || uploadableTypes[0];
    setFormState({
      ...EMPTY_FORM,
      loai_tai_lieu_id: defaultLoai ? String(defaultLoai.id) : '',
      ten_tai_lieu: presetLoai ? presetLoai.ten_loai_tai_lieu : '',
    });
  };

  const handleOpenEditModal = (record: DynamicDocItem) => {
    setActiveDocRecord(record);
    setDocModalMode('edit');
    const fields = getCustomFields(record.loai_tai_lieu);
    setFormState({
      loai_tai_lieu_id: String(record.loai_tai_lieu_id),
      ten_tai_lieu: record.ten_tai_lieu || '',
      ngay_hieu_luc: toInputDate(record.ngay_hieu_luc),
      ngay_het_hieu_luc: toInputDate(record.ngay_het_hieu_luc),
      ghi_chu: record.ghi_chu || '',
      duong_dan_url: record.raw_url || '',
      du_lieu_dac_thu: hydrateDynamicDocValues(record.du_lieu_dac_thu, fields),
    });
  };

  const handleOpenReplaceModal = (record: DynamicDocItem) => {
    setActiveDocRecord(record);
    setDocModalMode('replace');
    const fields = getCustomFields(record.loai_tai_lieu);
    setFormState({
      loai_tai_lieu_id: String(record.loai_tai_lieu_id),
      ten_tai_lieu: record.ten_tai_lieu || '',
      ngay_hieu_luc: dayjs().format('YYYY-MM-DD'),
      ngay_het_hieu_luc: toInputDate(record.ngay_het_hieu_luc),
      ghi_chu: `Bản thay thế cho phiên bản v${record.so_phien_ban || 1}`,
      duong_dan_url: '',
      du_lieu_dac_thu: hydrateDynamicDocValues(record.du_lieu_dac_thu, fields),
    });
  };

  const handleCloseModal = () => {
    setDocModalMode(null);
    setActiveDocRecord(null);
    setFormState(EMPTY_FORM);
  };

  const handleSubmitDocModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.loai_tai_lieu_id) {
      toast.error('Vui lòng chọn loại tài liệu');
      return;
    }
    if (!formState.ten_tai_lieu.trim()) {
      toast.error('Vui lòng nhập tên tài liệu');
      return;
    }
    if (!formState.duong_dan_url.trim()) {
      toast.error('Vui lòng cung cấp link hoặc file đính kèm');
      return;
    }

    const loaiId = Number(formState.loai_tai_lieu_id);
    const customPayload = serializeDynamicDocValues(
      formState.du_lieu_dac_thu,
      selectedCustomFields,
    );
    const ngayHieuLuc = formState.ngay_hieu_luc || undefined;
    const ngayHetHieuLuc = formState.ngay_het_hieu_luc || undefined;

    try {
      if (docModalMode === 'create') {
        await addTaiLieu({
          id: hoSo.id,
          data: {
            loai_tai_lieu_id: loaiId,
            ten_tai_lieu: formState.ten_tai_lieu.trim(),
            duong_dan_url: formState.duong_dan_url.trim(),
            ngay_hieu_luc: ngayHieuLuc,
            ngay_het_hieu_luc: ngayHetHieuLuc,
            ghi_chu: formState.ghi_chu.trim() || undefined,
            du_lieu_dac_thu: customPayload,
          },
        });
        toast.success('Tải lên tài liệu thành công!');
      } else if (docModalMode === 'edit' && activeDocRecord?.real_id) {
        await updateTaiLieu({
          id: hoSo.id,
          taiLieuId: activeDocRecord.real_id,
          data: {
            loai_tai_lieu_id: loaiId,
            ten_tai_lieu: formState.ten_tai_lieu.trim(),
            duong_dan_url: formState.duong_dan_url.trim(),
            ngay_hieu_luc: ngayHieuLuc ?? null,
            ngay_het_hieu_luc: ngayHetHieuLuc ?? null,
            ghi_chu: formState.ghi_chu.trim() || null,
            du_lieu_dac_thu: customPayload ?? null,
          },
        });
        toast.success('Cập nhật thông tin tài liệu thành công!');
      } else if (docModalMode === 'replace' && activeDocRecord?.real_id) {
        await replaceTaiLieu({
          id: hoSo.id,
          taiLieuId: activeDocRecord.real_id,
          data: {
            loai_tai_lieu_id: loaiId,
            ten_tai_lieu: formState.ten_tai_lieu.trim(),
            duong_dan_url: formState.duong_dan_url.trim(),
            ngay_hieu_luc: ngayHieuLuc ?? null,
            ngay_het_hieu_luc: ngayHetHieuLuc ?? null,
            ghi_chu: formState.ghi_chu.trim() || null,
            du_lieu_dac_thu: customPayload ?? null,
          },
        });
        toast.success(
          `Đã thay thế tài liệu thành công (Tạo phiên bản v${(activeDocRecord.so_phien_ban || 1) + 1})!`,
        );
      }
      handleCloseModal();
    } catch (error: unknown) {
      const apiMsg = (error as { response?: { data?: { message?: string | string[] } } })
        ?.response?.data?.message;
      toast.error(Array.isArray(apiMsg) ? apiMsg.join(', ') : apiMsg || 'Lỗi khi lưu tài liệu');
    }
  };

  const handleUploadReplaceBuiltIn = async (file: File, item: BuiltInDocItem) => {
    if (file.size / 1024 / 1024 >= 50) {
      toast.error('File phải nhỏ hơn 50MB!');
      return;
    }
    setUploadingId(item.id);
    try {
      const response = await uploadFile(file);
      if (response && response.url) {
        const updateData: Record<string, unknown> = item.is_chung
          ? { [item.field_key]: response.url }
          : {
              thong_tin_rieng: {
                ...(thongTinRieng || {}),
                [item.field_key]: response.url,
              },
            };

        updateHoSo(
          { id: hoSo.id, data: updateData },
          {
            onSuccess: () => {
              toast.success('Tải và thay thế file thành công!');
              queryClient.invalidateQueries({ queryKey: ['HOSO_DETAIL'] });
            },
            onError: () => {
              toast.error('Lỗi khi cập nhật hồ sơ');
            },
          },
        );
      }
    } catch {
      toast.error('Lỗi khi tải file lên thay thế');
    } finally {
      setUploadingId(null);
    }
  };

  const confirmDeleteDocument = (reason: string) => {
    if (!deletingDoc) return;
    deleteTaiLieu(
      { id: hoSo.id, taiLieuId: deletingDoc.real_id, reason },
      {
        onSuccess: () => {
          toast.success('Đã xóa tài liệu đính kèm');
          setDeletingDoc(null);
        },
        onError: (err: any) =>
          toast.error(err?.response?.data?.message || 'Lỗi khi xóa tài liệu'),
      },
    );
  };

  const handleViewFile = async (url: string, rowId: string | number) => {
    const apiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const resolvedApiBase =
      typeof window !== 'undefined'
        ? new URL(apiUrl, window.location.origin).href.replace(/\/+$/, '')
        : apiUrl;

    if (
      url &&
      (url.startsWith('http://') || url.startsWith('https://')) &&
      !url.startsWith(resolvedApiBase)
    ) {
      window.open(url, '_blank');
      return;
    }

    const requestUrl =
      apiUrl.startsWith('/') && url.startsWith(`${apiUrl}/`)
        ? url.slice(apiUrl.length)
        : url;

    setViewingId(rowId);
    try {
      const response = await axiosInstance.get(requestUrl, {
        responseType: 'blob',
      });
      const fileUrl = window.URL.createObjectURL(response as unknown as Blob);
      window.open(fileUrl, '_blank');
    } catch {
      toast.error('Lỗi khi mở tài liệu hoặc file không tồn tại');
    } finally {
      setViewingId(null);
    }
  };

  const renderBuiltInDocRow = (
    bItem: BuiltInDocItem,
    maNhom: string,
    isSyncedToType = false,
  ) => {
    const canViewBuiltIn = hasTaiLieuGroupPermission(maNhom, 'VIEW');
    const canReplaceBuiltIn = hasTaiLieuGroupPermission(maNhom, 'REPLACE');

    return (
      <div
        key={bItem.id}
        className={`border rounded-lg p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
          isSyncedToType
            ? 'border-sky-100 bg-sky-50/30'
            : 'border-slate-200 bg-slate-50/50 p-3'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            {isSyncedToType ? (
              <>
                <Badge variant="info" className="text-[11px]">
                  Đồng bộ từ hồ sơ
                </Badge>
                <span className="font-medium text-sm text-slate-800 break-words">
                  {bItem.ten_tai_lieu}
                </span>
              </>
            ) : (
              <>
                <Badge variant="info" className="text-xs font-medium">
                  {bItem.ten_tai_lieu}
                </Badge>
                <Badge variant="outline" className="text-[11px]">
                  Trường hệ thống
                </Badge>
              </>
            )}
          </div>
          <div className="text-xs text-slate-500 mt-1 truncate max-w-xl" title={bItem.raw_url}>
            {bItem.raw_url}
          </div>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
          {canViewBuiltIn && (
            <Button
              variant="outline"
              size="sm"
              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 h-7 text-xs"
              disabled={viewingId === bItem.id}
              onClick={() => handleViewFile(bItem.url, bItem.id)}
            >
              {viewingId === bItem.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              Mở xem
            </Button>
          )}
          {canUpdate && canReplaceBuiltIn && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              disabled={uploadingId === bItem.id}
              onClick={() => {
                builtInTargetRef.current = bItem;
                builtInFileInputRef.current?.click();
              }}
            >
              {uploadingId === bItem.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Thay thế file
            </Button>
          )}
        </div>
      </div>
    );
  };

  const renderDynamicDocDetails = (doc: DynamicDocItem, maNhom: string) => {
    const canViewDoc = hasTaiLieuGroupPermission(maNhom, 'VIEW');
    const canEditDoc =
      hasTaiLieuGroupPermission(maNhom, 'UPLOAD') || hasTaiLieuGroupPermission(maNhom, 'REPLACE');
    const canReplaceDoc = hasTaiLieuGroupPermission(maNhom, 'REPLACE');
    const canDeleteDoc = hasTaiLieuGroupPermission(maNhom, 'DELETE');
    const fields = getCustomFields(doc.loai_tai_lieu);

    return (
      <div
        key={doc.id}
        className={`flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-2.5 rounded-lg border ${
          doc.tai_lieu_hien_hanh
            ? 'bg-white border-slate-200'
            : 'bg-slate-50/70 border-dashed border-slate-200 opacity-85'
        }`}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            {doc.tai_lieu_hien_hanh ? (
              <Badge variant="success" className="text-[11px]">
                Hiện hành • v{doc.so_phien_ban}
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[11px]">
                Bản cũ • v{doc.so_phien_ban}
              </Badge>
            )}
            <span className="font-medium text-sm text-slate-800 break-words">
              {doc.ten_tai_lieu}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            {(doc.ngay_hieu_luc || doc.ngay_het_hieu_luc) && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {doc.ngay_hieu_luc ? `HL: ${formatDateDisplay(doc.ngay_hieu_luc)}` : ''}
                {doc.ngay_hieu_luc && doc.ngay_het_hieu_luc ? ' • ' : ''}
                {doc.ngay_het_hieu_luc ? (
                  <span className="text-amber-600">
                    HH: {formatDateDisplay(doc.ngay_het_hieu_luc)}
                  </span>
                ) : null}
              </span>
            )}
            {doc.ngay_tai_len && (
              <span>Tải lên: {dayjs(doc.ngay_tai_len).format('DD/MM/YYYY HH:mm')}</span>
            )}
            {doc.ghi_chu && <span className="text-slate-400 italic">Ghi chú: {doc.ghi_chu}</span>}
          </div>

          {doc.du_lieu_dac_thu && Object.keys(doc.du_lieu_dac_thu).length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {Object.entries(doc.du_lieu_dac_thu).map(([key, value]) => {
                if (value === undefined || value === null || value === '') return null;
                const fieldCfg = fields.find((f) => f.key === key);
                const label = fieldCfg?.label || key;
                if (isLinkValue(value, fieldCfg)) {
                  const full = getFullUrl(String(value));
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleViewFile(full, `${doc.id}-${key}`)}
                      className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline cursor-pointer"
                    >
                      <Link2 className="h-3 w-3" />
                      {label}
                    </button>
                  );
                }
                const display =
                  fieldCfg?.type === 'date' ? formatDateDisplay(value) : String(value);
                return (
                  <Badge key={key} variant="outline" className="text-[11px]">
                    {label}: {display}
                  </Badge>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
          {canViewDoc && (
            <Button
              variant="outline"
              size="sm"
              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 h-7 text-xs"
              disabled={viewingId === doc.id}
              onClick={() => handleViewFile(doc.url, doc.id)}
            >
              {viewingId === doc.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              Mở xem
            </Button>
          )}
          {canEditDoc && doc.tai_lieu_hien_hanh && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => handleOpenEditModal(doc)}
            >
              <Pencil className="h-3 w-3" />
              Sửa
            </Button>
          )}
          {canReplaceDoc && doc.tai_lieu_hien_hanh && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => handleOpenReplaceModal(doc)}
            >
              <Upload className="h-3 w-3" />
              Thay thế
            </Button>
          )}
          {canDeleteDoc && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-red-500 hover:bg-red-50 hover:text-red-600"
              onClick={() => setDeletingDoc(doc)}
              title="Xóa tài liệu"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    );
  };

  const groupTabItems = useMemo(() => {
    const getDeduplicatedSyncedBuiltIns = (loaiId: number, activeDocs: DynamicDocItem[]) => {
      const candidates = syncedBuiltInsByLoaiId.get(loaiId) || [];
      if (candidates.length === 0) return [];
      const existingUrls = new Set(activeDocs.map((d) => normalizeComparableUrl(d.raw_url)));
      return candidates.filter((item) => !existingUrls.has(normalizeComparableUrl(item.raw_url)));
    };

    const items = visibleGroups.map((group) => {
      const typesInGroup = group.loai_tai_lieu || [];
      const canUploadGroup = hasTaiLieuGroupPermission(group.ma_nhom, 'UPLOAD');
      const builtInForGroup =
        group.ma_nhom === 'TAI_LIEU_CHUNG'
          ? unmatchedBuiltInChung
          : group.ma_nhom === 'TAI_LIEU_DAC_THU'
            ? unmatchedBuiltInDacThu
            : [];

      const activeCountInTypes = typesInGroup.reduce((sum, loai) => {
        const docs = docsByLoaiId.get(loai.id) || [];
        const activeDocs = docs.filter((d) => d.tai_lieu_hien_hanh);
        const syncedBuiltIns = getDeduplicatedSyncedBuiltIns(loai.id, activeDocs);
        return sum + activeDocs.length + syncedBuiltIns.length;
      }, 0);
      const uploadedCount = builtInForGroup.length + activeCountInTypes;

      return {
        key: group.ma_nhom,
        label: group.ten_nhom,
        count: uploadedCount,
        isOrphan: false,
        content: (
          <div className="space-y-2.5 pt-1">
            {builtInForGroup.map((bItem) => renderBuiltInDocRow(bItem, group.ma_nhom, false))}

            {typesInGroup.length === 0 && builtInForGroup.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                Nhóm này chưa cấu hình loại tài liệu áp dụng cho loại hồ sơ hiện tại.
              </div>
            ) : (
              typesInGroup.map((loai) => {
                const docs = docsByLoaiId.get(loai.id) || [];
                const activeDocs = docs.filter((d) => d.tai_lieu_hien_hanh);
                const oldDocs = docs.filter((d) => !d.tai_lieu_hien_hanh);
                const syncedBuiltIns = getDeduplicatedSyncedBuiltIns(loai.id, activeDocs);
                const totalActive = activeDocs.length + syncedBuiltIns.length;
                const historyExpanded = Boolean(showHistoryMap[loai.id]);

                return (
                  <div
                    key={loai.id}
                    className="border border-slate-200/80 rounded-lg px-3.5 py-2.5 bg-white hover:border-slate-300 transition-colors"
                  >
                    <div
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                        totalActive > 0 || (historyExpanded && oldDocs.length > 0)
                          ? 'pb-2.5 border-b border-slate-100'
                          : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${getLoaiHoSoColorClass(
                              loai.ma_loai_tai_lieu,
                              loai.mau_sac,
                            )}`}
                          >
                            {loai.ten_loai_tai_lieu}
                          </span>
                          {totalActive === 0 ? (
                            <span className="text-xs text-slate-400">Chưa có tệp</span>
                          ) : (
                            <Badge variant="info" className="text-[11px]">
                              {totalActive} tệp hiện hành
                            </Badge>
                          )}
                          {oldDocs.length > 0 && (
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-emerald-700 cursor-pointer border-0 bg-transparent p-0"
                              onClick={() =>
                                setShowHistoryMap((prev) => ({
                                  ...prev,
                                  [loai.id]: !prev[loai.id],
                                }))
                              }
                            >
                              <History className="h-3.5 w-3.5" />
                              {historyExpanded ? 'Ẩn bản cũ' : `${oldDocs.length} bản cũ`}
                            </button>
                          )}
                        </div>
                      </div>

                      {canUploadGroup && (
                        <Button
                          size="xs"
                          variant="outline"
                          className="self-start sm:self-center shrink-0 text-slate-700 hover:border-emerald-300 hover:text-emerald-700 hover:bg-emerald-50/60"
                          onClick={() => handleOpenCreateModal(loai)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {totalActive === 0 ? 'Tải lên' : 'Thêm tệp'}
                        </Button>
                      )}
                    </div>

                    {totalActive > 0 && (
                      <div className="space-y-2 mt-2.5">
                        {activeDocs.map((doc) => renderDynamicDocDetails(doc, group.ma_nhom))}
                        {syncedBuiltIns.map((bItem) =>
                          renderBuiltInDocRow(bItem, group.ma_nhom, true),
                        )}
                      </div>
                    )}

                    {historyExpanded && oldDocs.length > 0 && (
                      <div className="space-y-2 mt-2.5 pt-2.5 border-t border-dashed border-slate-200">
                        <div className="text-[11px] font-medium text-slate-500">
                          Lịch sử phiên bản trước:
                        </div>
                        {oldDocs.map((doc) => renderDynamicDocDetails(doc, group.ma_nhom))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ),
      };
    });

    const hiddenChungBuiltIns =
      !visibleGroups.some((g) => g.ma_nhom === 'TAI_LIEU_CHUNG') &&
      hasTaiLieuGroupPermission('TAI_LIEU_CHUNG', 'VIEW')
        ? unmatchedBuiltInChung.map((item) => ({ item, maNhom: 'TAI_LIEU_CHUNG' }))
        : [];
    const hiddenDacThuBuiltIns =
      !visibleGroups.some((g) => g.ma_nhom === 'TAI_LIEU_DAC_THU') &&
      hasTaiLieuGroupPermission('TAI_LIEU_DAC_THU', 'VIEW')
        ? unmatchedBuiltInDacThu.map((item) => ({ item, maNhom: 'TAI_LIEU_DAC_THU' }))
        : [];
    const fallbackBuiltIns = [...hiddenChungBuiltIns, ...hiddenDacThuBuiltIns];

    if (orphanDocs.length > 0 || fallbackBuiltIns.length > 0) {
      const otherCount = orphanDocs.length + fallbackBuiltIns.length;
      items.push({
        key: '__ORPHAN__',
        label: 'Tài liệu khác',
        count: otherCount,
        isOrphan: true,
        content: (
          <div className="space-y-2 pt-1">
            {fallbackBuiltIns.map(({ item, maNhom }) => renderBuiltInDocRow(item, maNhom, false))}
            {orphanDocs.map((doc) => renderDynamicDocDetails(doc, doc.ma_nhom))}
          </div>
        ),
      });
    }

    return items;
  }, [
    visibleGroups,
    orphanDocs,
    unmatchedBuiltInChung,
    unmatchedBuiltInDacThu,
    syncedBuiltInsByLoaiId,
    docsByLoaiId,
    showHistoryMap,
    hasTaiLieuGroupPermission,
    viewingId,
    uploadingId,
    canUpdate,
  ]);

  const resolvedActiveTab = useMemo(() => {
    if (activeGroupTab && groupTabItems.some((item) => item.key === activeGroupTab)) {
      return activeGroupTab;
    }
    return groupTabItems[0]?.key;
  }, [activeGroupTab, groupTabItems]);

  const activeTabItem = groupTabItems.find((t) => t.key === resolvedActiveTab);
  const isSaving = addingTaiLieu || updatingTaiLieu || replacingTaiLieu;

  return (
    <div className="space-y-3">
      {/* Hidden input for replacing built-in file */}
      <input
        ref={builtInFileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          const target = builtInTargetRef.current;
          e.target.value = '';
          if (file && target) {
            handleUploadReplaceBuiltIn(file, target);
          }
        }}
      />

      {uploadableTypes.length > 0 && (
        <div className="flex justify-end sm:hidden">
          <Button size="sm" onClick={() => handleOpenCreateModal()} className="w-full">
            <Plus className="h-4 w-4" />
            Tải thêm tài liệu
          </Button>
        </div>
      )}

      {groupTabItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-slate-400">
          <Inbox className="h-9 w-9 mb-2 text-slate-300" />
          <span className="text-xs text-center">
            {visibleGroups.length === 0
              ? 'Bạn chưa được cấp quyền xem nhóm tài liệu nào trên hồ sơ này'
              : 'Chưa có nhóm tài liệu phù hợp'}
          </span>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {groupTabItems.map((tab) => {
                const isActive = tab.key === resolvedActiveTab;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveGroupTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-50 text-slate-600 border border-transparent hover:bg-slate-100'
                    }`}
                  >
                    {tab.isOrphan ? (
                      <FileText className="h-3.5 w-3.5" />
                    ) : (
                      <FolderOpen className="h-3.5 w-3.5" />
                    )}
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums ${
                        tab.count > 0
                          ? isActive
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-600 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {uploadableTypes.length > 0 && (
              <div className="hidden sm:block">
                <Button
                  size="sm"
                  onClick={() => {
                    const activeGroup = visibleGroups.find((g) => g.ma_nhom === resolvedActiveTab);
                    const firstUploadableInTab = (activeGroup?.loai_tai_lieu || [])[0];
                    handleOpenCreateModal(
                      hasTaiLieuGroupPermission(activeGroup?.ma_nhom, 'UPLOAD')
                        ? firstUploadableInTab
                        : undefined,
                    );
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tải thêm tài liệu
                </Button>
              </div>
            )}
          </div>

          {activeTabItem?.content}
        </div>
      )}

      {/* MODAL THÊM / SỬA / THAY THẾ TÀI LIỆU ĐÍNH KÈM */}
      <Dialog open={docModalMode !== null} onOpenChange={(v) => !v && handleCloseModal()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {docModalMode === 'create'
                ? 'Tải lên tài liệu đính kèm'
                : docModalMode === 'edit'
                  ? `Chỉnh sửa thông tin tài liệu (v${activeDocRecord?.so_phien_ban || 1})`
                  : `Thay thế tài liệu (Sẽ tạo phiên bản v${(activeDocRecord?.so_phien_ban || 1) + 1})`}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmitDocModal} className="flex flex-col min-h-0 flex-1">
            <div className="px-6 py-4 overflow-y-auto space-y-4 flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Loại tài liệu *</Label>
                <SelectField
                  required
                  value={formState.loai_tai_lieu_id}
                  onChange={(e) => {
                    const val = e.target.value;
                    const picked = modalLoaiTaiLieuOptions.find((t) => String(t.id) === val);
                    setFormState((prev) => ({
                      ...prev,
                      loai_tai_lieu_id: val,
                      du_lieu_dac_thu: {},
                      ten_tai_lieu:
                        docModalMode === 'create' && picked && !prev.ten_tai_lieu
                          ? picked.ten_loai_tai_lieu
                          : prev.ten_tai_lieu,
                    }));
                  }}
                >
                  <option value="">-- Chọn loại tài liệu --</option>
                  {modalLoaiTaiLieuOptions.map((item) => (
                    <option key={item.id} value={String(item.id)}>
                      [{item.parentNhomName}] {item.ten_loai_tai_lieu}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div>
                <Label>Tên tài liệu / Tiêu đề tệp *</Label>
                <Input
                  required
                  placeholder="VD: TCCS số 01/2026..."
                  value={formState.ten_tai_lieu}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, ten_tai_lieu: e.target.value }))
                  }
                />
              </div>

              <div>
                <Label>Ngày hiệu lực</Label>
                <Input
                  type="date"
                  value={formState.ngay_hieu_luc}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, ngay_hieu_luc: e.target.value }))
                  }
                />
              </div>

              <div>
                <Label>Ngày hết hiệu lực</Label>
                <Input
                  type="date"
                  value={formState.ngay_het_hieu_luc}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, ngay_het_hieu_luc: e.target.value }))
                  }
                />
              </div>

              <div className="sm:col-span-2">
                <Label>
                  {docModalMode === 'replace'
                    ? 'Link / File phiên bản mới *'
                    : 'Link / File đính kèm *'}
                </Label>
                <UploadOrLinkInput
                  value={formState.duong_dan_url}
                  onChange={(val) =>
                    setFormState((prev) => ({ ...prev, duong_dan_url: val || '' }))
                  }
                  placeholder="Dán link hoặc tải file lên..."
                />
              </div>

              <div className="sm:col-span-2">
                <Label>Ghi chú</Label>
                <Textarea
                  rows={2}
                  placeholder="Nhập ghi chú thêm nếu có..."
                  value={formState.ghi_chu}
                  onChange={(e) => setFormState((prev) => ({ ...prev, ghi_chu: e.target.value }))}
                />
              </div>
            </div>

            {selectedCustomFields.length > 0 && (
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Thông tin riêng mục &quot;{selectedLoaiTaiLieu?.ten_loai_tai_lieu}&quot;
                </div>
                <DynamicFieldsForm
                  fields={selectedCustomFields}
                  value={formState.du_lieu_dac_thu}
                  onChange={(key, val) =>
                    setFormState((prev) => ({
                      ...prev,
                      du_lieu_dac_thu: { ...prev.du_lieu_dac_thu, [key]: val },
                    }))
                  }
                  fileDividerTitle="Tệp đính kèm bổ sung"
                />
              </div>
            )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseModal}>
                Hủy
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving
                  ? 'Đang lưu...'
                  : docModalMode === 'create'
                    ? 'Tải lên'
                    : docModalMode === 'edit'
                      ? 'Lưu thay đổi'
                      : 'Tạo phiên bản mới'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Soft Delete Document Dialog (ALCOA+) */}
      <SoftDeleteDialog
        open={!!deletingDoc}
        title="Xóa tài liệu đính kèm"
        targetName={deletingDoc?.ten_tai_lieu}
        onClose={() => setDeletingDoc(null)}
        onConfirm={confirmDeleteDocument}
      />
    </div>
  );
}
