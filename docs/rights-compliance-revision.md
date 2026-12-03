# Hồ sơ quyền, phạm vi giấy phép và kiểm toán chi trả

Bổ sung theo checklist người dùng cung cấp ngày 26/11/2026. Áp dụng vào repository đang làm tại `tmdt b2b/b2b-music-platform`; giữ nguyên tên bảng `tracks` (tương ứng songs), `subscription_plans` (danh mục gói) và `license_orders` (giấy phép đã mua).

## Hồ sơ hai lớp quyền

Nghệ sĩ tải PDF hợp đồng/cam kết tối đa 10 MB, chọn `in_house` hoặc `full_cleared`, xác nhận quyền và kê khai Split Sheet. Hai nhóm `copyright` và `related_rights` đều bắt buộc có người nhận; tổng phần thu nhập của cả hai nhóm là 100%. Cùng một người có thể nhận cả hai nhóm. Không tự áp tỷ lệ 50/50 theo luật.

`POST /api/v1/rights/documents` nhận multipart `document`, trả ID thuộc nghệ sĩ tải lên. Upload audio gửi `auth_doc_id`, `rights_clearance_type`, `rights_attested` và JSON `rights_splits`. Hệ thống tự tạo `auth_doc_url`; không tin đường dẫn hợp đồng do client gửi. File không phục vụ tĩnh: chỉ chủ bài và admin tải qua endpoint có JWT.

Nghệ sĩ vào **Hồ sơ quyền** (`/app/rights`) để bổ sung cho bài cũ. Nộp lại sẽ đưa bài về PENDING và yêu cầu duyệt lại. Admin tải hồ sơ, kiểm tra hai lớp quyền rồi đánh dấu xác nhận mới duyệt được. API cũng kiểm tra điều kiện này. Sự kiện nộp, duyệt, thay đổi tỷ lệ được ghi vào `rights_review_events` với người thao tác, thời gian và bản kê khai.

Migration không tự đánh dấu bài cũ là sạch quyền. Nhạc và đơn hàng được giữ nguyên; bài chưa có hồ sơ đã duyệt không được bán/phát thương mại, nhưng chủ bài và admin vẫn nghe thử để xử lý. Dữ liệu Split Sheet cũ được gắn `legacy_unclassified`, phải phân loại trước khi chốt kỳ mới. Snapshot quyết toán đã chốt không bị sửa.

## Danh mục và phạm vi

`GET /api/v1/catalog` và `/catalog` công khai tên bài, nghệ sĩ và chủ sở hữu hai lớp quyền của bài APPROVED đã kiểm tra hồ sơ. Không công khai tệp hợp đồng, địa chỉ lưu trữ, email hay tỷ lệ thu nhập cá nhân.

PDF phiên bản v3 có phụ lục phạm vi, link `/catalog`. Trang QR hiển thị phạm vi và địa chỉ cơ sở: chỉ phát trực tiếp qua **MusicB2B Web Player** tại địa chỉ trên giấy phép, với các bài thuộc danh mục ủy quyền và phạm vi gói. Nhạc từ YouTube, Spotify và nguồn ngoài hệ thống không được bao phủ.

Chứng nhận là xác nhận của nền tảng theo hồ sơ/giao dịch, không thay cho đăng ký quyền tác giả hoặc xác minh pháp lý độc lập.

## Một giấy phép và số luồng đồng thời

`max_concurrent_streams` mặc định 1. Gói chuỗi có sức chứa bằng cấu hình gói × số cơ sở đã mua. Sức chứa được chốt trong đơn, không đổi theo chỉnh sửa giá/gói sau này.

Client gửi UUID `device_id` khi `POST /api/v1/play-sessions`. PostgreSQL khóa theo tài khoản và giữ suất trong `active_stream_leases`; yêu cầu vượt số suất trả 409. Stream BUSINESS phải có `X-Playback-Device` tương ứng phiên đã cấp. Next.js Web Player lưu thông tin chuyển tiếp trong cookie HttpOnly, không lộ JWT qua URL audio.

