# ALCOA+ Technical Controls (Prisma / NestJS / Next.js)

Tài liệu này ánh xạ từng nguyên tắc trong **ALCOA+** (FDA Data Integrity, EU GMP Annex 11, WHO TRS 1033 Annex 4) thành chuẩn thiết kế cụ thể cho hệ thống SCB.

---

## 1. Bảng ánh xạ 9 nguyên tắc ALCOA+ sang kỹ thuật

| Nguyên tắc | Yêu cầu GxP | Triển khai kỹ thuật bắt buộc trong SCB |
| :--- | :--- | :--- |
| **A — Attributable** (Quy trách nhiệm được) | Biết chính xác **ai** thực hiện hành động gì và **khi nào**. Không dùng tài khoản chung. | - Lấy `actorId = req.user.id` từ JWT đã xác thực ở Backend.<br>- Bảng GxP có `created_by_id`, `updated_by_id`, `deleted_by_id`.<br>- Bảng `audit_log` lưu `actor_id`, `actor_email`, `actor_name`, `ip_address`, `user_agent`. |
| **L — Legible** (Rõ ràng, đọc được) | Dữ liệu và audit trail phải dễ đọc cho con người suốt vòng đời lưu trữ (5–10+ năm). | - Lưu UTF-8 (`utf8mb4`), lưu cả mã (`ma_loai`) và nhãn dễ đọc hoặc join tham chiếu không bị mất khi danh mục ngưng hoạt động.<br>- Audit Trail hiển thị rõ tên trường tiếng Việt, giá trị cũ → giá trị mới, không chỉ lưu ID khó hiểu. |
| **C — Contemporaneous** (Đồng thời) | Ghi nhận ngay tại thời điểm sự kiện diễn ra; không lùi ngày hay sửa timestamp. | - Timestamp `created_at` / `updated_at` / `deleted_at` sinh tự động từ Server/DB theo chuẩn **UTC** (`@default(now())`), hiển thị theo múi giờ `Asia/Ho_Chi_Minh` ở UI.<br>- Máy chủ cấu hình đồng bộ NTP; không cho client gửi đè timestamp hệ thống. |
| **O — Original** (Nguyên bản / True Copy) | Giữ nguyên bản gốc đầu tiên hoặc bản sao xác thực (True Copy) kèm chứng cứ toàn vẹn. | - Không ghi đè file gốc khi thay thế tài liệu: tạo bản ghi phiên bản mới (`so_phien_ban + 1`) và gắn cờ bản cũ (`tai_lieu_hien_hanh = false`).<br>- Tính và lưu `sha256_hash` ngay khi nhận file upload; kiểm tra lại hash khi tải/kiểm toán nếu cần xác thực True Copy. |
| **A — Accurate** (Chính xác) | Dữ liệu đúng thực tế, có kiểm tra hợp lệ đầu vào và ghi lý do mọi chỉnh sửa. | - Validate chặt bằng NestJS DTO (`class-validator`) + `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.<br>- Ràng buộc logic ngày (`ngay_het_han >= ngay_cap`), kiểm tra trùng mã duy nhất.<br>- Yêu cầu nhập `reason_for_change` khi chỉnh sửa trường trọng yếu (số công bố, ngày hết hạn, trạng thái hiệu lực) hoặc khi xóa mềm/thu hồi. |
| **+C — Complete** (Đầy đủ) | Toàn bộ dữ liệu kể cả bản cũ, bản sửa, bản xóa mềm và metadata đều còn đầy đủ. | - **Cấm xóa cứng** dữ liệu GxP.<br>- Áp dụng Soft Delete (`deleted_at DateTime?`, `deleted_by_id Int?`, `delete_reason String?`).<br>- Mọi truy vấn danh sách chuẩn lọc `deleted_at: null`; QA/Admin có màn hình xem dữ liệu đã xóa mềm và lịch sử đầy đủ. |
| **+C — Consistent** (Nhất quán) | Trình tự thời gian và quan hệ dữ liệu logic, nhất quán giữa các bảng. | - Sử dụng `prisma.$transaction(...)` cho mọi thao tác cập nhật đa bảng (ví dụ: cập nhật GCN + lưu bản cũ vào `gcn_lich_su_duy_tri` + ghi `audit_log`).<br>- Dùng `version Int @default(1)` (Optimistic Locking) nếu nhiều người cùng chỉnh sửa một bản ghi quan trọng để tránh ghi đè mù. |
| **+E — Enduring** (Bền vững) | Dữ liệu không mất theo thời gian, có chiến lược sao lưu & lưu trữ dài hạn. | - Backup tự động hàng ngày (DB dump + thư mục `uploads/`), lưu bản sao ngoại vi (off-site) có mã hóa.<br>- Kiểm thử khôi phục (Restore Drill) định kỳ ít nhất 6 tháng/lần và ghi biên bản.<br>- Chính sách lưu giữ (Retention Policy) tuân thủ quy định dược phẩm tối thiểu 5–10 năm sau khi hồ sơ/GCN hết hiệu lực. |
| **+A — Available** (Sẵn sàng truy xuất) | Sẵn sàng cung cấp nhanh, đầy đủ, có thể tìm kiếm/xuất báo cáo khi thanh tra GMP/GDP/ISO. | - Hỗ trợ lọc Audit Trail theo thời gian, người dùng, đối tượng, hành động.<br>- Hỗ trợ xuất báo cáo/Audit Trail (CSV/PDF/Excel) kèm thời điểm xuất, người xuất và bộ lọc áp dụng. |

---

## 2. Mẫu Prisma Schema chuẩn GxP

### 2.1. Trường bắt buộc cho mọi bảng dữ liệu GxP
```prisma
  // Attributable & Contemporaneous
  created_by_id   Int?
  updated_by_id   Int?
  created_at      DateTime  @default(now())
  updated_at      DateTime  @updatedAt

  // Complete (Soft Delete — cấm hard delete)
  deleted_at      DateTime?
  deleted_by_id   Int?
  delete_reason   String?   @db.Text

  // Consistent (Optimistic Locking — khuyến nghị cho thực thể trọng yếu)
  row_version     Int       @default(1)
