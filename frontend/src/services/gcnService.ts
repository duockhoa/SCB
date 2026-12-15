import { axiosInstance } from './api';
import { API_URL } from '@/constants/endpoints';

export interface DmCoSo {
  id: number;
  ma_co_so: string;
  ten_co_so: string;
  cong_ty_id?: number | null;
  dia_chi?: string | null;
  thu_tu: number;
  trang_thai: boolean;
  _count?: { giay_chung_nhan: number };
}

export interface DmLoaiGcn {
  id: number;
  ma_loai: string;
  ten_loai: string;
  nhom: string;
  so_ngay_canh_bao: number;
  mau_sac?: string | null;
  thu_tu: number;
  trang_thai: boolean;
  _count?: { giay_chung_nhan: number };
}

export interface CoQuanLienHe {
  id: number;
  ten_co_quan: string;
  loai_co_quan: string;
  dia_chi?: string | null;
  phong_ban?: string | null;
  nguoi_lien_he?: string | null;
  so_dien_thoai?: string | null;
  email?: string | null;
  ghi_chu?: string | null;
  _count?: { giay_chung_nhan: number };
}

export interface GcnLichSu {
  id: number;
  giay_chung_nhan_id: number;
  loai_su_kien: string;
  ngay_thuc_hien?: string | null;
  hieu_luc_tu?: string | null;
  hieu_luc_den?: string | null;
  ten_tai_lieu?: string | null;
  duong_dan_url?: string | null;
  ket_qua?: string | null;
  ghi_chu?: string | null;
  nguoi_thuc_hien?: { id: number; ho_ten: string; email?: string } | null;
  created_at: string;
}

export interface GiayChungNhan {
  id: number;
  co_so_id: number;
  loai_gcn_id: number;
  co_quan_id?: number | null;
  ten_gcn: string;
  so_gcn?: string | null;
  ma_so_gcn?: string | null;
  pham_vi_gcn?: string | null;
  lan_cap?: string | null;
  ngay_cap?: string | null;
  ngay_het_han?: string | null;
  vo_thoi_han: boolean;
  trang_thai: string;
  file_gcn_ten?: string | null;
  file_gcn_url?: string | null;
  file_gcn_sha256?: string | null;
  file_cong_van_ten?: string | null;
  file_cong_van_url?: string | null;
  file_cong_van_sha256?: string | null;
  ngay_danh_gia_tiep_theo?: string | null;
  thang_danh_gia?: number | null;
  ghi_chu_danh_gia?: string | null;
  han_nop_bao_cao?: string | null;
  yeu_cau_bao_cao?: string | null;
  bo_phan_phu_trach?: string | null;
  nguoi_phu_trach_id?: number | null;
  ghi_chu?: string | null;
  thu_tu: number;
  co_so: DmCoSo;
  loai_gcn: DmLoaiGcn;
  co_quan?: CoQuanLienHe | null;
  nguoi_phu_trach?: { id: number; ho_ten: string; email?: string; phong_ban?: string } | null;
  lich_su_duy_tri?: GcnLichSu[];
  _count?: { lich_su_duy_tri: number };
}

function unwrap<T>(res: any): T {
  if (res && typeof res === 'object' && 'data' in res) {
    return res.data as T;
  }
  return res as T;
}

