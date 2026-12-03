# ĐẶC TẢ HIỆN THỰC: THANH TOÁN GÓI CƯỚC & GIẤY PHÉP SỬ DỤNG ÂM NHẠC (MVP)

**Dự án:** Nền tảng Cấp phép & Phân phối Âm nhạc Thương mại B2B
**Phạm vi:** Giai đoạn Local MVP (Next.js + Node.js/Express + PostgreSQL + Docker Compose)
**Cơ sở pháp lý:** Tuân thủ Nghị định 134/2026/NĐ-CP (hiệu lực từ 01/7/2026)

---

## 1. Mảng Tiền mua gói & Dòng tiền (Subscription & Payment)

### 1.1. Hiển thị & Chọn gói cước (Frontend - `/pricing`, `/checkout`)
* **Danh mục gói Subscription theo diện tích kinh doanh:**
  * **Starter:** Diện tích dưới $50\text{ m}^2$ — `1.500.000 VNĐ/năm` (`125.000 VNĐ/tháng`).
  * **Business:** Diện tích từ $50 - 150\text{ m}^2$ — `4.200.000 VNĐ/năm` (`350.000 VNĐ/tháng`).
  * **Enterprise:** Diện tích trên $150\text{ m}^2$ hoặc chuỗi — `7.200.000 VNĐ/cơ sở/năm`.
  * **Project (Pay-per-project):** Tùy chọn mua lẻ giấy phép đồng bộ cho TVC, sự kiện (`500.000 - 3.000.000 VNĐ/bài`).
* **Thu thập thông tin pháp lý tại `/checkout`:**
  * Bắt buộc nhập: **Tên cơ sở kinh doanh/Quán**, **Địa chỉ cơ sở**, **Mã số thuế (MST)** để phục vụ xuất hóa đơn VAT và in trực tiếp lên Giấy chứng nhận bản quyền.

### 1.2. Xử lý Thanh toán (Backend - Mock Payment cho MVP)
* **Khởi tạo giao dịch:** Tạo bản ghi trong bảng `transactions` với trạng thái mặc định `pending` khi khách hàng bấm đặt mua.
* **Tính giá phía Backend (Server-side Pricing):** Tuyệt đối không tin tưởng số tiền gửi lên từ Frontend; Backend luôn tự truy vấn `price` và `duration_months` từ bảng `subscriptions` theo `sub_id`.
* **Xác nhận thanh toán & Idempotency:**
  * Ở giai đoạn MVP, sử dụng nút giả lập **"Xác nhận đã chuyển khoản"** (Mock trigger) để kích hoạt luồng thanh toán thành công (kiến trúc sẵn sàng thay bằng Webhook cổng thanh toán thật sau này).
  * Đảm bảo tính **Idempotency**: nếu người dùng hoặc webhook gọi xác nhận lặp lại nhiều lần cho cùng một đơn hàng đã `active`, hệ thống bỏ qua và không sinh trùng giao dịch hay trùng file PDF.
* **Kích hoạt thời hạn:** Cập nhật trạng thái giao dịch sang `active`, tự động tính `start_date` (thời điểm hiện tại) và `end_date` (cộng theo `duration_months`).

### 1.3. Phân tách Dòng tiền & Tính Quỹ bản quyền (Royalty Logic)
* **Tách bạch nguồn thu theo luật:**
  * **Phí quản lý nền tảng (Platform Fee):** Tối đa $40\%$ trong 5 năm đầu (giảm xuống $30\%$ từ năm 6–10 và $25\%$ từ năm 11).
  * **Quỹ bản quyền (Royalty Pool):** Tối thiểu $60\%$ dành riêng để chi trả cho nghệ sĩ/chủ sở hữu quyền.
