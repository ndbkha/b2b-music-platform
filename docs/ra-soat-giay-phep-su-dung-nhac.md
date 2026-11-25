# Rà soát giấy phép sử dụng nhạc

Ngày kiểm tra: 25/11/2026. Mã nguồn: nhánh `fix/macos-swc-startup`. Database local đang dùng: bản thử nghiệm tạo trước đợt merge API chứng nhận. Không phát hành giấy phép hoặc sửa trạng thái đơn hàng trong lần rà soát này.

## Kết quả chính

**Chức năng PDF/QR đã có, nhưng chưa đủ dữ liệu để coi PDF hiện tại là giấy phép thương mại hoàn chỉnh.** Cần hoàn thiện hồ sơ quyền, pháp nhân cấp quyền, phạm vi, địa điểm và bằng chứng chấp thuận; thanh toán mô phỏng phải được phân biệt với thanh toán thật.

Bản nội dung đề xuất nằm tại [giay-phep-su-dung-nhac-du-thao.md](giay-phep-su-dung-nhac-du-thao.md), đã sửa theo yêu cầu gói 10 bài khác nhau, chung thời hạn và một chứng nhận chung kèm phụ lục. Đây là nội dung đề xuất; backend hiện vẫn cấp riêng theo từng bài. Phạm vi nhạc nền tại một cơ sở chưa phải phạm vi đã được khách hàng/chủ thể quyền chấp thuận. Xem [hướng dẫn lấy chứng nhận thử](huong-dan-mua-goi-10-va-chung-nhan.md).

## Những gì hệ thống đang làm

- `POST /api/payments/mock-checkout`: tạo subscription, giao dịch và chứng nhận theo từng bài bằng `MOCK_PAYMENT`.
- `GET /api/subscriptions/my-licenses`: khách hàng xem giấy phép của mình.
- Admin có API liệt kê và thu hồi chứng nhận; thu hồi kết thúc các chu kỳ ACTIVE/PENDING liên quan trong cùng transaction.
- API tạo/tải PDF kiểm tra người sở hữu hoặc ADMIN. Route tải tệp không được phục vụ công khai bằng static server.
- QR chứa liên kết có HMAC để đối chiếu bản ghi và trạng thái; trang xác minh trả một tập thông tin công khai giới hạn.
- Trình phát thương mại kiểm tra subscription ACTIVE và thời gian hiệu lực. Nghe thử của ARTIST/ADMIN không tạo quyền thương mại cho khách hàng.

## Vấn đề quan sát được và việc cần làm

### 1. API danh sách local từng trả 500 — đã khắc phục schema

Lần kiểm tra đầu, `GET /api/certificates` và `/api/subscriptions/my-licenses` trả 500. Database cũ chưa có các trường thu hồi mà mã mới truy vấn. Sau khi backend áp dụng migration bổ sung, cả hai API trả HTTP 200; đã kiểm tra lại màn hình khách hàng và admin bằng Chrome, không còn lỗi JavaScript.

Backend hiện kiểm tra `revoked_at`, `revoked_by`, `revoked_reason` và constraint thu hồi trước khi nhận request. Trong development, schema cũ được cập nhật bằng migration cộng thêm trong transaction. Các lần khởi động sau bỏ qua DDL nếu schema đã đủ. Production yêu cầu chạy migration tường minh; không tự cập nhật schema.

Migration chuẩn nằm tại `db-init/migrations/2026-11-18-certificate-revocation.sql`. Khi cần chạy chủ động với `DATABASE_URL` đã cấu hình đúng:

```sh
cd backend
npm run migrate
```

Lệnh đọc cùng cấu hình kết nối như backend. Docker Compose mount migration vào backend và chỉ định `CERTIFICATE_MIGRATION_PATH`. Không chạy `init.sql` hoặc `npm run seed` để sửa lỗi này vì chúng xóa dữ liệu hiện có. Database local hiện trả danh sách rỗng vì chưa có giao dịch tạo giấy phép; upload/duyệt bài không tự tạo giấy phép cho khách hàng.

### 2. Nội dung PDF khẳng định quyền rộng hơn dữ liệu đã chứng minh

`certificate-pdf.js` đang ghi “được cấp quyền phát công khai” nhưng dữ liệu chứng nhận chưa lưu pháp nhân cấp quyền, căn cứ đại diện quyền, danh sách quyền, lãnh thổ hoặc địa điểm được cấp phép cố định. Tên nghệ sĩ và một tệp MP3 chưa chứng minh đầy đủ quyền đối với tác phẩm và bản ghi.

