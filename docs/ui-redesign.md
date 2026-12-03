# Hoàn thiện giao diện từ phiên Claude

Ngày kiểm tra: 18/11/2026.

## Hướng đã được duyệt

Nền tảng cấp phép nhạc B2B cho doanh nghiệp Việt Nam. Giao diện điềm tĩnh,
chuẩn mực, hơi ấm; nền charcoal và giấy sáng, điểm nhấn hổ phách.
Ảnh bìa nhạc và trạng thái giấy chứng nhận giữ vai trò nội dung nổi bật.
Mã chứng nhận và các số liệu dùng kiểu chữ mono cùng chữ số có độ rộng đều.

## Các thay đổi

- Đồng bộ token màu sáng/tối, nền shell, auth, header và player; thay banner
  gradient bằng nền tĩnh. Nút có màu chữ theo theme, tăng độ tương phản chữ phụ.
- Tiêu đề nhẹ hơn, bỏ nhãn viết hoa giãn chữ ở các bảng được rà soát.
  Sửa biến font chưa có fallback khiến trình duyệt dùng chữ serif.
- Đổi lời chào thành Tổng quan và thời kỳ hiện tại. Không hiện mãi “Đang tải”
  khi không có dữ liệu dung lượng.
- Chuẩn hóa bo góc nút/ô nhập, bỏ phóng to khi hover ở các thành phần đã sửa.
- Sửa lưới shell trên màn hình nhỏ: nội dung nằm dưới header khi ẩn sidebar.
  Player chuyển bố cục theo độ rộng và cho các nút điều khiển xuống dòng.
- Đọc đúng envelope `{ success, data }` ở Tổng quan, player và thư viện sidebar.
  Nhận trạng thái `APPROVED` từ backend; hiển thị và tìm kiếm `artist_name`.
- Thêm ảnh dự phòng khi ảnh bìa trả lỗi, dùng ảnh quán cà phê có sẵn ở player
  và bìa sinh sẵn ở thư viện. Không thay URL ảnh trong database.
- Giữ các sửa backend từ phiên Claude: secret bắt buộc ở production,
  quyền BUSINESS ghi nhận lượt nghe, trường `is_active`, chấp nhận chiết khấu
  0% và kiểm tra khoảng chiết khấu.

## Xác minh

- `npm test` trong backend: 34 kiểm thử đạt.
- `NEXT_DIST_DIR=.next-review npm run build` trong frontend: thành công,
  sinh đủ 27 trang; output kiểm tra được chuyển vào thư mục `.next-preview`
  đã được Git bỏ qua để không đưa build output vào thay đổi mã nguồn.
  Build chốt sau chỉnh độ tương phản dùng `NEXT_DIST_DIR=.next-preview/final npm run build`.
- Chromium riêng kiểm tra bản production với API/PostgreSQL đang chạy.
  Server kiểm tra dùng cổng riêng. Playwright chuyển tiếp yêu cầu đến API thật
  và điều chỉnh header CORS cho origin kiểm tra; đây không phải kiểm tra CORS
  end-to-end của origin production.
- Kiểm tra Tổng quan và player ở 320, 768, 1024, 1440 px: tiêu đề ở trong
  viewport, không tràn ngang, không ảnh vỡ. Đã xem ảnh chụp thực tế.
- Đã kiểm tra sáng/tối, tìm theo tên nghệ sĩ, tìm không có kết quả, giấy chứng
  nhận có chữ ký hợp lệ và không hợp lệ, bảng giấy chứng nhận của admin.
- Vòng kiểm tra cuối: 16 checkpoint, không có lỗi JavaScript runtime.
- Chữ phụ đạt ít nhất 4,63:1 trên các nền card/hover đã kiểm tra; chữ trên
  nút chính đạt ít nhất 4,54:1 ở hai chế độ.
- `git diff --check`: đạt. Không reset/seed lại database.

## Giới hạn còn lại

- `/api/team` và `/api/billing/subscription` chưa tồn tại: trả 404; các mục
  thành viên/gói/dung lượng chưa thể xác nhận với dữ liệu thật.
- Ảnh Cloudinary trong seed trả 404; giao diện hiển thị dự phòng nhưng URL
  nguồn vẫn cần được thay bằng media hợp lệ khi chuẩn bị dữ liệu triển khai.
- Chưa xác nhận phát âm thanh qua loa với file nhạc thật. Các kiểm thử backend
  kiểm tra phân quyền và HTTP Range bằng fixture.
- Không thực hiện triển khai hay commit các thay đổi đang có.

## Ghi công

Quy trình thiết kế dựa trên [Unslop của Damir Sokolovsky (@heydamir)](https://heydamir.design/unslop),
giấy phép [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Ghi công được lưu trong tài liệu để không đưa thông tin công cụ vào luồng
xác minh giấy chứng nhận của khách hàng.