Heartbeat mỗi 15 giây khi phát, thời hạn phiên 45 giây. Dừng, đóng trình phát, kết thúc bài hoặc rời trang sẽ gửi yêu cầu giải phóng; mất mạng/đóng đột ngột sẽ tự hết hạn. Khi tạm dừng, suất có thể còn giữ tối đa 45 giây; khi tiếp tục phát, Web Player xác nhận lại trước khi phát cả phần đã đệm. Heartbeat kiểm tra lại quyền và trạng thái hồ sơ, nên thu hồi hoặc ngừng cung cấp bài sẽ làm Web Player dừng khi kiểm tra tiếp theo.

Cơ chế kiểm soát số thiết bị/phiên, không chứng minh địa điểm vật lý bằng IP và không phải DRM chống sao chép. Không thể chứng minh loa vật lý có âm thanh chỉ bằng dữ liệu browser.

## Khu vực và phí quản lý

Trang giá ghi phạm vi tối ưu cho Hà Nội, TP.HCM và đô thị loại I. `region_tier` mặc định `tier_1`, hỗ trợ `tier_2`/`tier_3`. Admin có thể cấu hình gói vùng với giá riêng, không có phép giảm tự động 50%/20% chưa được đối chiếu. Mức thu thực tế còn phụ thuộc loại quyền, hình thức sử dụng và thỏa thuận áp dụng.

`transactions.platform_fee_rate` lưu tỷ lệ tại lúc đặt, không thay đổi khi kích hoạt hoặc sửa giá. Với giao dịch cũ, migration suy ra tỷ lệ từ phí/số tiền thực tế (không gắn lại mọi đơn thành 40%). Trigger ngăn sửa snapshot tiền và tỷ lệ. Đơn lưu riêng tỷ lệ, khu vực và sức chứa để đối chiếu.

## Chi trả thực tế và mốc 6 tháng

`PATCH /api/v1/admin/payouts/:id/paid` yêu cầu `paid_at` là thời điểm thực tế có múi giờ và `payment_ref` là tham chiếu ngân hàng; vẫn nhận alias `payment_reference`. Không chấp nhận ngày tương lai, trước kết thúc các kỳ được trả hoặc hai mã tham chiếu mâu thuẫn. Lưu `recorded_at`/`recorded_by` riêng để phân biệt thời điểm chuyển tiền và thời điểm nhân viên nhập.

API và màn hình hiển thị `due_at` (kết thúc kỳ + 6 tháng), `overdue` với khoản pending. Số dư nhỏ vẫn lưu và cộng dồn; trường hợp quá hạn cần admin xử lý theo nghĩa vụ/thỏa thuận phù hợp, không thể coi ngưỡng 200.000 VNĐ là tự động miễn trừ. Chương trình không thực hiện chuyển khoản, không tự bảo đảm thời hạn chuyển tiền ngân hàng.

## Migration và vận hành

Không chạy lại `init.sql` trên dữ liệu đang dùng. Chạy `npm run migrate` cho production; development tự áp migration bổ sung trước khi nhận request. Schema mới gồm `rights_documents`, `rights_review_events`, `active_stream_leases`, các cột bổ sung trong tracks/gói/đơn/transactions/payouts. Thư mục uploads phải được lưu trong volume; PDF quyền nằm ở `uploads/rights` và chứng nhận ở `uploads/certificates`.

Nguồn pháp lý đối chiếu: [Nghị định 134/2026/NĐ-CP trên Cổng Chính phủ](https://vanban.chinhphu.vn/?docid=217833&pageid=27160), [bản ký chính thức](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/4/134-ndcp.signed.pdf). Trang Công báo ghi hiệu lực **09/04/2026**. Không dùng mốc 01/07/2026 hay các tỷ lệ nêu trong checklist để tự tuyên bố toàn bộ hệ thống đã tuân thủ pháp luật.