* **Tracking lượt phát hợp lệ (Anti-fraud Rules):**
  * Chỉ ghi nhận vào bảng `play_logs` khi bài hát chạy liên tục **lớn hơn 30 giây** và không ở trạng thái tắt tiếng (mute).
  * Áp dụng **giới hạn trần (Capping)**: mỗi tài khoản khách hàng (`client_id`) chỉ được tính tối đa $3 - 5$ lượt phát hợp lệ/ngày cho cùng một bài hát nhằm ngăn chặn hành vi treo máy cày lượt.
* **Công thức chia tiền Pro-rata:**
  $$\text{Doanh thu Bài hát } i = \text{Quỹ bản quyền kỳ} \times \frac{\text{Tổng lượt phát hợp lệ của Bài hát } i}{\text{Tổng lượt phát hợp lệ toàn hệ thống}}$$
* **Quyết toán nghệ sĩ:** Chia tiếp theo tỷ lệ đồng sở hữu (`royalty_splits`), khấu trừ thuế TNCN tại nguồn, áp dụng ngưỡng rút tiền tối thiểu (ví dụ `200.000 VNĐ`) và lưu lịch sử đối soát vào bảng `payouts`.

---

## 2. Mảng Giấy phép sử dụng âm nhạc (Licensing & E-Certificate)

### 2.1. Tự động sinh Giấy chứng nhận điện tử - PDF (Backend)
* **Kích hoạt tự động:** Ngay khi giao dịch chuyển sang trạng thái `active`, hệ thống gọi PDF Service để render Giấy chứng nhận.
* **Nội dung bắt buộc trên template (Tông màu Nâu `#5D4037` - Trắng `#FBF9F6`):**
  * Mã giấy phép duy nhất (`certificate_code`).
  * Tên cơ sở kinh doanh, Địa chỉ, Mã số thuế.
  * Tên gói cước & Diện tích áp dụng.
  * Thời hạn hiệu lực (`start_date` đến `end_date`).
  * **Mã QR Code** trỏ trực tiếp tới trang xác thực công khai.
* **Lưu trữ:** Lưu file PDF vào Docker Volume chung và cập nhật đường dẫn tải về vào trường `transactions.pdf_url`.

### 2.2. Trang Tra cứu & Xác thực công khai (QR Verification)
* **Route công khai:** `/verify/[certificate_code]` (không yêu cầu đăng nhập).
* **Chức năng:** Khi cơ quan thanh tra hoặc chủ quán quét mã QR trên bản in/PDF, hệ thống truy vấn dữ liệu thời gian thực và hiển thị rõ:
  * Trạng thái: **Hợp lệ (Active)** hoặc **Hết hạn (Expired)**.
  * Tên cơ sở kinh doanh, phạm vi diện tích và ngày hết hạn.

### 2.3. Kho quản lý Giấy chứng nhận (Frontend - `/certificates`)
* Hiển thị bảng lịch sử toàn bộ gói cước khách hàng đã mua.
* Cho phép xem trạng thái hiệu lực, tải lại file PDF bất cứ lúc nào và thao tác gia hạn khi sắp hết hạn.

### 2.4. Kiểm soát quyền phát nhạc thực tế (License Enforcement)
* **Xác thực tại API Stream (`GET /api/v1/songs/stream/{id}`):**
  * Middleware bắt buộc kiểm tra đồng thời: **JWT Token hợp lệ** VÀ **User có ít nhất một giao dịch `active` còn hạn (`end_date >= CURRENT_DATE`)**.
  * Nếu không đạt điều kiện: trả về HTTP `403 Forbidden` và từ chối trả luồng âm thanh.
* **Chống tải lậu cơ bản (Frontend Web Player):**
  * Trả dữ liệu dạng Chunked Audio Stream (HTTP `206 Partial Content`), không phơi bày đường dẫn vật lý của file `.mp3`.
  * Chặn chuột phải (`onContextMenu`) trên toàn khu vực Web Player.

---

## 3. Cơ sở dữ liệu cốt lõi (PostgreSQL Schema)

