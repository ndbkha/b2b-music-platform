# DANH SÁCH HẠNG MỤC CẦN SỬA ĐỔI & BỔ SUNG (REVISION CHECKLIST)

**Mục đích:** Vá 5 lỗ hổng pháp lý và nghiệp vụ cho bản đặc tả `payment_and_licensing_spec.md` nhằm đảm bảo tuân thủ Luật Sở hữu trí tuệ (Điều 26, 33), Nghị định 17/2023/NĐ-CP và các quy định cập nhật từ 01/7/2026.

---

## 1. Năm hạng mục nghiệp vụ & pháp lý cần sửa đổi

### 1.1. Tách bạch 2 lớp quyền (Quyền tác giả & Quyền liên quan)
* **Vấn đề hiện tại:** Bảng `songs` và `royalty_splits` chưa phân biệt giữa **Quyền tác giả** (nhạc sĩ) và **Quyền liên quan** (ca sĩ, nhà sản xuất bản ghi). Nếu bài hát chỉ có 1 trong 2 quyền, quán cafe vẫn có nguy cơ bị kiện từ bên còn lại.
* **Việc cần sửa:**
  * **Database:** Thêm cột `rights_clearance_type` (VD: `full_cleared`, `in_house`) và `auth_doc_url` (link hợp đồng/cam kết ủy quyền) vào bảng `songs`. Thêm cột `right_type` (`copyright` / `related_rights`) vào bảng `royalty_splits`.
  * **Frontend (Artist Portal):** Form upload bài hát bắt buộc thêm checkbox cam kết sở hữu đủ 2 lớp quyền và phần khai báo Split Sheet tách rõ 2 nhóm quyền.
  * **Frontend (Admin Portal):** Màn hình duyệt nhạc chỉ cho phép chuyển trạng thái sang `published` sau khi Admin xác nhận đã kiểm tra hồ sơ ủy quyền (`auth_doc_url`).

### 1.2. Ràng buộc giấy phép theo địa điểm (Single Active Stream)
* **Vấn đề hiện tại:** API Stream mới chỉ kiểm tra `status = active` theo `client_id`. Một chuỗi gồm nhiều chi nhánh có thể mua 1 gói Starter rồi đăng nhập cùng lúc ở nhiều địa điểm khác nhau.
* **Việc cần sửa:**
  * **Quy tắc nghiệp vụ:** Áp dụng cơ chế **1 Giấy phép = 1 luồng phát đồng thời** (`max_concurrent_streams = 1` cho gói đơn lẻ).
  * **Backend (Storage/Stream API):** Quản lý `active_session_id` (lưu trong DB hoặc bộ nhớ đệm). Khi có thiết bị thứ 2 cùng tài khoản yêu cầu phát nhạc, hệ thống tự động ngắt luồng thiết bị cũ hoặc trả mã lỗi chặn phát song song.

### 1.3. Miễn trừ phạm vi & Minh bạch danh mục tác phẩm
* **Vấn đề hiện tại:** Thiếu tuyên bố giới hạn trách nhiệm nếu quán mở nhạc ngoài hệ thống (như YouTube, Spotify) và thiếu trang công khai danh mục tác phẩm được ủy quyền theo quy định minh bạch.
* **Việc cần sửa:**
  * **PDF E-Certificate & Trang `/verify/[certificate_code]`:** Bổ sung bắt buộc 2 thông tin:
    1. *Điều khoản phạm vi:* Giấy chứng nhận chỉ có hiệu lực đối với các tác phẩm thuộc danh mục ủy quyền được phát trực tiếp qua **MusicB2B Web Player** tại đúng địa chỉ ghi trên giấy phép.
    2. Đường dẫn trỏ tới trang danh mục công khai `/catalog`.
  * **Frontend & Backend:** Bổ sung route công khai `/catalog` (không cần đăng nhập) hiển thị danh sách tên bài hát và tác giả/chủ sở hữu đang có trạng thái `published`.

### 1.4. Phạm vi áp dụng theo Khu vực địa lý (Hệ số vùng)
* **Vấn đề hiện tại:** Khung giá Nhà nước giảm mạnh tại các đô thị loại II ($50\%$) và loại III ($20\%$). Mức giá hiện tại chỉ tối ưu khi so với khung $100\%$ tại Hà Nội và TP.HCM.
* **Việc cần sửa:**
  * **Frontend (`/pricing`):** Ghi chú rõ phạm vi tối ưu của bảng giá hiện tại: *"Bảng giá tối ưu cho khu vực Hà Nội, TP.HCM và các đô thị loại I"*.
  * **Database:** Bổ sung sẵn cột `region_tier` (mặc định `tier_1`) vào bảng `subscriptions` để dễ dàng mở rộng bảng giá cho tỉnh lẻ ở giai đoạn sau mà không phải sửa lại cấu trúc DB.

