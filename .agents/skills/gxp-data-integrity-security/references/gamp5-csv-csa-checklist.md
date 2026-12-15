# GAMP 5 (2nd Edition) — CSA, Security & Lifecycle Checklist

Tài liệu áp dụng **ISPE GAMP 5 Second Edition (2022)** và tư duy **Computer Software Assurance (CSA — Critical Thinking)** cho hệ thống SCB (DKPharma).

---

## 1. Phân loại phần mềm theo GAMP 5 cho hệ thống SCB

| Thành phần | GAMP Category | Ý nghĩa & Chiến lược kiểm soát |
| :--- | :---: | :--- |
| Windows/Linux OS, Node.js, MySQL, Nginx, Docker | **Cat 1** (Infrastructure) | Quản lý qua quy trình IT Infrastructure Qualification (phiên bản ổn định, vá lỗi bảo mật, NTP, Backup/Restore). |
| Next.js, NestJS, Prisma, Tailwind CSS, shadcn/ui | **Cat 1 / 3** (Framework & COTS libs) | Khóa phiên bản (`package-lock.json`), quét lỗ hổng `npm audit`, không tự sửa core framework. |
| **Ứng dụng SCB (Backend API + Frontend UI)** | **Cat 5** (Custom Application) | Tự phát triển theo nghiệp vụ DKPharma → Yêu cầu đầy đủ: kiểm soát mã nguồn (Git), Code Review, đánh giá rủi ro theo từng tính năng (ICH Q9(R1)), và kiểm thử dựa trên rủi ro (CSA). |

---

## 2. Tư duy phản biện & Chiến lược kiểm thử (GAMP 5 2nd Ed. / CSA)

Thay vì viết tài liệu giấy tờ dàn trải không tạo giá trị, tập trung nỗ lực xác minh vào chức năng có rủi ro cao:

| Mức rủi ro tính năng | Loại hình kiểm thử (Testing Approach) | Bằng chứng cần lưu (Evidence) |
| :--- | :--- | :--- |
| **Rủi ro CAO** (Auth/RBAC, Audit Trail, Soft Delete, Hiệu lực/Hết hạn, Upload/Versioning) | **Robust Scripted Testing** (Unit/Integration test tự động + kịch bản chi tiết gồm cả Positive & Negative cases) | Kết quả test pass/fail, log API/Audit Trail, ảnh chụp/bản ghi thực thi, người review phê duyệt PR. |
| **Rủi ro TRUNG BÌNH** (CRUD trường phụ, bộ lọc, xuất báo cáo, danh mục) | **Limited Scripted / Hybrid Testing** (Kịch bản ngắn tập trung luồng chính + kiểm tra quyền) | Checklist kiểm thử trong PR + kết quả `tsc`/`build`. |
| **Rủi ro THẤP** (UI/CSS, bố cục, nhãn hiển thị) | **Unscripted / Ad-hoc / Exploratory Testing** | Xác nhận build pass và kiểm tra trực quan trên trình duyệt. |

---

## 3. Checklist Bảo mật (Security Controls — GAMP 5 / Annex 11 / OWASP)

### 3.1. Xác thực & Quản lý phiên (Authentication & Session)
- [ ] Mật khẩu người dùng lưu bằng thuật toán băm mạnh (`bcrypt` / `argon2`, salt riêng); cấm lưu plain-text hoặc MD5/SHA1.
- [ ] JWT `JWT_SECRET` lấy từ biến môi trường mạnh (>= 32 ký tự ngẫu nhiên), **tuyệt đối không commit `.env` lên Git**.
- [ ] Có thời hạn phiên (Session Timeout / Inactivity Timeout) phù hợp môi trường GxP (khuyến nghị tự động đăng xuất hoặc yêu cầu xác thực lại khi không hoạt động quá 30 phút).
- [ ] Giới hạn số lần đăng nhập sai (Rate Limiting / Account Lockout tạm thời) và ghi log `LOGIN_FAILED` kèm IP.
- [ ] Tài khoản nghỉ việc/vô hiệu hóa (`trang_thai = false`) bị chặn ngay ở `JwtStrategy.validate()`, không đợi token hết hạn.

