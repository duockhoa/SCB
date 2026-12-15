---
name: gxp-data-integrity-security
description: >-
  Quy chuẩn kỹ thuật tuân thủ ALCOA+, ICH Q9(R1) và GAMP 5 (2nd Edition) về bảo mật và toàn vẹn
  dữ liệu (Data Integrity) cho hệ thống GxP (SCB / DKPharma). Sử dụng khi thiết kế schema DB,
  xây dựng API CRUD/xóa mềm/audit trail, xử lý upload/tải tài liệu, phân quyền RBAC, đánh giá
  rủi ro thay đổi (Change Control), hoặc kiểm tra (audit/review) tính tuân thủ GxP của mã nguồn.
---

# GxP Data Integrity & Security Standard (ALCOA+ • ICH Q9(R1) • GAMP 5)

Bộ quy chuẩn bắt buộc áp dụng khi thiết kế, phát triển, sửa đổi hoặc đánh giá (audit) bất kỳ chức năng nào xử lý dữ liệu pháp lý, hồ sơ công bố, giấy chứng nhận, tài liệu đính kèm hoặc phân quyền trên hệ thống SCB (NestJS + Prisma/MySQL + Next.js).

---

## 1. Nguyên tắc bất biến (Non-Negotiable Rules)

Mọi tính năng tác động đến dữ liệu GxP **bắt buộc** tuân thủ 6 nguyên tắc sau — nếu vi phạm, KHÔNG được coi là hoàn thành:

1. **Cấm xóa cứng (No Hard Delete on GxP Records)**:
   - Không bao giờ gọi `prisma.<gxp_table>.delete(...)` trên dữ liệu GxP (`ho_so_chung`, `giay_chung_nhan`, `gcn_lich_su_duy_tri`, `tai_lieu_ho_so`, `lich_su_thay_doi_ho_so`, `nguoi_dung`, `vai_tro`).
   - Bắt buộc dùng **Soft Delete** (`deleted_at`, `deleted_by_id`, `delete_reason`) hoặc trạng thái vô hiệu hóa (`DA_THU_HOI` / `INACTIVE`). Mọi bản ghi đã xóa mềm vẫn phải tra cứu được trong Audit Trail / chế độ kiểm tra của QA.
2. **Audit Trail bất biến (Immutable, Append-Only, Computer-Generated)**:
   - Mọi thao tác **CREATE / UPDATE / SOFT_DELETE / RESTORE / STATUS_CHANGE / ROLE_CHANGE / FILE_REPLACE / EXPORT** phải ghi Audit Trail **trong cùng một database transaction (`prisma.$transaction`)** với nghiệp vụ chính.
   - Bảng Audit Trail chỉ cho phép `INSERT` và `SELECT` — **tuyệt đối không có endpoint/hàm `UPDATE` hay `DELETE`**.
   - Mỗi dòng Audit Trail bắt buộc đủ: `actor_id` (từ JWT đã xác thực, không lấy từ body), `actor_email`, `action`, `entity_type`, `entity_id`, `old_value` (JSON), `new_value` (JSON), `reason_for_change` (bắt buộc khi sửa dữ liệu trọng yếu hoặc xóa mềm), `ip_address`, `user_agent`, `created_at` (server UTC timestamp).
3. **Định danh duy nhất & Không dùng chung tài khoản (Attributable — 21 CFR 11 / Annex 11)**:
   - Mọi hành động phải gắn trực tiếp với `req.user.id` từ JWT hợp lệ.
   - Cấm tạo tài khoản dùng chung (shared accounts), cấm hardcode fallback user ID cho thao tác người dùng (chỉ cho phép `SYSTEM_CRON` với cronjob tự động).
4. **Toàn vẹn tệp đính kèm (File Integrity — Original & Enduring)**:
   - Khi upload file: tính và lưu **checksum `SHA-256`**, `file_size`, `mime_type`, `original_name`, `uploaded_by_id`, `uploaded_at`.
   - Không ghi đè file vật lý cũ khi cập nhật/thay thế; lưu phiên bản mới (`so_phien_ban + 1`) và giữ nguyên bản cũ (`tai_lieu_hien_hanh = false` hoặc bảng lịch sử) để truy xuất nguyên bản.
   - Tải/xem file phải đi qua endpoint có kiểm tra JWT + RBAC (không mở thư mục static công khai cho tài liệu GxP nhạy cảm).
5. **Phân quyền tối thiểu & Tách bạch trách nhiệm (Least Privilege & Segregation of Duties)**:
   - Kiểm tra quyền ở **Backend Guard** (`JwtAuthGuard` + `PermissionsGuard`) trên mọi route — ẩn nút ở Frontend chỉ là hỗ trợ UX, không phải rào chắn bảo mật.
   - Tách quyền giữa người tạo/nhập liệu (`CREATE`/`UPDATE`), người phê duyệt/cấp số (`APPROVE`/`CAP_SO`), người xóa (`DELETE`), và người quản trị hệ thống/phân quyền (`ADMIN`/`SETTINGS`). Quản trị IT không tự ý sửa dữ liệu nghiệp vụ GxP nếu không có quy trình Change Control.
6. **Thời gian tin cậy & Bảo mật phiên làm việc (Contemporaneous & Security)**:
   - Mọi timestamp sinh từ **Server/DB (UTC)**, không nhận `created_at`/`updated_at` do client gửi lên; hạ tầng máy chủ phải đồng bộ NTP.
   - Bảo vệ phiên: JWT có thời hạn ngắn (`access_token`), cơ chế thu hồi/refresh an toàn, khóa/vô hiệu hóa ngay user khi bị ngưng hoạt động (`trang_thai = false`), rate limiting cho `/auth/login`, và mật khẩu/SMTP secret phải mã hóa (bcrypt/AES-256-GCM) và che giấu khi trả ra API.