### 1.5. Dấu vết kiểm toán (Audit Trail) cho chu kỳ quyết toán 6 tháng
* **Vấn đề hiện tại:** Bảng `payouts` thiếu mốc thời gian chi trả thực tế để chứng minh việc quyết toán không chậm quá 6 tháng; bảng `transactions` chưa chốt cứng tỷ lệ phí quản lý tại thời điểm giao dịch.
* **Việc cần sửa:**
  * **Database:**
    * Thêm `paid_at` (Timestamp) và `payment_ref` (Mã giao dịch ngân hàng) vào bảng `payouts`.
    * Thêm `platform_fee_rate` (VD: `0.40` cho $40\%$) vào bảng `transactions` để lưu vết cố định phục vụ kiểm toán độc lập (phòng trường hợp tỷ lệ trần giảm xuống $30\%$ sau năm thứ 5).

---

## 2. Tóm tắt cập nhật Database (PostgreSQL ERD)

| Bảng | Cột cần bổ sung | Kiểu dữ liệu gợi ý | Mục đích |
| :--- | :--- | :--- | :--- |
| `songs` | `rights_clearance_type` | `VARCHAR` / `ENUM` | Phân loại tình trạng sạch quyền (`full_cleared`, `in_house`). |
| `songs` | `auth_doc_url` | `TEXT` | Lưu đường dẫn file hợp đồng/cam kết ủy quyền của nghệ sĩ. |
| `royalty_splits` | `right_type` | `ENUM` | Phân tách `copyright` (quyền tác giả) và `related_rights` (quyền liên quan). |
| `subscriptions` | `region_tier` | `VARCHAR` (Default: `'tier_1'`) | Hỗ trợ mở rộng định giá theo hệ số khu vực địa lý. |
| `subscriptions` | `max_concurrent_streams` | `INTEGER` (Default: `1`) | Giới hạn số thiết bị được phép phát nhạc đồng thời trên 1 gói. |
| `transactions` | `platform_fee_rate` | `DECIMAL(4,2)` (Default: `0.40`) | Chốt cứng tỷ lệ phí quản lý tại thời điểm mua gói phục vụ kiểm toán. |
| `payouts` | `paid_at` | `TIMESTAMP` | Ghi nhận mốc thời gian chuyển khoản thực tế (đảm bảo dưới 6 tháng). |
| `payouts` | `payment_ref` | `VARCHAR` | Lưu mã giao dịch ngân hàng đối chiếu khi kiểm toán độc lập. |

---

## 3. Phân công thực hiện sửa đổi cho Team

* **[ ] Dev 6 (BE - Core DB & API Lead):**
  * Cập nhật lại file `init.sql` với toàn bộ 8 cột mới trong bảng trên.
  * Cập nhật API Contract (Postman/Swagger) cho các trường dữ liệu mới và bổ sung endpoint `GET /api/v1/catalog` (công khai).
* **[ ] Dev 2 (FE - B2B Storefront):**
  * Thêm dòng ghi chú phạm vi khu vực (Hà Nội/TP.HCM) trên trang `/pricing`.
  * Cập nhật trang `/verify/[certificate_code]` bổ sung điều khoản phạm vi phát nhạc và link sang `/catalog`.
  * Dựng trang công khai `/catalog` hiển thị danh sách bài hát đã được ủy quyền.
* **[ ] Dev 4 (FE - Artist Portal):**
  * Bổ sung checkbox cam kết đủ 2 lớp quyền, trường upload file hợp đồng ủy quyền và phân loại `right_type` trong form Upload/Split Sheet.
* **[ ] Dev 5 (FE - Admin Portal):**
  * Cập nhật giao diện duyệt bài hát: hiển thị link xem file cam kết ủy quyền (`auth_doc_url`) trước khi bấm `Published`.
* **[ ] Dev 7 (BE - Storage & Stream):**
  * Bổ sung logic kiểm tra `max_concurrent_streams` và `active_session_id` trong middleware của API Stream để chặn 1 tài khoản mở nhạc song song ở nhiều chi nhánh.
* **[ ] Dev 8 (BE - Payment & Sub):**
  * Khi tạo/kích hoạt giao dịch, tự động lưu `platform_fee_rate` (mặc định `0.40`) vào bảng `transactions`.
* **[ ] Dev 9 (BE - PDF Service):**
  * Cập nhật template PDF E-Certificate: chèn thêm dòng miễn trừ phạm vi phát nhạc (chỉ hợp lệ khi phát qua MusicB2B Web Player tại đúng địa chỉ) và đường dẫn trang `/catalog`.
* **[ ] Dev 10 (BE - Tracking & Royalty):**
  * Cập nhật API chi trả (`payouts`) yêu cầu nhập `paid_at` và `payment_ref` khi chuyển trạng thái sang `paid`.
* **[ ] Dev 11 (QA - E2E Automation):**
  * Bổ sung 2 test case mới: (1) Kiểm tra trang `/catalog` và `/verify/[code]` truy cập công khai thành công; (2) Kiểm tra thiết bị thứ 2 phát nhạc cùng tài khoản bị chặn hoặc ngắt luồng thiết bị cũ.