export const gcnService = {
  // GCN
  getAll: async (params?: Record<string, any>): Promise<GiayChungNhan[]> => {
    const res = await axiosInstance.get('/giay-chung-nhan', { params });
    const data = unwrap<GiayChungNhan[]>(res);
    return Array.isArray(data) ? data : [];
  },
  getStats: async (): Promise<any> => {
    const res = await axiosInstance.get('/giay-chung-nhan/stats');
    return unwrap<any>(res);
  },
  getOne: async (id: number): Promise<GiayChungNhan> => {
    const res = await axiosInstance.get(`/giay-chung-nhan/${id}`);
    return unwrap<GiayChungNhan>(res);
  },
  create: async (data: any): Promise<GiayChungNhan> => {
    const res = await axiosInstance.post('/giay-chung-nhan', data);
    return unwrap<GiayChungNhan>(res);
  },
  update: async (id: number, data: any): Promise<GiayChungNhan> => {
    const res = await axiosInstance.put(`/giay-chung-nhan/${id}`, data);
    return unwrap<GiayChungNhan>(res);
  },
  remove: async (id: number, reason: string) => {
    const res = await axiosInstance.delete(`/giay-chung-nhan/${id}`, {
      data: { reason },
    });
    return unwrap<any>(res);
  },
  restore: async (id: number, reason?: string) => {
    const res = await axiosInstance.post(`/giay-chung-nhan/${id}/restore`, { reason });
    return unwrap<any>(res);
  },

  // Lịch sử duy trì
  addLichSu: async (gcnId: number, data: any): Promise<GcnLichSu> => {
    const res = await axiosInstance.post(`/giay-chung-nhan/${gcnId}/lich-su`, data);
    return unwrap<GcnLichSu>(res);
  },
  deleteLichSu: async (lichSuId: number, reason: string) => {
    const res = await axiosInstance.delete(`/giay-chung-nhan/lich-su/${lichSuId}`, {
      data: { reason },
    });
    return unwrap<any>(res);
  },

  // Cơ sở
  getCoSoList: async (): Promise<DmCoSo[]> => {
    const res = await axiosInstance.get('/giay-chung-nhan/co-so');
    const data = unwrap<DmCoSo[]>(res);
    return Array.isArray(data) ? data : [];
  },
  createCoSo: async (data: any): Promise<DmCoSo> => {
    const res = await axiosInstance.post('/giay-chung-nhan/co-so', data);
    return unwrap<DmCoSo>(res);
  },
  updateCoSo: async (id: number, data: any): Promise<DmCoSo> => {
    const res = await axiosInstance.put(`/giay-chung-nhan/co-so/${id}`, data);
    return unwrap<DmCoSo>(res);
  },
  deleteCoSo: async (id: number) => {
    const res = await axiosInstance.delete(`/giay-chung-nhan/co-so/${id}`);
    return unwrap<any>(res);
  },

  // Loại GCN
  getLoaiList: async (): Promise<DmLoaiGcn[]> => {
    const res = await axiosInstance.get('/giay-chung-nhan/loai');
    const data = unwrap<DmLoaiGcn[]>(res);
    return Array.isArray(data) ? data : [];
  },
  createLoai: async (data: any): Promise<DmLoaiGcn> => {
    const res = await axiosInstance.post('/giay-chung-nhan/loai', data);
    return unwrap<DmLoaiGcn>(res);
  },
  updateLoai: async (id: number, data: any): Promise<DmLoaiGcn> => {
    const res = await axiosInstance.put(`/giay-chung-nhan/loai/${id}`, data);
    return unwrap<DmLoaiGcn>(res);
  },
  deleteLoai: async (id: number) => {
    const res = await axiosInstance.delete(`/giay-chung-nhan/loai/${id}`);
    return unwrap<any>(res);
  },

  // Cơ quan liên hệ
  getCoQuanList: async (search?: string): Promise<CoQuanLienHe[]> => {
    const res = await axiosInstance.get('/giay-chung-nhan/co-quan', {
      params: search ? { search } : {},
    });
    const data = unwrap<CoQuanLienHe[]>(res);
    return Array.isArray(data) ? data : [];
  },
  createCoQuan: async (data: any): Promise<CoQuanLienHe> => {
    const res = await axiosInstance.post('/giay-chung-nhan/co-quan', data);
    return unwrap<CoQuanLienHe>(res);
  },
  updateCoQuan: async (id: number, data: any): Promise<CoQuanLienHe> => {
    const res = await axiosInstance.put(`/giay-chung-nhan/co-quan/${id}`, data);
    return unwrap<CoQuanLienHe>(res);
  },
  deleteCoQuan: async (id: number) => {
    const res = await axiosInstance.delete(`/giay-chung-nhan/co-quan/${id}`);
    return unwrap<any>(res);
  },

  // Export Excel
  exportExcel: async (params?: Record<string, any>) => {
    const blob = (await axiosInstance.get('/giay-chung-nhan/export/excel', {
      params,
      responseType: 'blob',
    })) as unknown as Blob;
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Giay_Chung_Nhan_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },

  // Mở file đã upload (có kèm JWT token)
  openFile: async (fileUrl: string, fileName?: string | null) => {
    if (!fileUrl) return;
    if (fileUrl.includes('/upload/files/') || fileUrl.includes('/uploads/')) {
      const normalized = fileUrl.startsWith(API_URL)
        ? fileUrl.slice(API_URL.length)
        : fileUrl.startsWith('http')
          ? fileUrl
          : fileUrl;
      const blob = (await axiosInstance.get(normalized, { responseType: 'blob' })) as unknown as Blob;
      const blobUrl = window.URL.createObjectURL(blob);
      const win = window.open(blobUrl, '_blank');
      if (!win) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = fileName || 'tai-lieu';
        a.click();
      }
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
    } else {
      window.open(fileUrl, '_blank', 'noopener,noreferrer');
    }
  },
};