Đề xuất tách giấy xác nhận gói dịch vụ khỏi hợp đồng sử dụng quyền. Nội dung cấp quyền cần dẫn chiếu hồ sơ và phụ lục đã chấp thuận. Không ghi “toàn bộ bản quyền”, “miễn mọi nghĩa vụ” hoặc mô phỏng chữ ký/con dấu khi chưa có căn cứ.

### 3. Thanh toán và bằng chứng giao kết chưa đủ cho phát hành thật

Checkout hiện chỉ chấp nhận `MOCK_PAYMENT`. Trong mã được rà soát chưa thấy bước lưu phiên bản điều khoản, thời điểm chấp thuận và người chấp thuận trước khi phát hành. Cần thêm đối soát thanh toán thật và hồ sơ giao kết trước khi sử dụng mẫu để cấp phép thương mại.

### 4. Đơn vị thời hạn và thời điểm kết thúc cần ghi rõ

`checkoutCart` tạo mỗi chu kỳ bằng `INTERVAL '30 days'`, trong khi tên gói gọi là “tháng”. Cần ghi “chu kỳ 30 ngày” hoặc đổi thuật toán nếu muốn tính theo tháng lịch. API stream dùng thời điểm kết thúc loại trừ (`now < end_date`); PDF hiện chỉ hiển thị ngày, chưa thể hiện giờ và múi giờ. Dự thảo sử dụng ngày giờ cụ thể UTC+7.

### 5. Dữ liệu sau phát hành và kiểm tra trạng thái

PDF đọc `tax_code`, `business_address`, tên bài và nghệ sĩ từ hồ sơ hiện tại; POST generate có thể dựng lại bằng dữ liệu đã thay đổi. Nên lưu snapshot pháp nhân, cơ sở sử dụng, danh mục bài, phạm vi và phiên bản điều khoản tại thời điểm chốt giấy phép, rồi sửa bằng phụ lục có lịch sử.

`valid: true` của API verify hiện thể hiện nhận diện được bản ghi, kể cả khi `status` là REVOKED/EXPIRED; client phải dùng `status` để xét quyền. Nên phân biệt rõ “xác thực được bản ghi” và “quyền đang hiệu lực”. QR ký mã chứng nhận, không ký toàn bộ nội dung PDF.

PDF lưu cache theo mã và phiên bản mẫu. Giấy thu hồi có cơ chế xóa cache và đóng dấu; cần kiểm tra thêm ảnh chụp trạng thái khi hết hạn/chờ thanh toán và khi dữ liệu thay đổi. Không nên dùng PDF tải từ trước thay cho kiểm tra trạng thái hiện tại.

## Dữ liệu phải chốt trước khi phát hành

- Pháp nhân cấp quyền, mã số thuế, địa chỉ, đại diện và đầu mối liên hệ.
- Hồ sơ quyền đối với từng tác phẩm/bản ghi, phạm vi được cấp lại và thời hạn ủy quyền.
- Phạm vi sử dụng, địa điểm/chi nhánh, lãnh thổ và số luồng đồng thời nếu có giới hạn.
- Giá, thuế, các khoản tiền bản quyền đã bao gồm, phương thức thanh toán và đối soát.
- Ngày giờ hiệu lực, hình thức giao kết, phiên bản điều khoản và cơ chế xử lý vi phạm/hoàn phí.

## Căn cứ đối chiếu nội dung

Điều 47–48 Luật Sở hữu trí tuệ quy định việc chuyển quyền sử dụng và nội dung chính của hợp đồng; Điều 20 và 33 cần được đối chiếu riêng theo cách khai thác tác phẩm/bản ghi. Điều 49 điều chỉnh đăng ký quyền tác giả/quyền liên quan, khác với giấy xác nhận gói dịch vụ của nền tảng.

Nguồn chính thức: [Văn bản hợp nhất 160/2026/VBHN-LQ-VPQH, Công báo ngày 06/10/2026](https://congbaocdn.chinhphu.vn/180507251028987904/2026/10/6/470657-1791273236_v1_1791273883_signed.pdf). Rà soát theo các quy định đã có hiệu lực ngày 25/11/2026, không áp dụng trước các sửa đổi có hiệu lực năm 2027. Dự thảo cần được đối chiếu hồ sơ quyền và rà soát pháp lý trước khi ký/phát hành.

## Tạo bản PDF dự thảo để xem

```sh
cd backend
node scripts/render-license-draft.js /private/tmp/b2b-giay-phep-du-thao.pdf
```

Script chỉ đọc nội dung dự thảo và xuất PDF có nhãn “CHƯA PHÁT HÀNH” trên mọi trang; không đọc/ghi database, không tạo mã giấy phép thật và không thay thế mẫu PDF đang được API sử dụng.
