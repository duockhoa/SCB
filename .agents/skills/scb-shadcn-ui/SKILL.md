---
name: scb-shadcn-ui
description: >-
  Quy chuẩn UI/UX Pro và thiết kế giao diện Frontend theo shadcn/ui + Tailwind CSS v4 + Lucide Icons
  cho hệ thống SCB (DKPharma). Dùng khi tạo màn hình mới, tối ưu hóa UI/UX, xây dựng bảng dữ liệu,
  form dialog, master-detail, KPI dashboard hoặc shell điều hướng.
---

# SCB Frontend UI/UX Pro Design System (shadcn/ui + Tailwind CSS v4)

## 1. Nguyên tắc thẩm mỹ cốt lõi (UI/UX Pro — Enterprise Pharma)
- **Sạch, thoáng, rõ thứ bậc thị giác** (Linear / Vercel / Stripe enterprise aesthetic):
  - Phân tầng bề mặt rõ ràng: nền trang `bg-slate-50/70`, card `bg-white border border-slate-200/80 shadow-xs`, thanh header/footer modal tách biệt bằng `border-slate-200/80`.
  - Không viết dòng phụ đề / chú thích giải thích dài dòng thừa thãi dưới tiêu đề trang hay tiêu đề card.
- **Tông màu nhận diện DKPharma & Kiềm chế CTA (CTA Restraint)**:
  - Primary: Emerald (`#059669` / `emerald-600`, hover `emerald-700`, nền nhấn `emerald-50`).
  - **Mỗi khu vực/màn hình tối đa 1 nút Primary đặc (Emerald)** cho hành động chính (`+ Thêm mới`).
  - Thao tác lặp lại trên nhiều dòng bảng (VD: `Gia hạn`, `Tải lên`) dùng `variant="outline"` hoặc `ghost` thanh lịch — **cấm dùng nút đỏ đặc hay xanh đặc lặp 10–20 dòng gây chói mắt**.
  - Trạng thái ngữ nghĩa (Semantic Badges):
    - Hiệu lực / Thành công: `bg-emerald-50 text-emerald-700 border-emerald-200/80`
    - Cảnh báo / Sắp hết hạn: `bg-amber-50 text-amber-700 border-amber-200/80`
    - Nguy hiểm / Hết hạn / Thu hồi: `bg-red-50 text-red-700 border-red-200/80`
    - Đang xử lý / Thông tin: `bg-sky-50 text-sky-700 border-sky-200/80`
    - Trung tính / Vô thời hạn: `bg-slate-100 text-slate-600 border-slate-200/80`
- **Zero Raw Enum Leakage & Thuần Việt nhất quán**:
  - Cấm hiển thị mã kỹ thuật thô (`DDKKD_DUOC`, `PHAP_LY`, `IMPORT_EXCEL`, `SOFT_DELETE`, `STATUS`, `Upload`) ra giao diện người dùng — luôn ánh xạ sang nhãn tiếng Việt rõ ràng.
  - Chuẩn hóa nhãn dùng chung: nút tạo mới là `+ Thêm mới`, nút làm mới luôn có icon + chữ (`RefreshCw` + `Làm mới`), dấu phân cách breadcrumb dùng `>`.
- **Typography & Căn chỉnh**:
  - Số liệu KPI, ngày tháng, đếm ngược luôn dùng `tabular-nums`; khoảng ngày dùng `whitespace-nowrap` với dấu nối thống nhất `–` (VD: `05/11/2024 – 04/11/2027`).
  - Dấu `*` bắt buộc ở nhãn form luôn có màu `text-red-500`.

## 2. Bộ UI Primitives chuẩn (`frontend/src/components/ui/`)
Hệ thống 100% dùng **shadcn/ui + Tailwind CSS v4 + Lucide Icons + Sonner** (đã gỡ hoàn toàn Ant Design):
- `Button` (`default`, `secondary`, `outline`, `ghost`, `destructive`, `destructive-outline`, `link`; size `xs`, `sm`, `default`, `icon`)
- `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`
- `Badge` (`default`, `secondary`, `success`, `warning`, `destructive`, `info`, `purple`, `outline`)
- `Input`, `Textarea`, `Label` (`required`), `SelectField`, `Switch`
- `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter`, `Sheet*`
- `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` (có `focus-visible:ring-2 focus-visible:ring-emerald-500/30`, không viền đen mặc định)
- `Table*`, `Skeleton`, `Separator`
- Helper `cn(...)` từ `@/lib/utils`, thông báo bằng `toast` từ `sonner`.

## 3. Mẫu bố cục & Khả năng truy cập (Accessibility Pro)
1. **Master-Detail & Data Table**:
   - Danh sách > 50 bản ghi **bắt buộc phân trang** (20–25 dòng/trang) kèm ô tìm kiếm nhanh cục bộ.
   - Bảng nhiều cột (như Ma trận phân quyền RBAC) bọc trong `overflow-x-auto` với cột đầu `sticky left-0 z-10 bg-white` có bóng đổ phân tách để không bao giờ bị cắt mất cột cuối.
   - Màn hình Chi tiết dùng **Action Toolbar ngang gọn gàng** (không dùng ô vuông đa sắc rời rạc), nút xóa dùng `destructive-outline` rõ khả năng bấm được; thông tin chi tiết trình bày dạng lưới 2 cột thẳng hàng.
2. **Form & Modal**:
   - Header/Footer modal phân tách rõ bằng `border-slate-200/80`, phần thân `px-6 py-4 overflow-y-auto`.
   - Danh sách chọn dài (> 20 mục như Công ty sở hữu) dùng ô tìm kiếm lọc nhanh (Searchable Combobox).
   - Mọi nút icon-only bắt buộc có `aria-label` và `title`; mọi trường form có `id`/`htmlFor` hoặc `aria-label` rõ ràng; ô mật khẩu có `autoComplete` và nút ẩn/hiện mật khẩu.
3. **RBAC**: Mọi thao tác thêm/sửa/xóa/upload/export kiểm tra quyền qua `@/hooks/usePermissions` (song song Backend Guard).