---

## 2. Quy trình áp dụng khi phát triển / sửa đổi tính năng (GAMP 5 + ICH Q9(R1))

Khi nhận yêu cầu thêm mới hoặc chỉnh sửa chức năng liên quan đến dữ liệu GxP, thực hiện theo 4 bước:

### Bước 1 — Phân loại rủi ro nhanh theo ICH Q9(R1)
Xác định mức độ tác động đến **An toàn bệnh nhân (Patient Safety)**, **Chất lượng sản phẩm (Product Quality)** và **Toàn vẹn dữ liệu (Data Integrity)**:
- **Rủi ro CAO (High — Formal QRM)**: Phân quyền RBAC/Auth, Audit Trail, xóa/thu hồi hồ sơ & GCN, thay đổi ngày hết hạn/trạng thái hiệu lực, upload/thay thế tài liệu pháp lý, logic cảnh báo hết hạn. → Bắt buộc: thiết kế đầy đủ Soft Delete + Audit Trail + `reason_for_change` + Scripted Verification (IQ/OQ/PQ hoặc test kịch bản chi tiết).
- **Rủi ro TRUNG BÌNH (Medium — Moderate Formality)**: Thêm trường thông tin mới, danh mục chuẩn (`dm_*`), tìm kiếm/lọc, xuất báo cáo. → Bắt buộc: kiểm tra RBAC, validate DTO, giữ nguyên tính nhất quán dữ liệu, test chức năng cốt lõi.
- **Rủi ro THẤP (Low — Unscripted / Ad-hoc Testing)**: Tinh chỉnh giao diện UI/CSS không đổi luồng dữ liệu. → Kiểm tra không làm ẩn/sai lệch giá trị hiển thị (Legible & Accurate).

> Xem ma trận đánh giá rủi ro chi tiết và biểu mẫu tại [references/ich-q9-r1-risk-matrix.md](./references/ich-q9-r1-risk-matrix.md).

### Bước 2 — Áp dụng kiểm soát ALCOA+ vào Schema & Code
Đối chiếu với 9 thuộc tính ALCOA+ trước khi viết migration hoặc service:
- **A**ttributable (Quy trách nhiệm được)
- **L**egible (Rõ ràng, đọc được lâu dài)
- **C**ontemporaneous (Ghi nhận đồng thời)
- **O**riginal (Nguyên bản / True Copy)
- **A**ccurate (Chính xác, có kiểm tra đầu vào)
- **C**omplete (Đầy đủ, không xóa dấu vết)
- **C**onsistent (Nhất quán theo trình tự thời gian)
- **E**nduring (Bền vững, sao lưu được)
- **A**vailable (Sẵn sàng truy xuất khi thanh tra)

> Xem ánh xạ kỹ thuật chi tiết cho Prisma + NestJS + Next.js tại [references/alcoa-plus-controls.md](./references/alcoa-plus-controls.md).

### Bước 3 — Bảo mật ứng dụng & Kiểm soát vòng đời theo GAMP 5 (2nd Edition)
Áp dụng tư duy phản biện (**Critical Thinking / CSA**) cho ứng dụng **GAMP Category 5 (Custom Application)**:
- Validate toàn bộ input bằng DTO (`class-validator`, `whitelist: true`, `forbidNonWhitelisted: true`) — cấm mass-assignment từ `dto: any`.
- Chống lỗ hổng bảo mật: kiểm tra magic bytes/extension/size khi upload file, sanitize tên file, chống Path Traversal (`path.basename` + UUID), chống SQLi/XSS/IDOR.
- Tách biệt rõ môi trường **DEV / TEST (UAT) / PROD**; không dùng dữ liệu thật hoặc xóa dữ liệu trên PROD không có phê duyệt.

> Xem checklist GAMP 5 / CSA, bảo mật và đánh giá định kỳ tại [references/gamp5-csv-csa-checklist.md](./references/gamp5-csv-csa-checklist.md).

### Bước 4 — Xác minh (Verification) trước khi hoàn tất
Trước khi bàn giao một thay đổi GxP, tự kiểm tra và báo cáo ngắn gọn:
1. **Kiểm tra xóa cứng**: Tìm `\.delete\(` hoặc `\.deleteMany\(` trong module vừa sửa — xác nhận không xóa cứng bản ghi GxP.
2. **Kiểm tra Audit Trail**: Xác nhận mọi mutation ghi log trong `$transaction` kèm `old_value`, `new_value`, `actor_id`, `reason_for_change` (nếu là sửa/xóa trọng yếu).
3. **Kiểm tra RBAC & Input**: Mọi controller route có `@UseGuards(JwtAuthGuard, PermissionsGuard)` + decorator quyền cụ thể; không nhận `userId` hoặc `timestamp` từ client body.
4. **Kiểm tra build & typecheck**: Chạy `npx tsc --noEmit` (FE/BE) và test các kịch bản chính + kịch bản biên/từ chối quyền (negative test: 401/403).

---

## 3. Tài liệu tham chiếu chuyên sâu (`references/`)
- [ALCOA+ Technical Controls (Prisma / NestJS / Next.js)](./references/alcoa-plus-controls.md)
- [ICH Q9(R1) Quality Risk Management Matrix & Change Template](./references/ich-q9-r1-risk-matrix.md)
- [GAMP 5 (2nd Ed.) CSA, Security & Periodic Review Checklist](./references/gamp5-csv-csa-checklist.md)
