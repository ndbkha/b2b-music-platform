# Mua gói 10 bài và nhận chứng nhận

Cập nhật 26/11/2026: đã có luồng mua gói thật trong database, một đơn và một chứng nhận chung cho 10 bài. `/checkout` và `/workspace` đã thay luồng demo localStorage bằng API cấp phép.

## Bổ sung hồ sơ quyền (26/11/2026)

Nghệ sĩ mở **Hồ sơ quyền** (`/app/rights`) để bổ sung PDF và kê khai cả quyền tác giả/quyền liên quan cho bài cũ. Với bài mới, điền phần này ngay trên form upload. Admin tải PDF và đánh dấu đã kiểm tra hai lớp quyền trước khi duyệt. Các bài chưa hoàn tất hồ sơ không xuất hiện trong danh mục thương mại, kể cả từng được duyệt âm thanh.

Xem [hướng dẫn hồ sơ và kiểm toán](rights-compliance-revision.md). Một giấy phép đơn lẻ chỉ cho một thiết bị phát cùng lúc; thiết bị thứ hai sẽ nhận thông báo chặn.

## Thao tác trên website

1. Mở `http://localhost:3000/pricing`, đăng nhập bằng tài khoản doanh nghiệp.
2. Chọn Starter (dưới 50 m², 1.500.000 VNĐ/năm), Business (50–150 m², 4.200.000 VNĐ/năm) hoặc Enterprise (trên 150 m² hoặc chuỗi, 7.200.000 VNĐ/cơ sở/năm).
3. Nhập tên, MST, địa chỉ, diện tích thực tế. Với chuỗi, thêm mỗi cơ sở theo dạng `Địa chỉ | Diện tích` trên một dòng. Chọn đúng 10 bài đã duyệt và chấp thuận phạm vi sử dụng.
4. Bấm **Tạo đơn chờ thanh toán**. Giá được tính trên máy chủ; đơn chưa thanh toán không có quyền phát.
5. Admin vào **Đơn hàng cấp phép**, đối chiếu giao dịch rồi **Xác nhận thanh toán và kích hoạt**. Đây là ghi nhận thủ công, chưa tích hợp cổng thanh toán hoặc webhook ngân hàng.
6. Doanh nghiệp mở **Giấy chứng nhận** (`/app/certificates`), bấm **Tải PDF** hoặc **Xác minh QR**. PDF gồm chứng nhận và phụ lục 10 bài/các cơ sở.
7. Phát bài đã mua trong **Thư viện**. Gia hạn từ lịch sử gói; kỳ mới bắt đầu khi kỳ cũ hết hạn nếu còn hạn. Admin thu hồi tại **Giấy chứng nhận**; quyền mở luồng nhạc mới chấm dứt ngay.

Nếu thư viện chưa đủ 10 bài được duyệt, trang thanh toán sẽ báo rõ và chưa cho tạo gói. Nghệ sĩ cần tải thêm bài có quyền phân phối, admin duyệt trước. Các bài QA dùng để kiểm thử không được thêm vào thư viện người dùng.

## Thử nghiệm không chuyển tiền

Chỉ trên môi trường phát triển: đặt `ENABLE_MOCK_PAYMENTS=true` trong môi trường tiến trình backend rồi khởi động lại. Khi đó checkout có nút **Xác nhận đã chuyển khoản (mô phỏng)**; PDF ghi rõ thanh toán mô phỏng. Production luôn chặn thao tác này, kể cả khi biến bị bật. Mặc định tính năng mô phỏng tắt.

Không chạy seed/init trên database đang dùng. Backend phát triển tự áp dụng migration bổ sung, giữ dữ liệu cũ. Production chạy `npm run migrate` trước khi khởi động; thư mục migrations cần được cung cấp cho backend.

Chứng nhận do nền tảng phát hành theo giao dịch/phạm vi quyền đã nhận; không phải chứng nhận đăng ký quyền tác giả do cơ quan nhà nước cấp. Muốn cấp phép thương mại thực tế cần hoàn thiện hồ sơ quyền và thông tin chủ thể cấp phép trong hợp đồng.

## Nghệ sĩ và đối soát

- Admin cấu hình đồng sở hữu tại `/admin/royalties`; tổng tỷ lệ phải bằng 100%. Không có cấu hình riêng thì chủ bài nhận 100% phần của bài.
- Lượt nghe hợp lệ: hơn 30 giây liên tục, có âm thanh, phiên do máy chủ tạo. Mặc định tối đa 5 lượt/khách/bài/ngày theo giờ Việt Nam (`DAILY_PLAY_CAP=3..5`). Nghe thử của nghệ sĩ/admin không tham gia quỹ.
- Admin chốt tháng đã kết thúc, nhập và xác nhận tỷ lệ thuế áp dụng. Không mặc định một tỷ lệ thuế cho mọi trường hợp.
- Quỹ tối thiểu 60% tiền gói đã thu; mức phí thực tế lấy cấu hình gói và trần theo ngày thành lập `LICENSING_FOUNDED_AT` (40%, 30%, 25%). Đây là chính sách vận hành có cấu hình, không tự chứng minh tuân thủ pháp luật.
- Phân bổ theo tỷ lệ lượt hợp lệ của từng bài, rồi theo đồng sở hữu; làm tròn bảo toàn từng VNĐ. Tiền tháng không có lượt hợp lệ được ghi `unallocated_amount`, không tự chia tùy ý.
- Nghệ sĩ xem `/app/royalties`. Số dư chờ được cộng dồn; admin chỉ ghi nhận chi khi tổng đạt 200.000 VNĐ và có tham chiếu chuyển tiền. Thao tác ghi nhận không thực hiện chuyển khoản ngân hàng.

## Kiểm thử đã chạy

`cd backend && npm test -- test/licensing-integration.cjs`: kiểm thử API và PostgreSQL trong schema riêng tự dọn, gồm chống trùng, cấp chứng nhận, gia hạn, giới hạn lượt nghe, đối soát và thu hồi.

`node --test frontend/test/*.test.mjs`: các kiểm tra frontend, gồm nghe liên tục và tắt âm.

`cd frontend && NEXT_DIST_DIR=.next-preview/licensing npm run build`: build production.

`cd frontend && NEXT_PUBLIC_API_URL=http://127.0.0.1:8089 NEXT_DIST_DIR=.next-preview/rights-browser npm run build`, sau đó chạy `backend/scripts/test-license-browser.cjs`: Chrome với profile riêng; tạo schema và MP3 âm đơn sắc tạm, upload/duyệt 10 bài, đăng nhập qua UI, mua/xác nhận mô phỏng, tải PDF, tra QR, phát hơn 32 giây, kiểm tra đúng một lượt và thu hồi. Không dùng nhạc hay dữ liệu kinh doanh thật. Cần PostgreSQL có quyền tạo schema, ffmpeg, Chrome và Playwright có sẵn (`PLAYWRIGHT_MODULE` chỉ đường dẫn nếu cài ngoài dự án). Script dùng build thử nghiệm riêng và cổng API 8089/frontend 3319, tự dừng máy chủ/dọn schema khi xong.