### 3.2. Phân quyền & Tách bạch trách nhiệm (Authorization & SoD)
- [ ] Áp dụng `deny-by-default`: mọi endpoint (trừ `/auth/login`, `/health`) đều yêu cầu `JwtAuthGuard`.
- [ ] Kiểm tra quyền chi tiết theo từng module và hành động (`HO_SO:*`, `GCN:*`, `SETTINGS:*`, `TAI_LIEU:<NHOM>:<ACTION>`).
- [ ] Chống IDOR: nếu user không có quyền xem nhóm tài liệu hoặc phòng ban cụ thể, Backend phải lọc/từ chối trả về cả danh sách lẫn chi tiết (`GET /:id`).
- [ ] Thay đổi vai trò/quyền của người dùng (`ASSIGN_ROLE`, `UPDATE_ROLE_PERMISSIONS`) bắt buộc ghi Audit Trail đầy đủ quyền cũ và quyền mới.

### 3.3. Bảo vệ dữ liệu & Giao tiếp (Data & Transport Security)
- [ ] Bật HTTPS/TLS (>= TLS 1.2) trên môi trường staging/production; bật `HttpOnly`, `Secure`, `SameSite=Lax/Strict` cho cookie xác thực.
- [ ] CORS chỉ cho phép đúng danh sách origin hợp lệ (không mở `origin: '*'` kèm `credentials: true`).
- [ ] Bật HTTP Security Headers (`helmet`: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `CSP`).
- [ ] Dữ liệu nhạy cảm trong DB (như `cau_hinh_smtp.pass`) phải mã hóa bằng AES-256-GCM trước khi lưu và **không bao giờ trả mật khẩu thật** ra API response (chỉ trả cờ `has_password: true` hoặc chuỗi che `********`).

### 3.4. Bảo mật Upload & Quản lý tệp
- [ ] Kiểm tra đồng thời: phần mở rộng file (whitelist `.pdf, .doc, .docx, .xls, .xlsx, .png, .jpg, .jpeg`), `Content-Type`, và **magic bytes** thực tế.
- [ ] Giới hạn dung lượng tối đa (VD: 50MB) và tổng số file mỗi request.
- [ ] Đổi tên file lưu trên đĩa bằng UUID/timestamp an toàn (không dùng trực tiếp `originalname` làm path để chống Path Traversal `../`).
- [ ] Không cho phép thực thi file trong thư mục `uploads/`; trả header `Content-Disposition` phù hợp và `X-Content-Type-Options: nosniff`.
- [ ] Tính và lưu `sha256_hash` ngay lúc upload.

### 3.5. Xác thực đầu vào & Chống Injection
- [ ] Bật `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` toàn cục ở NestJS; thay thế dần `dto: any` bằng DTO class tường minh.
- [ ] Chỉ sử dụng Prisma parameterized queries; nếu dùng `$queryRaw`, bắt buộc dùng tagged template literal `Prisma.sql`, tuyệt đối không nối chuỗi với input người dùng.
- [ ] Không render HTML chưa lọc (`dangerouslySetInnerHTML`) từ dữ liệu người dùng ở Frontend.

---

## 4. Vận hành, Quản lý Thay đổi & Đánh giá Định kỳ (Lifecycle)

1. **Quản lý thay đổi (Change Control)**:
   - Mọi thay đổi lên PROD đều qua nhánh Git riêng + Pull Request + đánh giá tác động rủi ro (ICH Q9(R1)) + kiểm thử trên môi trường UAT/Staging trước khi deploy.
   - Ghi nhận migration DB rõ ràng (`prisma migrate deploy`, không chạy `db push --force-reset` trên PROD).
2. **Quản lý sự cố & Sai lệch (Incident & Deviation)**:
   - Mọi lỗi ảnh hưởng toàn vẹn dữ liệu, lỗi cronjob cảnh báo hoặc nghi ngờ truy cập trái phép phải được ghi nhận, phân tích nguyên nhân gốc (RCA) và khắc phục (CAPA).
3. **Sao lưu & Khôi phục (Backup & Disaster Recovery)**:
   - Backup tự động hằng ngày cả MySQL DB và thư mục `uploads/`.
   - Kiểm tra tính toàn vẹn file backup (checksum) và diễn tập khôi phục định kỳ 6 tháng/lần.
4. **Rà soát định kỳ (Periodic Review — tối thiểu hằng năm hoặc sau thay đổi lớn)**:
   - Rà soát danh sách người dùng và phân quyền RBAC (thu hồi tài khoản nhân sự đã nghỉ việc/chuyển bộ phận).
   - Rà soát Audit Trail các sự kiện trọng yếu (`SOFT_DELETE`, `ROLE_CHANGE`, `LOGIN_FAILED`, thay đổi ngày hết hạn).
   - Rà soát lỗ hổng bảo mật thư viện (`npm audit`) và tình trạng đồng bộ thời gian NTP / Backup.
