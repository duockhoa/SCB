'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Upload, FileText, Trash2, Loader2, ExternalLink } from 'lucide-react';
import dayjs from 'dayjs';
import { uploadFile } from '@/services/api';
import {
  CoQuanLienHe,
  DmCoSo,
  DmLoaiGcn,
  GiayChungNhan,
  gcnService,
} from '@/services/gcnService';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectField, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  editing: GiayChungNhan | null;
  coSoList: DmCoSo[];
  loaiList: DmLoaiGcn[];
  coQuanList?: CoQuanLienHe[];
  onClose: () => void;
  onSaved: () => void;
}

interface FormState {
  co_so_id: string;
  loai_gcn_ten: string;
  co_quan_ten: string;
  ten_gcn: string;
  so_gcn: string;
  ma_so_gcn: string;
  pham_vi_gcn: string;
  lan_cap: string;
  ngay_cap: string;
  ngay_het_han: string;
  vo_thoi_han: boolean;
  trang_thai: string;
  file_gcn_ten: string;
  file_gcn_url: string;
  file_gcn_sha256: string;
  file_cong_van_ten: string;
  file_cong_van_url: string;
  file_cong_van_sha256: string;
  ngay_danh_gia_tiep_theo: string;
  thang_danh_gia: string;
  ghi_chu_danh_gia: string;
  han_nop_bao_cao: string;
  yeu_cau_bao_cao: string;
  bo_phan_phu_trach: string;
  ghi_chu: string;
}

const EMPTY_FORM: FormState = {
  co_so_id: '',
  loai_gcn_ten: '',
  co_quan_ten: '',
  ten_gcn: '',
  so_gcn: '',
  ma_so_gcn: '',
  pham_vi_gcn: '',
  lan_cap: '',
  ngay_cap: '',
  ngay_het_han: '',
  vo_thoi_han: false,
  trang_thai: 'CON_HIEU_LUC',
  file_gcn_ten: '',
  file_gcn_url: '',
  file_gcn_sha256: '',
  file_cong_van_ten: '',
  file_cong_van_url: '',
  file_cong_van_sha256: '',
  ngay_danh_gia_tiep_theo: '',
  thang_danh_gia: '',
  ghi_chu_danh_gia: '',
  han_nop_bao_cao: '',
  yeu_cau_bao_cao: '',
  bo_phan_phu_trach: '',
  ghi_chu: '',
};

const toIsoInput = (val?: string | null) => (val ? dayjs(val).format('YYYY-MM-DD') : '');

