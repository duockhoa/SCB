# ICH Q9(R1) — Quality Risk Management (QRM) cho hệ thống SCB

Tài liệu áp dụng **ICH Q9(R1) (2023)** vào quản lý rủi ro chất lượng phần mềm, bảo mật và toàn vẹn dữ liệu. Trọng tâm của bản sửa đổi **R1** gồm 4 điểm chính:
1. **Formality in QRM**: Mức độ trang trọng của đánh giá rủi ro phải tương xứng với mức độ phức tạp, bất định và rủi ro (không làm quá nặng cho thay đổi nhỏ, không làm sơ sài cho thay đổi trọng yếu).
2. **Minimizing Subjectivity**: Giảm thiểu tính chủ quan khi chấm điểm rủi ro bằng tiêu chí định lượng rõ ràng, bằng chứng kỹ thuật và rà soát chéo.
3. **Risk-Based Decision Making**: Quyết định kỹ thuật dựa trên dữ liệu và rủi ro thực tế đến bệnh nhân/chất lượng/tuân thủ pháp lý.
4. **Hazard Identification & Lifecycle Review**: Nhận diện mối nguy liên tục trong suốt vòng đời vận hành (không chỉ làm một lần lúc go-live).

---

## 1. Thang điểm định lượng giảm thiểu chủ quan (ICH Q9(R1))

### 1.1. Mức độ nghiêm trọng — Severity (S)
| Điểm | Mức | Tiêu chí khách quan cho SCB |
| :---: | :--- | :--- |
| **3** | **Cao (High)** | - Mất/sai lệch dữ liệu pháp lý không thể khôi phục (hard delete, ghi đè không lưu vết).<br>- Lọt lộ/truy cập trái phép tài liệu mật hoặc chiếm quyền Admin.<br>- Bỏ sót cảnh báo hết hạn dẫn đến lưu hành sản phẩm/vận hành nhà máy hết hạn GMP/GDP/Số công bố. |
| **2** | **Trung bình (Medium)** | - Sai lệch dữ liệu nhưng phát hiện và khôi phục được qua Audit Trail/backup.<br>- Chậm trễ cảnh báo hoặc hiển thị sai thống kê Dashboard nhưng dữ liệu gốc vẫn đúng.<br>- Lỗi chức năng gián đoạn tạm thời (< 4 giờ) có phương án dự phòng. |
| **1** | **Thấp (Low)** | - Lỗi hiển thị UI thuần túy, chính tả, bố cục không làm sai nghĩa dữ liệu pháp lý.<br>- Ảnh hưởng trải nghiệm người dùng nhỏ, không tác động Data Integrity hay Security. |

### 1.2. Khả năng xảy ra — Probability (P)
| Điểm | Mức | Tiêu chí khách quan |
| :---: | :--- | :--- |
| **3** | **Cao (High)** | Chức năng dùng hàng ngày, thao tác nhập tay nhiều, hoặc tiếp xúc trực tiếp với internet/upload/auth chưa có kiểm soát tự động. |
| **2** | **Trung bình (Medium)** | Chức năng dùng định kỳ (tuần/tháng), đã có kiểm soát một phần (validate cơ bản hoặc chỉ nhóm người dùng nội bộ). |
| **1** | **Thấp (Low)** | Chỉ xảy ra trong tình huống đặc biệt, đã có kiểm soát tự động nhiều lớp (RBAC + DTO + DB constraint + transaction). |

### 1.3. Khả năng phát hiện — Detectability (D)
| Điểm | Mức | Tiêu chí khách quan |
| :---: | :--- | :--- |
| **3** | **Khó phát hiện (Low)** | Lỗi âm thầm (silent failure), không có log/alert/hash kiểm chứng, chỉ phát hiện khi thanh tra hoặc đã quá hạn. |
| **2** | **Phát hiện gián tiếp (Medium)** | Phát hiện được khi rà soát định kỳ (Audit Trail review, đối chiếu báo cáo) hoặc người dùng báo lỗi sau đó. |
| **1** | **Phát hiện ngay (High)** | Hệ thống chặn tức thời bằng validation/exception, cảnh báo tự động hoặc kiểm thử tự động (CI/unit test) phát hiện ngay. |

---

## 2. Phân loại Mức Rủi Ro & Mức Độ Trang Trọng (Formality)

Tính **Risk Score = S × P** (và cân nhắc **D** để quyết định kiểm soát phát hiện):
- **Rủi ro CAO (`S = 3` bất kể P, hoặc `S × P >= 6`)**:
  - **Formality**: **High (Chính thức)** — Bắt buộc lập đánh giá rủi ro (FMEA/Risk Table), thiết kế biện pháp kiểm soát kỹ thuật trước khi code, viết Scripted Test (kịch bản + bằng chứng Pass/Fail), QA/Owner phê duyệt trước khi lên PROD.