```

### 2.2. Trường bắt buộc cho tệp đính kèm (True Copy / File Integrity)
```prisma
  file_name       String    @db.VarChar(500)
  storage_path    String    @db.VarChar(2000)
  mime_type       String    @db.VarChar(150)
  file_size       Int
  sha256_hash     String    @db.Char(64)
  version_no      Int       @default(1)
  is_current      Boolean   @default(true)
  uploaded_by_id  Int
  uploaded_at     DateTime  @default(now())
```

### 2.3. Bảng Audit Trail tập trung bất biến (`gxp_audit_log`)
```prisma
model gxp_audit_log {
  id                BigInt    @id @default(autoincrement())
  module            String    @db.VarChar(50)   // HO_SO, GIAY_CHUNG_NHAN, RBAC, AUTH, SETTINGS
  entity_type       String    @db.VarChar(100)  // giay_chung_nhan, ho_so_chung, vai_tro...
  entity_id         String    @db.VarChar(100)
  action            String    @db.VarChar(50)   // CREATE, UPDATE, SOFT_DELETE, RESTORE, APPROVE, FILE_UPLOAD, LOGIN_FAIL
  actor_id          Int?
  actor_email       String?   @db.VarChar(200)
  actor_name        String?   @db.VarChar(200)
  old_value         Json?
  new_value         Json?
  changed_fields    Json?                        // Danh sách tên trường thay đổi
  reason_for_change String?   @db.Text
  ip_address        String?   @db.VarChar(64)
  user_agent        String?   @db.VarChar(500)
  created_at        DateTime  @default(now())

  @@index([module, entity_type, entity_id])
  @@index([actor_id])
  @@index([action])
  @@index([created_at])
}
```
> **Lưu ý bảo vệ cấp Database**: Trên môi trường PROD, tài khoản DB của ứng dụng chỉ nên được cấp quyền `SELECT, INSERT` trên bảng `gxp_audit_log` (thu hồi quyền `UPDATE, DELETE, TRUNCATE`) để đảm bảo tính bất biến ở tầng CSDL.

---

## 3. Mẫu Service Transaction chuẩn (Soft Delete + Audit Trail)

```ts
async softDelete(
  id: number,
  reason: string,
  actor: { id: number; email: string; ho_ten: string },
  meta: { ip?: string; userAgent?: string },
) {
  if (!reason || reason.trim().length < 5) {
    throw new BadRequestException('Bắt buộc nhập lý do xóa (tối thiểu 5 ký tự) theo quy chuẩn ALCOA+');
  }

  return this.prisma.$transaction(async (tx) => {
    const existing = await tx.giay_chung_nhan.findFirst({
      where: { id, deleted_at: null },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy bản ghi');

    const deletedAt = new Date();
    const updated = await tx.giay_chung_nhan.update({
      where: { id },
      data: {
        deleted_at: deletedAt,
        deleted_by_id: actor.id,
        delete_reason: reason.trim(),
      },
    });

    await tx.gxp_audit_log.create({
      data: {
        module: 'GIAY_CHUNG_NHAN',
        entity_type: 'giay_chung_nhan',
        entity_id: String(id),
        action: 'SOFT_DELETE',
        actor_id: actor.id,
        actor_email: actor.email,
        actor_name: actor.ho_ten,
        old_value: existing as any,
        new_value: { deleted_at: deletedAt, delete_reason: reason.trim() },
        changed_fields: ['deleted_at', 'deleted_by_id', 'delete_reason'],
        reason_for_change: reason.trim(),
        ip_address: meta.ip ?? null,
        user_agent: meta.userAgent ?? null,
      },
    });

    return updated;
  });
}
```
