# Đăng nhập bị kẹt ở “Đang xác thực…”

Kiểm tra ngày 18/11/2026 trên frontend `localhost:3000`, API `localhost:8080`.

## Nguyên nhân quan sát được

API đăng nhập trả 200 và tải xong phản hồi. Trình duyệt tiếp tục yêu cầu chuyển
trang `/app/library`, nhưng tiến trình Next.js cũ không hoàn tất điều hướng;
HTML phía server còn khác với mã client đang chạy. Khởi động lại riêng frontend
với cache mới khôi phục việc chuyển trang.

Sau đó, trang thư viện lỗi `tracks.map is not a function`: API trả
`{ success, data }`, trong khi trang truyền toàn bộ đối tượng vào bảng.

Form cũng chỉ tắt trạng thái đang xác thực ở nhánh lỗi và yêu cầu API không có
timeout, nên trạng thái chờ không thể tự kết thúc khi kết nối bị treo.

## Đã sửa

- Trang thư viện lấy mảng `response.data`, kiểm tra kiểu trước khi hiển thị.
- Form luôn kết thúc trạng thái gửi trong `finally`.
- Yêu cầu đăng nhập có timeout 15 giây; phản hồi chậm hoặc không kết nối được
  có thông báo tiếng Việt để người dùng thử lại. Timeout bao gồm cả tải JSON.
- API thông thường chờ tối đa 30 giây, upload tối đa 120 giây. Download PDF
  vẫn dùng luồng riêng hiện có.
- Khởi động lại frontend cổng 3000 với `NEXT_DIST_DIR=.next-preview/dev-login`.
  Không thay đổi API URL, CORS, phân quyền hoặc dữ liệu database.

## Kiểm tra

Chạy kiểm thử client bằng Node.js có hỗ trợ test runner và mock timers:

```sh
cd frontend
node --test test/api.test.mjs
```

Năm kiểm thử bao phủ hợp đồng request/response, sai mật khẩu, không kết nối
được, timeout kết nối và timeout khi tải JSON. Build kiểm tra dùng:

```sh
NEXT_DIST_DIR=.next-preview/login-build npm run build
```

Đăng nhập trực tiếp bằng trình duyệt được kiểm tra trên cổng 3000 với API thật,
không dùng cầu nối API của lần kiểm tra giao diện trước đó.

Nếu server dev lại giữ mã cũ, dừng terminal frontend bằng Ctrl+C rồi khởi động
lại từ `frontend/`. Khi cần cache riêng có thể dùng:

```sh
NEXT_DIST_DIR=.next-preview/dev-login npm run dev
```

Tải lại trang đăng nhập bằng Cmd+Shift+R sau khi server sẵn sàng.
