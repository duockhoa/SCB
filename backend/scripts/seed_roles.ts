import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import "dotenv/config";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding initial RBAC roles & permissions...');

  const roles = [
    {
      ma_vai_tro: 'ADMIN',
      ten_vai_tro: 'Quản trị viên hệ thống',
      mo_ta: 'Toàn quyền cấu hình, quản lý người dùng, phân quyền và dữ liệu hồ sơ',
      quyen_han: JSON.stringify(['*'])
    },
    {
      ma_vai_tro: 'TRUONG_PHONG',
      ten_vai_tro: 'Trưởng phòng Đăng ký',
      mo_ta: 'Toàn quyền quản lý, duyệt, cấp số, gia hạn, thay thế và xóa hồ sơ sản phẩm; chỉ xem Giấy chứng nhận',
      quyen_han: JSON.stringify([
        'HOSO_VIEW', 'HOSO_CREATE', 'HOSO_UPDATE', 'HOSO_DELETE', 
        'HOSO_CAP_SO', 'HOSO_GIA_HAN', 'HOSO_THAY_THE', 'HOSO_THAY_DOI', 
        'HOSO_TAI_LIEU', 'HOSO_EXPORT', 'CONG_TY_VIEW', 'CONG_TY_MANAGE', 'DANH_MUC_VIEW', 
        'DANH_MUC_MANAGE', 'SYSTEM_LOGS',
        'GCN_VIEW', 'GCN_LICH_SU_VIEW'
      ])
    },
    {
      ma_vai_tro: 'NV_DANG_KY',
      ten_vai_tro: 'Nhân viên Đăng ký hồ sơ',
      mo_ta: 'Tạo mới, cập nhật, cấp số, gia hạn, bổ sung lịch sử và tài liệu hồ sơ; chỉ xem Giấy chứng nhận',
      quyen_han: JSON.stringify([
        'HOSO_VIEW', 'HOSO_CREATE', 'HOSO_UPDATE', 'HOSO_CAP_SO', 
        'HOSO_GIA_HAN', 'HOSO_THAY_DOI', 'HOSO_TAI_LIEU', 'HOSO_EXPORT', 'CONG_TY_VIEW', 
        'DANH_MUC_VIEW',
        'GCN_VIEW', 'GCN_LICH_SU_VIEW'
      ])
    },
    {
      ma_vai_tro: 'EDITOR',
      ten_vai_tro: 'Biên tập viên hồ sơ',
      mo_ta: 'Chỉnh sửa, cập nhật thông tin và bổ sung tài liệu hồ sơ; chỉ xem Giấy chứng nhận',
      quyen_han: JSON.stringify([
        'HOSO_VIEW', 'HOSO_CREATE', 'HOSO_UPDATE', 'HOSO_THAY_DOI', 
        'HOSO_TAI_LIEU', 'CONG_TY_VIEW', 'DANH_MUC_VIEW',
        'GCN_VIEW', 'GCN_LICH_SU_VIEW'
      ])
    },
    {
      ma_vai_tro: 'QUAN_LY_GCN',
      ten_vai_tro: 'Quản lý Giấy chứng nhận',
      mo_ta: 'Toàn quyền quản lý Giấy chứng nhận, lịch đánh giá, danh mục GCN & danh bạ cơ quan; chỉ xem Hồ sơ Công bố',
      quyen_han: JSON.stringify([
        'GCN_VIEW', 'GCN_CREATE', 'GCN_UPDATE', 'GCN_UPLOAD', 'GCN_DELETE', 'GCN_EXPORT',
        'GCN_LICH_SU_VIEW', 'GCN_LICH_SU_CREATE', 'GCN_LICH_SU_DELETE',
        'GCN_CO_SO_VIEW', 'GCN_CO_SO_MANAGE',
        'GCN_LOAI_VIEW', 'GCN_LOAI_MANAGE',
        'GCN_CO_QUAN_VIEW', 'GCN_CO_QUAN_MANAGE',
        'SYSTEM_LOGS_VIEW',
        'HOSO_VIEW', 'HOSO_THAY_DOI_VIEW', 'HOSO_TAI_LIEU_VIEW', 'CONG_TY_VIEW'
      ])
    },
    {
      ma_vai_tro: 'NV_GCN',
      ten_vai_tro: 'Nhân viên Giấy chứng nhận',
      mo_ta: 'Thêm mới, cập nhật, tải file và ghi nhận lịch sử duy trì Giấy chứng nhận; chỉ xem Hồ sơ Công bố',
      quyen_han: JSON.stringify([
        'GCN_VIEW', 'GCN_CREATE', 'GCN_UPDATE', 'GCN_UPLOAD', 'GCN_EXPORT',
        'GCN_LICH_SU_VIEW', 'GCN_LICH_SU_CREATE',
        'GCN_CO_SO_VIEW', 'GCN_LOAI_VIEW', 'GCN_CO_QUAN_VIEW',
        'HOSO_VIEW', 'HOSO_THAY_DOI_VIEW', 'HOSO_TAI_LIEU_VIEW', 'CONG_TY_VIEW'
      ])
    },
    {
      ma_vai_tro: 'VIEWER_GCN',
      ten_vai_tro: 'Người xem Giấy chứng nhận (Chỉ đọc)',
      mo_ta: 'Chỉ tra cứu danh sách, chi tiết và lịch sử duy trì Giấy chứng nhận',
      quyen_han: JSON.stringify([
        'GCN_VIEW', 'GCN_LICH_SU_VIEW'
      ])
    },
    {
      ma_vai_tro: 'KIEM_SOAT',
      ten_vai_tro: 'Kiểm soát & Thẩm định',
      mo_ta: 'Tra cứu hồ sơ, giấy chứng nhận, danh mục và theo dõi nhật ký hoạt động hệ thống',
      quyen_han: JSON.stringify([
        'HOSO_VIEW', 'HOSO_THAY_DOI_VIEW', 'HOSO_TAI_LIEU_VIEW', 'CONG_TY_VIEW', 'DANH_MUC_VIEW', 'SYSTEM_LOGS',
        'GCN_VIEW', 'GCN_LICH_SU_VIEW', 'GCN_CO_SO_VIEW', 'GCN_LOAI_VIEW', 'GCN_CO_QUAN_VIEW'
      ])
    },
    {
      ma_vai_tro: 'VIEWER',
      ten_vai_tro: 'Người xem (Chỉ đọc)',
      mo_ta: 'Chỉ có quyền tra cứu danh sách và xem chi tiết hồ sơ sản phẩm và giấy chứng nhận',
      quyen_han: JSON.stringify([
        'HOSO_VIEW', 'CONG_TY_VIEW', 'DANH_MUC_VIEW',
        'GCN_VIEW', 'GCN_LICH_SU_VIEW'
      ])
    }
  ];

  for (const role of roles) {
    const existing = await prisma.vai_tro.findUnique({
      where: { ma_vai_tro: role.ma_vai_tro }
    });

    if (existing) {
      // Giữ nguyên cấu hình quyền hiện tại của các vai trò đã tồn tại để tránh ghi đè tùy chỉnh của Admin trên UI
      await prisma.vai_tro.update({
        where: { id: existing.id },
        data: {
          quyen_han: existing.quyen_han || role.quyen_han,
          mo_ta: existing.mo_ta || role.mo_ta,
        }
      });
      console.log(`- Role ${role.ma_vai_tro}: Preserved existing permissions`);
    } else {
      await prisma.vai_tro.create({
        data: role
      });
      console.log(`- Role ${role.ma_vai_tro}: Created`);
    }
  }

  console.log('Seeding RBAC roles completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