export default function GcnFormModal({
  open,
  editing,
  coSoList,
  loaiList,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'gcn' | 'cv' | null>(null);
  const [dragTarget, setDragTarget] = useState<'gcn' | 'cv' | null>(null);
  const gcnInputRef = useRef<HTMLInputElement>(null);
  const cvInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        co_so_id: String(editing.co_so_id),
        loai_gcn_ten: editing.loai_gcn?.ten_loai || '',
        co_quan_ten: editing.co_quan?.ten_co_quan || '',
        ten_gcn: editing.ten_gcn || '',
        so_gcn: editing.so_gcn || '',
        ma_so_gcn: editing.ma_so_gcn || '',
        pham_vi_gcn: editing.pham_vi_gcn || '',
        lan_cap: editing.lan_cap || '',
        ngay_cap: toIsoInput(editing.ngay_cap),
        ngay_het_han: toIsoInput(editing.ngay_het_han),
        vo_thoi_han: !!editing.vo_thoi_han,
        trang_thai: editing.trang_thai || 'CON_HIEU_LUC',
        file_gcn_ten: editing.file_gcn_ten || '',
        file_gcn_url: editing.file_gcn_url || '',
        file_gcn_sha256: editing.file_gcn_sha256 || '',
        file_cong_van_ten: editing.file_cong_van_ten || '',
        file_cong_van_url: editing.file_cong_van_url || '',
        file_cong_van_sha256: editing.file_cong_van_sha256 || '',
        ngay_danh_gia_tiep_theo: toIsoInput(editing.ngay_danh_gia_tiep_theo),
        thang_danh_gia: editing.thang_danh_gia ? String(editing.thang_danh_gia) : '',
        ghi_chu_danh_gia: editing.ghi_chu_danh_gia || '',
        han_nop_bao_cao: toIsoInput(editing.han_nop_bao_cao),
        yeu_cau_bao_cao: editing.yeu_cau_bao_cao || '',
        bo_phan_phu_trach: editing.bo_phan_phu_trach || '',
        ghi_chu: editing.ghi_chu || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, editing]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleFile = async (file: File | undefined, type: 'gcn' | 'cv') => {
    if (!file) return;
    try {
      setUploading(type);
      const res = await uploadFile(file);
      if (type === 'gcn') {
        setForm((prev) => ({
          ...prev,
          file_gcn_ten: res.originalName || file.name,
          file_gcn_url: res.url,
          file_gcn_sha256: res.sha256 || '',
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          file_cong_van_ten: res.originalName || file.name,
          file_cong_van_url: res.url,
          file_cong_van_sha256: res.sha256 || '',
        }));
      }
      toast.success('Tải file lên thành công');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi khi tải file lên');
    } finally {
      setUploading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.co_so_id || !form.loai_gcn_ten.trim() || !form.ten_gcn.trim()) {
      toast.warning('Vui lòng nhập đầy đủ Cơ sở, Loại GCN và Tên giấy chứng nhận');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        co_so_id: Number(form.co_so_id),
        loai_gcn_ten: form.loai_gcn_ten.trim(),
        co_quan_ten: form.co_quan_ten.trim(),
        ten_gcn: form.ten_gcn.trim(),
        so_gcn: form.so_gcn.trim() || null,
        ma_so_gcn: form.ma_so_gcn.trim() || null,
        pham_vi_gcn: form.pham_vi_gcn.trim() || null,
        lan_cap: form.lan_cap.trim() || null,
        ngay_cap: form.ngay_cap || null,
        ngay_het_han: form.vo_thoi_han ? null : form.ngay_het_han || null,
        vo_thoi_han: form.vo_thoi_han,
        trang_thai: form.trang_thai,
        file_gcn_ten: form.file_gcn_ten || null,
        file_gcn_url: form.file_gcn_url || null,
        file_gcn_sha256: form.file_gcn_sha256 || null,
        file_cong_van_ten: form.file_cong_van_ten || null,
        file_cong_van_url: form.file_cong_van_url || null,
        file_cong_van_sha256: form.file_cong_van_sha256 || null,
        ngay_danh_gia_tiep_theo: form.ngay_danh_gia_tiep_theo || null,
        thang_danh_gia: form.thang_danh_gia ? Number(form.thang_danh_gia) : null,
        ghi_chu_danh_gia: form.ghi_chu_danh_gia.trim() || null,
        han_nop_bao_cao: form.han_nop_bao_cao || null,
        yeu_cau_bao_cao: form.yeu_cau_bao_cao.trim() || null,
        bo_phan_phu_trach: form.bo_phan_phu_trach.trim() || null,
        ghi_chu: form.ghi_chu.trim() || null,
      };

      if (editing) {
        await gcnService.update(editing.id, payload);
        toast.success('Đã cập nhật Giấy chứng nhận');
      } else {
        await gcnService.create(payload);
        toast.success('Đã thêm mới Giấy chứng nhận');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi lưu');
    } finally {
      setSaving(false);
    }
  };

  const renderDropzone = (type: 'gcn' | 'cv', title: string, fileName: string, fileUrl: string) => {
    const isUploading = uploading === type;
    const isDragging = dragTarget === type;
    const inputRef = type === 'gcn' ? gcnInputRef : cvInputRef;

    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragTarget(type);
        }}
        onDragLeave={() => setDragTarget(null)}
        onDrop={(e) => {
          e.preventDefault();
          setDragTarget(null);
          handleFile(e.dataTransfer.files?.[0], type);
        }}
        className={cn(
          'rounded-xl border border-dashed p-3.5 transition-colors',
          isDragging ? 'border-emerald-500 bg-emerald-50/70' : 'border-slate-300 bg-slate-50/60',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0], type);
            e.target.value = '';
          }}
        />
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold text-slate-700">{title}</span>
          <div className="flex items-center gap-1.5">
            <Button
              size="xs"
              variant="outline"
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {fileUrl ? 'Thay file' : 'Chọn file'}
            </Button>
            {fileUrl && (
              <Button
                size="xs"
                variant="destructive-outline"
                onClick={() =>
                  type === 'gcn'
                    ? setForm((p) => ({ ...p, file_gcn_ten: '', file_gcn_url: '' }))
                    : setForm((p) => ({ ...p, file_cong_van_ten: '', file_cong_van_url: '' }))
                }
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {fileUrl ? (
          <button
            type="button"
            onClick={() => gcnService.openFile(fileUrl, fileName)}
            className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline border-0 bg-transparent p-0 cursor-pointer max-w-full"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{fileName || 'Xem tài liệu đã tải lên'}</span>
            <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
          </button>
        ) : (
          <p className="text-[11px] text-slate-400 m-0">
            Kéo thả file PDF / ảnh vào đây hoặc bấm Chọn file (tối đa 50MB)
          </p>
        )}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? 'Cập nhật Giấy chứng nhận' : 'Thêm mới Giấy chứng nhận'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="overflow-y-auto px-6 py-4 space-y-5 flex-1">
            {/* Khối 1: Thông tin cơ bản */}
            <div className="space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Thông tin chung
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <Label>Cơ sở / Địa điểm *</Label>
                  <SelectField
                    required
                    value={form.co_so_id}
                    onChange={(e) => setField('co_so_id', e.target.value)}
                  >
                    <option value="">-- Chọn nhà máy / chi nhánh --</option>
                    {coSoList.map((cs) => (
                      <option key={cs.id} value={cs.id}>
                        {cs.ten_co_so}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div>
                  <Label>Loại Giấy chứng nhận *</Label>
                  <Input
                    required
                    list="gcn-loai-suggestions"
                    placeholder="Nhập loại GCN (VD: GMP, ISO 9001:2015, ĐKKD...)"
                    value={form.loai_gcn_ten}
                    onChange={(e) => setField('loai_gcn_ten', e.target.value)}
                  />
                  <datalist id="gcn-loai-suggestions">
                    {loaiList.map((l) => (
                      <option key={l.id} value={l.ten_loai} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <Label>Tên Giấy chứng nhận *</Label>
                <Input
                  required
                  placeholder="VD: GMP Thuốc hóa dược, ISO 13485:2016..."
                  value={form.ten_gcn}
                  onChange={(e) => setField('ten_gcn', e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label>Số GCN</Label>
                  <Input
                    placeholder="VD: 116, YT 764"
                    value={form.so_gcn}
                    onChange={(e) => setField('so_gcn', e.target.value)}
                  />
                </div>
                <div>
                  <Label>Mã số GCN</Label>
                  <Input
                    placeholder="VD: 0101234567, BN-GMP-01"
                    value={form.ma_so_gcn}
                    onChange={(e) => setField('ma_so_gcn', e.target.value)}
                  />
                </div>
                <div>
                  <Label>Lần cấp</Label>
                  <Input
                    placeholder="VD: Lần 3"
                    value={form.lan_cap}
                    onChange={(e) => setField('lan_cap', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label>Phạm vi GCN</Label>
                <Textarea
                  rows={2}
                  placeholder="VD: Sản xuất thuốc hóa dược, kinh doanh bán buôn thuốc..."
                  value={form.pham_vi_gcn}
                  onChange={(e) => setField('pham_vi_gcn', e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="gcn-ngay-cap">Ngày cấp / Hiệu lực từ</Label>
                  <Input
                    id="gcn-ngay-cap"
                    name="ngay_cap"
                    type="date"
                    value={form.ngay_cap}
                    onChange={(e) => setField('ngay_cap', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="gcn-ngay-hh">Ngày hết hạn</Label>
                  <Input
                    id="gcn-ngay-hh"
                    name="ngay_het_han"
                    type="date"
                    disabled={form.vo_thoi_han}
                    value={form.vo_thoi_han ? '' : form.ngay_het_han}
                    onChange={(e) => setField('ngay_het_han', e.target.value)}
                  />
                </div>
                <div>
                  <Label>Thời hạn hiệu lực</Label>
                  <div className="flex items-center justify-between gap-2 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50/70">
                    <span className="text-xs font-medium text-slate-700">Vô thời hạn (∞)</span>
                    <Switch
                      checked={form.vo_thoi_han}
                      onCheckedChange={(checked) => setField('vo_thoi_han', checked)}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="gcn-trang-thai">Trạng thái</Label>
                  <SelectField
                    id="gcn-trang-thai"
                    name="trang_thai"
                    value={form.trang_thai}
                    onChange={(e) => setField('trang_thai', e.target.value)}
                  >
                    <option value="CON_HIEU_LUC">Còn hiệu lực</option>
                    <option value="SAP_HET_HAN">Sắp hết hạn</option>
                    <option value="HET_HIEU_LUC">Hết hiệu lực</option>
                    <option value="DANG_GIA_HAN">Đang gia hạn</option>
                    <option value="DA_THU_HOI">Đã thu hồi</option>
                    <option value="KHONG_CO">Không có</option>
                  </SelectField>
                </div>
              </div>
            </div>

            {/* Khối 2: Upload tài liệu */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Tài liệu đính kèm
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {renderDropzone('gcn', 'File Giấy chứng nhận', form.file_gcn_ten, form.file_gcn_url)}
                {renderDropzone('cv', 'Công văn duy trì', form.file_cong_van_ten, form.file_cong_van_url)}
              </div>
            </div>

            {/* Khối 3: Đánh giá, báo cáo & liên hệ */}
            <div className="space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Lịch đánh giá giám sát, Báo cáo &amp; Đầu mối
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-4">
                  <Label>Ngày đánh giá tiếp theo</Label>
                  <Input
                    type="date"
                    value={form.ngay_danh_gia_tiep_theo}
                    onChange={(e) => setField('ngay_danh_gia_tiep_theo', e.target.value)}
                  />
                </div>
                <div className="md:col-span-3">
                  <Label>Tháng đánh giá</Label>
                  <SelectField
                    value={form.thang_danh_gia}
                    onChange={(e) => setField('thang_danh_gia', e.target.value)}
                  >
                    <option value="">-- Không chọn --</option>
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Tháng {i + 1}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div className="md:col-span-5">
                  <Label>Mô tả lịch đánh giá</Label>
                  <Input
                    placeholder="VD: (dự kiến) tháng 11-12/2027"
                    value={form.ghi_chu_danh_gia}
                    onChange={(e) => setField('ghi_chu_danh_gia', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <Label>Hạn nộp báo cáo duy trì</Label>
                  <Input
                    type="date"
                    value={form.han_nop_bao_cao}
                    onChange={(e) => setField('han_nop_bao_cao', e.target.value)}
                  />
                </div>
                <div>
                  <Label>Cơ quan / Tổ chức liên hệ</Label>
                  <Input
                    autoComplete="off"
                    placeholder="Nhập tên Sở Y tế, Viện ISSQ, VQA..."
                    value={form.co_quan_ten}
                    onChange={(e) => setField('co_quan_ten', e.target.value)}
                  />
                </div>
                <div>
                  <Label>Bộ phận phụ trách</Label>
                  <Input
                    placeholder="VD: QA, QC, Pháp chế..."
                    value={form.bo_phan_phu_trach}
                    onChange={(e) => setField('bo_phan_phu_trach', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label>Yêu cầu nộp báo cáo</Label>
                <Textarea
                  rows={2}
                  placeholder="VD: Tối thiểu 30 ngày trước khi đến hạn nộp báo cáo theo TT 28/2025/TT-BYT..."
                  value={form.yeu_cau_bao_cao}
                  onChange={(e) => setField('yeu_cau_bao_cao', e.target.value)}
                />
              </div>

              <div>
                <Label>Ghi chú</Label>
                <Textarea
                  rows={2}
                  placeholder="Ghi chú phạm vi, thay đổi địa chỉ..."
                  value={form.ghi_chu}
                  onChange={(e) => setField('ghi_chu', e.target.value)}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={saving || uploading !== null}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Lưu thay đổi' : 'Thêm mới'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
