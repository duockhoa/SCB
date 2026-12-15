import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

function d(iso?: string): Date | null {
  if (!iso) return null;
  return new Date(`${iso}T00:00:00.000Z`);
}

async function main() {
  console.log('=== Bắt đầu seed dữ liệu cơ bản module Giấy chứng nhận ===');

  // 1. Danh mục Cơ sở / Địa điểm
  const coSoSeed = [
    { ma_co_so: 'DKP', ten_co_so: 'DKP (Công ty Cổ phần Dược Khoa)', thu_tu: 1 },
    { ma_co_so: 'NM_BAC_NINH', ten_co_so: 'Nhà máy Bắc Ninh', thu_tu: 2 },
    { ma_co_so: 'NM_LUONG_SON', ten_co_so: 'Nhà máy Lương Sơn', thu_tu: 3 },
    { ma_co_so: 'HTX_LUONG_SON', ten_co_so: 'HTX Lương Sơn', thu_tu: 4 },
    { ma_co_so: 'TM_DUOC_KHOA', ten_co_so: 'Công ty Cổ phần Thương mại Dược Khoa', thu_tu: 5 },
    { ma_co_so: 'TM_DUOC_KHOA_SG', ten_co_so: 'Công ty Cổ phần Thương mại Dược Khoa Sài Gòn', thu_tu: 6 },
  ];

  const coSoMap = new Map<string, number>();
  for (const item of coSoSeed) {
    const rec = await prisma.dm_co_so.upsert({
      where: { ma_co_so: item.ma_co_so },
      update: { ten_co_so: item.ten_co_so, thu_tu: item.thu_tu },
      create: item,
    });
    coSoMap.set(item.ma_co_so, rec.id);
  }
  console.log(`✔ Đã seed ${coSoMap.size} cơ sở.`);

  // 2. Danh mục Loại Giấy chứng nhận
  const loaiGcnSeed = [
    { ma_loai: 'DKKD', ten_loai: 'Đăng ký doanh nghiệp / Hoạt động chi nhánh', nhom: 'PHAP_LY', so_ngay_canh_bao: 60, mau_sac: '#2563eb', thu_tu: 1 },
    { ma_loai: 'DDKKD_DUOC', ten_loai: 'Đủ điều kiện kinh doanh dược', nhom: 'PHAP_LY', so_ngay_canh_bao: 60, mau_sac: '#0284c7', thu_tu: 2 },
    { ma_loai: 'GMP', ten_loai: 'GMP (Thực hành tốt sản xuất thuốc)', nhom: 'GMP_GDP', so_ngay_canh_bao: 90, mau_sac: '#059669', thu_tu: 3 },
    { ma_loai: 'GDP', ten_loai: 'GDP (Thực hành tốt phân phối thuốc)', nhom: 'GMP_GDP', so_ngay_canh_bao: 90, mau_sac: '#0d9488', thu_tu: 4 },
    { ma_loai: 'ISO_9001', ten_loai: 'ISO 9001:2015', nhom: 'ISO', so_ngay_canh_bao: 60, mau_sac: '#7c3aed', thu_tu: 5 },
    { ma_loai: 'ISO_13485', ten_loai: 'ISO 13485:2016', nhom: 'ISO', so_ngay_canh_bao: 60, mau_sac: '#9333ea', thu_tu: 6 },
    { ma_loai: 'ISO_22000', ten_loai: 'ISO 22000:2018', nhom: 'ISO', so_ngay_canh_bao: 60, mau_sac: '#c026d3', thu_tu: 7 },
    { ma_loai: 'ISO_17025', ten_loai: 'ISO 17025:2017', nhom: 'ISO', so_ngay_canh_bao: 60, mau_sac: '#db2777', thu_tu: 8 },
    { ma_loai: 'DDKSX_MY_PHAM', ten_loai: 'Đủ điều kiện sản xuất mỹ phẩm', nhom: 'SAN_XUAT_CONG_BO', so_ngay_canh_bao: 60, mau_sac: '#ea580c', thu_tu: 9 },
    { ma_loai: 'CB_SX_TBYT', ten_loai: 'Công bố đủ điều kiện sản xuất TBYT', nhom: 'SAN_XUAT_CONG_BO', so_ngay_canh_bao: 60, mau_sac: '#d97706', thu_tu: 10 },
    { ma_loai: 'CB_MB_TBYT', ten_loai: 'Công bố đủ điều kiện mua bán TBYT loại B,C,D', nhom: 'SAN_XUAT_CONG_BO', so_ngay_canh_bao: 60, mau_sac: '#ca8a04', thu_tu: 11 },
    { ma_loai: 'CHE_PHAM_DIET_KHUAN', ten_loai: 'Chế phẩm diệt côn trùng, diệt khuẩn (SX / Kiểm nghiệm)', nhom: 'SAN_XUAT_CONG_BO', so_ngay_canh_bao: 60, mau_sac: '#4f46e5', thu_tu: 12 },
  ];

  const loaiMap = new Map<string, number>();
  for (const item of loaiGcnSeed) {
    const rec = await prisma.dm_loai_gcn.upsert({
      where: { ma_loai: item.ma_loai },
      update: { ten_loai: item.ten_loai, nhom: item.nhom, so_ngay_canh_bao: item.so_ngay_canh_bao, mau_sac: item.mau_sac, thu_tu: item.thu_tu },
      create: item,
    });
    loaiMap.set(item.ma_loai, rec.id);
  }
  console.log(`✔ Đã seed ${loaiMap.size} loại giấy chứng nhận.`);

  // 3. Danh bạ Cơ quan & Tổ chức liên hệ (từ sheet "Liên hệ")
  const coQuanSeed = [
    {
      ten_co_quan: 'Sở Y tế Hòa Bình',
      loai_co_quan: 'SO_Y_TE',
      phong_ban: 'Phòng Nghiệp vụ Dược',
      nguoi_lien_he: 'Anh Vũ Xuân Trường',
      so_dien_thoai: '0931665690',
      email: 'nvdhoabinh2023@gmail.com',
      ghi_chu: 'Nộp các báo cáo của công ty cho Sở Y tế Hòa Bình',
    },
    {
      ten_co_quan: 'Sở Y tế Bắc Ninh',
      loai_co_quan: 'SO_Y_TE',
      phong_ban: 'Phòng Nghiệp vụ Dược',
      nguoi_lien_he: null,
      so_dien_thoai: null,
      email: 'nvdsytbacninh@gmail.com',
      ghi_chu: 'Nộp các báo cáo của công ty cho Sở Y tế Bắc Ninh',
    },
    {
      ten_co_quan: 'Sở Y tế Phú Thọ (Phòng Nghiệp vụ Dược)',
      loai_co_quan: 'SO_Y_TE',
      dia_chi: 'Đường Trần Phú - Phường Việt Trì - Tỉnh Phú Thọ',
      phong_ban: 'Phòng Nghiệp vụ Dược',
      nguoi_lien_he: 'Anh Công',
      so_dien_thoai: '0979666169',
      email: null,
      ghi_chu: null,
    },
    {
      ten_co_quan: 'Sở Y tế Phú Thọ (Phòng Hành chính công)',
      loai_co_quan: 'SO_Y_TE',
      phong_ban: 'Phòng Hành chính công',
      nguoi_lien_he: 'Chị Linh',
      so_dien_thoai: '0977851291',
      email: null,
      ghi_chu: 'Liên hệ về hồ sơ Đủ điều kiện sản xuất Mỹ phẩm HTX',
    },
    {
      ten_co_quan: 'Viện ISSQ',
      loai_co_quan: 'TO_CHUC_CHUNG_NHAN',
      phong_ban: null,
      nguoi_lien_he: null,
      so_dien_thoai: null,
      email: 'maihienissq@gmail.com',
      ghi_chu: 'Liên hệ đánh giá ISO 13485, 22000 ở Hòa Bình và Bắc Ninh',
    },
    {
      ten_co_quan: 'Viện VQA',
      loai_co_quan: 'TO_CHUC_CHUNG_NHAN',
      phong_ban: null,
      nguoi_lien_he: 'Phan Chi Mai',
      so_dien_thoai: null,
      email: 'office1@vqa.vn',
      ghi_chu: 'Liên hệ đánh giá ISO 9001 ở Bắc Ninh',
    },
  ];

  const coQuanMap = new Map<string, number>();
  for (const cq of coQuanSeed) {
    let existing = await prisma.co_quan_lien_he.findFirst({
      where: { ten_co_quan: cq.ten_co_quan },
    });
    if (!existing) {
      existing = await prisma.co_quan_lien_he.create({ data: cq });
    }
    coQuanMap.set(cq.ten_co_quan, existing.id);
  }
  console.log(`✔ Đã seed ${coQuanMap.size} cơ quan liên hệ.`);

  // 4. Dữ liệu cơ bản Giấy chứng nhận (không gắn link file Drive cũ)
  const existingCount = await prisma.giay_chung_nhan.count();
  if (existingCount > 0) {
    console.log(`ℹ Bảng giay_chung_nhan đã có ${existingCount} bản ghi. Bỏ qua seed GCN để tránh trùng.`);
    return;
  }

  const sytBN = coQuanMap.get('Sở Y tế Bắc Ninh') ?? null;
  const sytHB = coQuanMap.get('Sở Y tế Hòa Bình') ?? null;
  const issq = coQuanMap.get('Viện ISSQ') ?? null;
  const vqa = coQuanMap.get('Viện VQA') ?? null;

  const gcnSeed = [
    // DKP
    {
      co_so: 'DKP', loai: 'DKKD', ten_gcn: 'Đăng ký doanh nghiệp công ty cổ phần', lan_cap: 'Lần 15',
      vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', thu_tu: 1,
    },
    // Nhà máy Bắc Ninh
    {
      co_so: 'NM_BAC_NINH', loai: 'DKKD', ten_gcn: 'Đăng ký hoạt động chi nhánh', lan_cap: 'Đăng ký thay đổi lần 5',
      vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', ghi_chu: 'Đăng ký thay đổi lần 5', thu_tu: 2,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'DDKKD_DUOC', co_quan_id: sytBN, ten_gcn: 'Đủ điều kiện kinh doanh dược', so_gcn: '840', lan_cap: 'Cấp lần 3',
      ngay_cap: d('2023-04-20'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', ghi_chu: 'Cấp lần 3. Điều chỉnh GCN theo địa chỉ mới', thu_tu: 3,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'GMP', co_quan_id: sytBN, ten_gcn: 'GMP Thuốc hóa dược', so_gcn: '116',
      ngay_cap: d('2024-11-05'), ngay_het_han: d('2027-11-04'), trang_thai: 'CON_HIEU_LUC',
      thang_danh_gia: 11, ghi_chu_danh_gia: '(dự kiến) tháng 11-12/2027',
      han_nop_bao_cao: d('2027-10-04'),
      yeu_cau_bao_cao: 'Tối thiểu 30 ngày trước khi đến hạn, nộp báo cáo về hoạt động sản xuất và việc duy trì đáp ứng tiêu chuẩn GMP theo Mẫu số 2 tại Phụ lục X ban hành kèm theo Thông tư 28/2025/TT-BYT đối với dược phẩm.',
      ghi_chu: 'Nộp Báo cáo duy trì đáp ứng GMP trước ngày 04/10/2027', thu_tu: 4,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'GMP', co_quan_id: sytBN, ten_gcn: 'GMP Thuốc dược liệu (chuyển đổi Thuốc hóa dược không kê đơn)', so_gcn: '859',
      ngay_cap: d('2022-10-29'), ngay_het_han: d('2025-10-28'), trang_thai: 'HET_HIEU_LUC',
      ghi_chu: 'Hết hiệu lực', thu_tu: 5,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'GMP', co_quan_id: sytBN, ten_gcn: 'GMP Thuốc không kê đơn (chuyển đổi từ Thuốc dược liệu)', so_gcn: '609-GCN-QLD',
      ngay_cap: d('2026-02-10'), ngay_het_han: d('2029-02-10'), trang_thai: 'CON_HIEU_LUC', thu_tu: 6,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'DDKKD_DUOC', co_quan_id: sytBN, ten_gcn: 'Đủ điều kiện kinh doanh dược - Bán buôn thuốc', so_gcn: '91.ĐKKDD-BN',
      ngay_cap: d('2026-06-04'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', thu_tu: 7,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'GDP', co_quan_id: sytBN, ten_gcn: 'GDP (Nhà máy Bắc Ninh)', so_gcn: '08.26.GDP',
      ngay_cap: d('2026-06-04'), ngay_het_han: d('2029-06-04'), trang_thai: 'CON_HIEU_LUC',
      thang_danh_gia: 4, ghi_chu_danh_gia: '(dự kiến) tháng 04-05/2029', thu_tu: 8,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'ISO_9001', co_quan_id: vqa, ten_gcn: 'ISO 9001:2015',
      ngay_cap: d('2024-09-18'), ngay_het_han: d('2027-09-18'), trang_thai: 'CON_HIEU_LUC',
      ngay_danh_gia_tiep_theo: d('2026-08-18'), thang_danh_gia: 8, thu_tu: 9,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'ISO_13485', co_quan_id: issq, ten_gcn: 'ISO 13485:2016', so_gcn: 'YT 764',
      ngay_cap: d('2026-01-02'), ngay_het_han: d('2029-01-01'), trang_thai: 'CON_HIEU_LUC',
      ngay_danh_gia_tiep_theo: d('2026-12-01'), thang_danh_gia: 12,
      ghi_chu: 'Điều chỉnh phạm vi: Bộ pha rửa mũi / các thiết bị y tế', thu_tu: 10,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'ISO_22000', co_quan_id: issq, ten_gcn: 'ISO 22000:2018', so_gcn: 'HA 532',
      ngay_cap: d('2026-03-23'), ngay_het_han: d('2029-03-22'), trang_thai: 'CON_HIEU_LUC',
      ngay_danh_gia_tiep_theo: d('2027-03-22'), thang_danh_gia: 3, ghi_chu_danh_gia: 'Trước 22/03/2027',
      ghi_chu: 'Đánh giá gia hạn và cấp mới', thu_tu: 11,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'ISO_17025', ten_gcn: 'ISO 17025:2017',
      ngay_cap: d('2026-03-05'), ngay_het_han: d('2031-03-04'), trang_thai: 'CON_HIEU_LUC',
      ngay_danh_gia_tiep_theo: d('2027-03-05'), thang_danh_gia: 2, bo_phan_phu_trach: 'QC',
      ghi_chu: 'QC phụ trách', thu_tu: 12,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'DDKSX_MY_PHAM', co_quan_id: sytBN, ten_gcn: 'Đủ điều kiện sản xuất mỹ phẩm',
      ngay_cap: d('2026-03-16'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC',
      ghi_chu: 'Đã cập nhật địa chỉ mới', thu_tu: 13,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'CB_SX_TBYT', co_quan_id: sytBN, ten_gcn: 'Công bố đủ điều kiện sản xuất TBYT',
      ngay_cap: d('2020-01-06'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC',
      ghi_chu: 'Đã cập nhật ISO, sơ đồ, địa chỉ', thu_tu: 14,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'CB_MB_TBYT', co_quan_id: sytBN, ten_gcn: 'Công bố đủ điều kiện mua bán TBYT loại B,C,D',
      ngay_cap: d('2024-12-05'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', thu_tu: 15,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'CHE_PHAM_DIET_KHUAN', ten_gcn: 'Thông báo đủ điều kiện kiểm nghiệm chế phẩm',
      ngay_cap: d('2026-04-14'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', thu_tu: 16,
    },
    {
      co_so: 'NM_BAC_NINH', loai: 'CHE_PHAM_DIET_KHUAN', ten_gcn: 'Công bố đủ điều kiện sản xuất chế phẩm diệt côn trùng, diệt khuẩn trong lĩnh vực gia dụng và y tế',
      ngay_cap: d('2026-03-27'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', thu_tu: 17,
    },
    // Nhà máy Lương Sơn
    {
      co_so: 'NM_LUONG_SON', loai: 'DKKD', ten_gcn: 'Đăng ký hoạt động chi nhánh', lan_cap: 'Lần 1 (25/11/2025)',
      ngay_cap: d('2025-11-25'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', thu_tu: 18,
    },
    {
      co_so: 'NM_LUONG_SON', loai: 'ISO_13485', co_quan_id: issq, ten_gcn: 'ISO 13485:2016',
      ngay_cap: d('2025-09-24'), ngay_het_han: d('2027-08-13'), trang_thai: 'CON_HIEU_LUC',
      ngay_danh_gia_tiep_theo: d('2027-08-13'), thang_danh_gia: 7, ghi_chu_danh_gia: 'Trước 13/08/2027',
      yeu_cau_bao_cao: 'Đã đánh giá giám sát vào 06/07/2026', thu_tu: 19,
    },
    {
      co_so: 'NM_LUONG_SON', loai: 'ISO_22000', co_quan_id: issq, ten_gcn: 'ISO 22000:2018',
      ngay_cap: d('2025-09-24'), ngay_het_han: d('2028-09-23'), trang_thai: 'CON_HIEU_LUC',
      ngay_danh_gia_tiep_theo: d('2026-09-23'), thang_danh_gia: 8, ghi_chu_danh_gia: 'Trước 23/09/2026', thu_tu: 20,
    },
    {
      co_so: 'NM_LUONG_SON', loai: 'DDKSX_MY_PHAM', co_quan_id: sytHB, ten_gcn: 'Đủ điều kiện sản xuất mỹ phẩm',
      vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', ghi_chu: 'Điều chỉnh GCN theo địa chỉ mới', thu_tu: 21,
    },
    {
      co_so: 'NM_LUONG_SON', loai: 'CB_SX_TBYT', co_quan_id: sytHB, ten_gcn: 'Công bố đủ điều kiện sản xuất TBYT',
      ngay_cap: d('2022-08-03'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', ghi_chu: 'Cập nhật nhân sự, phạm vi...', thu_tu: 22,
    },
    // HTX Lương Sơn
    {
      co_so: 'HTX_LUONG_SON', loai: 'DKKD', ten_gcn: 'Đăng ký hoạt động chi nhánh (HTX Lương Sơn)',
      vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', thu_tu: 23,
    },
    {
      co_so: 'HTX_LUONG_SON', loai: 'ISO_13485', co_quan_id: issq, ten_gcn: 'ISO 13485:2016',
      ngay_cap: d('2021-08-21'), ngay_het_han: d('2024-08-21'), trang_thai: 'HET_HIEU_LUC',
      ghi_chu_danh_gia: 'HẾT HIỆU LỰC', thu_tu: 24,
    },
    {
      co_so: 'HTX_LUONG_SON', loai: 'ISO_22000', co_quan_id: issq, ten_gcn: 'ISO 22000:2018',
      ngay_cap: d('2025-05-28'), ngay_het_han: d('2027-05-27'), trang_thai: 'CON_HIEU_LUC',
      thang_danh_gia: 5, thu_tu: 25,
    },
    {
      co_so: 'HTX_LUONG_SON', loai: 'DDKSX_MY_PHAM', ten_gcn: 'Đủ điều kiện sản xuất mỹ phẩm',
      trang_thai: 'KHONG_CO', ghi_chu: 'Không có', thu_tu: 26,
    },
    {
      co_so: 'HTX_LUONG_SON', loai: 'CB_SX_TBYT', ten_gcn: 'Công bố đủ điều kiện sản xuất TBYT',
      trang_thai: 'DA_THU_HOI', ghi_chu: 'Đã thu hồi', thu_tu: 27,
    },
    // Công ty TM Dược Khoa
    {
      co_so: 'TM_DUOC_KHOA', loai: 'CB_MB_TBYT', ten_gcn: 'Công bố đủ điều kiện mua bán trang thiết bị y tế thuộc loại B, C, D',
      ngay_cap: d('2022-05-12'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', thu_tu: 28,
    },
    {
      co_so: 'TM_DUOC_KHOA', loai: 'GDP', ten_gcn: 'GDP - Giấy chứng nhận đạt "Thực hành tốt phân phối thuốc"',
      ngay_cap: d('2024-03-13'), ngay_het_han: d('2027-03-13'), trang_thai: 'CON_HIEU_LUC',
      ghi_chu: 'KHO HN1 - KDC Cầu Bươu', thu_tu: 29,
    },
    // Công ty TM Dược Khoa Sài Gòn
    {
      co_so: 'TM_DUOC_KHOA_SG', loai: 'CB_MB_TBYT', ten_gcn: 'Công bố đủ điều kiện mua bán trang thiết bị y tế thuộc loại B, C, D',
      ngay_cap: d('2022-05-04'), vo_thoi_han: true, trang_thai: 'CON_HIEU_LUC', thu_tu: 30,
    },
  ];

  for (const item of gcnSeed) {
    const co_so_id = coSoMap.get(item.co_so)!;
    const loai_gcn_id = loaiMap.get(item.loai)!;
    await prisma.giay_chung_nhan.create({
      data: {
        co_so_id,
        loai_gcn_id,
        co_quan_id: item.co_quan_id ?? null,
        ten_gcn: item.ten_gcn,
        so_gcn: item.so_gcn ?? null,
        lan_cap: item.lan_cap ?? null,
        ngay_cap: item.ngay_cap ?? null,
        ngay_het_han: item.ngay_het_han ?? null,
        vo_thoi_han: item.vo_thoi_han ?? false,
        trang_thai: item.trang_thai,
        ngay_danh_gia_tiep_theo: item.ngay_danh_gia_tiep_theo ?? null,
        thang_danh_gia: item.thang_danh_gia ?? null,
        ghi_chu_danh_gia: item.ghi_chu_danh_gia ?? null,
        han_nop_bao_cao: item.han_nop_bao_cao ?? null,
        yeu_cau_bao_cao: item.yeu_cau_bao_cao ?? null,
        bo_phan_phu_trach: item.bo_phan_phu_trach ?? null,
        ghi_chu: item.ghi_chu ?? null,
        thu_tu: item.thu_tu,
      } as any,
    });
  }

  console.log(`✔ Đã seed ${gcnSeed.length} bản ghi Giấy chứng nhận cơ bản.`);
}

main()
  .catch((err) => {
    console.error('Lỗi seed GCN:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