| Bảng | Vai trò chính | Các trường dữ liệu cốt lõi |
| :--- | :--- | :--- |
| `subscriptions` | Danh mục gói cước | `id`, `name`, `max_area_m2`, `price`, `duration_months` |
| `transactions` | Đơn hàng & Giấy phép | `id`, `client_id`, `sub_id`, `business_name`, `tax_code`, `business_address`, `certificate_code`, `status` (`pending`/`active`/`expired`), `start_date`, `end_date`, `pdf_url` |
| `play_logs` | Nhật ký phát hợp lệ | `id`, `song_id`, `client_id`, `played_at` |
| `royalty_splits` | Tỷ lệ đồng sở hữu bài hát | `id`, `song_id`, `user_id`, `share_percentage` (tổng $= 100\%$) |
| `payouts` | Lịch sử quyết toán nghệ sĩ | `id`, `artist_id`, `period_month`, `total_valid_plays`, `gross_amount`, `platform_fee`, `tax_withheld`, `net_amount`, `status` (`pending`/`paid`) |

---

## 4. Phân công Hiện thực (Team Assignment)

| Thành viên | Vai trò | Hạng mục phụ trách trực tiếp |
| :--- | :--- | :--- |
| **Dev 2** | FE - B2B Storefront | Trang `/pricing`, `/checkout` (nhập thông tin quán & MST), `/certificates` (tải PDF) và trang tra cứu công khai `/verify/[code]`. |
| **Dev 3** | FE - Web Player | Gửi JWT khi gọi Stream, xử lý thông báo khi bị chặn do hết hạn gói, kích hoạt API `/track-play` sau mốc 30 giây. |
| **Dev 5** | FE - Admin Portal | Bảng theo dõi giao dịch và danh sách giấy phép toàn hệ thống; nút kích hoạt hoặc thu hồi giấy phép thủ công khi có sự cố. |
| **Dev 7** | BE - Storage & Stream | Middleware kiểm tra gói `active` còn hạn trước khi trả audio stream (HTTP 206). |
| **Dev 8** | BE - Payment & Sub | API CRUD gói cước, API tạo đơn & Mock Payment (tính giá phía Backend, đảm bảo Idempotency), logic chuyển trạng thái `expired`. |
| **Dev 9** | BE - PDF Service | Module render PDF E-Certificate kèm QR Code, lưu vào Docker Volume, viết API công khai `/api/v1/certificates/verify/{code}`. |
| **Dev 10** | BE - Tracking & Royalty | API `/track-play` kèm luật chống gian lận (capping), API đối soát và tính toán chia Quỹ bản quyền theo `royalty_splits`. |
| **Dev 11** | QA - E2E Automation | Kịch bản Cypress/Playwright: Đăng nhập $\rightarrow$ Mua gói $\rightarrow$ Xác nhận thanh toán $\rightarrow$ Tải PDF $\rightarrow$ Quét mã Verify ra `Active` $\rightarrow$ Vào Player phát nhạc thành công. |

---

## 5. Checklist Nghiệm thu MVP (Acceptance Criteria)

- [ ] Khách hàng chọn được gói cước, nhập thông tin pháp lý và hoàn tất thanh toán giả lập mà không bị tạo trùng đơn khi bấm nhiều lần.
- [ ] File PDF Giấy chứng nhận được sinh tự động, hiển thị đúng tên quán, thời hạn và chứa mã QR hoạt động được.
- [ ] Trang `/verify/[certificate_code]` truy cập được không cần đăng nhập và hiển thị chính xác trạng thái `Active` / `Expired`.
- [ ] Tài khoản chưa mua gói hoặc hết hạn bị chặn ở API Stream (`403 Forbidden`); tài khoản có gói `Active` phát nhạc mượt mà.
- [ ] Phát nhạc trên 30 giây ghi nhận đúng 1 bản ghi vào `play_logs` và bị chặn tính thêm khi vượt ngưỡng capping trong ngày.