- **Rủi ro TRUNG BÌNH (`S × P = 3..4` và `S < 3`)**:
  - **Formality**: **Medium (Trung bình)** — Checklist rủi ro rút gọn trong PR/Change ticket, code review bắt buộc, test chức năng cốt lõi + kiểm tra quyền.
- **Rủi ro THẤP (`S × P = 1..2`)**:
  - **Formality**: **Low (Tinh gọn)** — Unscripted / Exploratory testing + đảm bảo `tsc` & `build` pass.

---

## 3. Ma trận rủi ro tham chiếu sẵn cho các module SCB

| Mã | Mối nguy (Hazard) trong SCB | S | P | D | Mức | Biện pháp giảm thiểu bắt buộc (Control Measures) |
| :--- | :--- | :-: | :-: | :-: | :---: | :--- |
| **R-01** | Xóa vĩnh viễn Hồ sơ Công bố hoặc Giấy chứng nhận làm mất bằng chứng pháp lý | 3 | 2 | 3 | **CAO** | Chuyển sang Soft Delete (`deleted_at`, `deleted_by_id`, `delete_reason`), thu hồi quyền xóa cứng, ghi Audit Trail bất biến. |
| **R-02** | Thay thế file GCN/Hồ sơ ghi đè mất bản cũ hoặc file bị chỉnh sửa sau khi upload | 3 | 2 | 3 | **CAO** | Versioning bắt buộc (không ghi đè file cũ), lưu `sha256_hash`, kiểm tra hash khi cần xác thực True Copy. |
| **R-03** | Leo thang đặc quyền / truy cập trái phép API khi chỉ ẩn nút ở Frontend | 3 | 2 | 2 | **CAO** | Bắt buộc `JwtAuthGuard` + `PermissionsGuard` ở mọi controller Backend; test negative 401/403. |
| **R-04** | Sửa ngày hết hạn/số công bố sai hoặc không rõ ai sửa, lý do gì | 3 | 2 | 3 | **CAO** | Bắt buộc `reason_for_change` + Audit Trail lưu `old_value` / `new_value` trong cùng transaction. |
| **R-05** | Cronjob cảnh báo hết hạn / gửi mail lỗi âm thầm dẫn đến quá hạn GCN/Hồ sơ | 3 | 2 | 3 | **CAO** | Ghi log mỗi lần chạy cronjob (`success`/`failed`), cơ chế retry và gửi cảnh báo kỹ thuật khi cron lỗi. |
| **R-06** | Upload file độc hại / Path Traversal / vượt dung lượng | 3 | 2 | 2 | **CAO** | Whitelist phần mở rộng & magic bytes (PDF, DOCX, XLSX, PNG, JPG), đổi tên lưu trữ bằng UUID, giới hạn kích thước, phục vụ file qua endpoint có xác thực. |
| **R-07** | Tích hợp đồng bộ HRM / JWT hết hạn gây ghi đè phiên hoặc rò rỉ token | 3 | 2 | 2 | **CAO** | Tách biệt secret/cookie hoặc kiểm soát nghiêm ngặt interceptor, HttpOnly/Secure/SameSite cookie khi lên HTTPS PROD, không log token. |
| **R-08** | Lỗi lọc/hiển thị bảng dữ liệu hoặc biểu đồ Dashboard | 2 | 2 | 1 | **TB** | Đồng bộ công thức tính trạng thái từ Backend (Single Source of Truth), không tự tính lệch ở FE. |

---

## 4. Mẫu đánh giá nhanh cho mỗi Change Request (CR)

Dùng mẫu ngắn này khi đề xuất hoặc kiểm tra một thay đổi có rủi ro Trung bình/Cao:

```markdown
### Change Risk Assessment (ICH Q9(R1))
- **Thay đổi**: <Mô tả ngắn chức năng/sửa đổi>
- **Tác động GxP**: [Có / Không] — Module: <Hồ sơ / GCN / RBAC / File / Settings>
- **Đánh giá rủi ro trước kiểm soát**: S=<1-3>, P=<1-3>, D=<1-3> → Mức: <CAO / TB / THẤP>
- **Kiểm soát ALCOA+ & Security áp dụng**:
  - [ ] Soft Delete / Không xóa cứng
  - [ ] Audit Trail trong transaction (kèm old/new & reason_for_change)
  - [ ] Backend Guard RBAC & DTO validation (whitelist)
  - [ ] Kiểm soát file (SHA-256 / versioning / auth download)
- **Rủi ro tồn dư (Residual Risk)**: S=<1-3>, P=<1-3>, D=<1-3> → Chấp nhận được: [Có / Không]
- **Kế hoạch xác minh (GAMP 5 CSA)**: <Scripted / Unscripted + danh sách test case>
```
