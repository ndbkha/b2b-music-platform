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

## Next.js không khởi động do thiếu SWC trên Mac Apple Silicon

Nếu `npm install` báo “up to date” nhưng `npm run dev` báo
`Failed to load SWC binary for darwin/arm64`, kiểm tra riêng bộ biên dịch:

```sh
cd frontend
node -e 'require("@next/swc-darwin-arm64"); console.log("SWC OK")'
```

Trường hợp đã xác minh: thư mục package tồn tại và có `package.json`, nhưng thiếu
file `next-swc.darwin-arm64.node`. `npm install` thông thường không khôi phục
file bị thiếu trong package đã được ghi nhận là cài xong. Cài sạch theo lockfile,
bao gồm optional dependencies của hệ điều hành hiện tại:

```sh
npm ci --include=optional --ignore-scripts
node -e 'require("@next/swc-darwin-arm64"); console.log("SWC OK")'
NEXT_DIST_DIR=.next-preview/dev-login npm run dev -- --port 3000
```

`npm ci` thay lại `node_modules`, giữ nguyên phiên bản trong lockfile và không xóa
mã nguồn hay dữ liệu database. SWC được đóng gói sẵn trong package, không cần
chạy install script của `fsevents` để khôi phục nó. Khi terminal báo `Ready`, mở
`http://localhost:3000/login` trong Chrome; API cần chạy riêng ở cổng 8080.

Sau khi cập nhật từ GitHub, backend cũng cần cài lại thư viện bằng `npm ci` trong
`backend/` vì các chức năng chứng nhận bổ sung `pdfkit` và `qrcode`.

Tham khảo: [Next.js — SWC Failed to Load](https://nextjs.org/docs/messages/failed-loading-swc).

## Upload thành công nhưng không thấy bài chờ duyệt

Đã xác minh bài upload có trạng thái `PENDING` trong API của nghệ sĩ và admin.
Nguyên nhân là giao diện dùng hợp đồng API cũ:

- Thư viện nghệ sĩ gọi `/api/tracks`, vốn chỉ trả bài `APPROVED`. Đã chuyển sang
  `/api/artist/tracks` và lọc trạng thái/từ khóa trong danh sách của nghệ sĩ.
- Hàng đợi admin và số đếm trang tổng quan gọi `/api/admin/pending-tracks` (404).
  Đã chuyển sang `/api/admin/tracks?status=PENDING` và đọc mảng trong `data`.
- Thao tác duyệt cần `PATCH /api/admin/tracks/:id/status` với `APPROVED` hoặc
  `REJECTED`, thay cho route và trạng thái cũ của giao diện.

`frontend/lib/track-library.mjs` gom phần chuyển đổi `artist_name` và trạng thái
database thành dữ liệu bảng. Cột dung lượng `BIGINT` cũng được đổi từ chuỗi thành
số để tránh lỗi `value.toFixed is not a function` khi hiển thị bài upload.
Nếu tải danh sách thất bại, giao diện hiển thị lỗi
thay vì kết luận hàng đợi trống. Admin có nút “Làm mới” để lấy upload mới.

Kiểm tra hồi quy: `cd frontend && node --test test/track-library.test.mjs`.

## Có tệp MP3 nhưng trình phát báo không tải được âm thanh

Đã xác minh tệp thật đọc được bằng ffprobe, nhưng API stream trả 403 cho cả
nghệ sĩ sở hữu và admin vì route cũ chỉ cho BUSINESS. Quyền stream hiện được kiểm
tra theo từng bài: ARTIST nghe bài của mình, ADMIN nghe để duyệt, BUSINESS chỉ
nghe bài APPROVED khi có subscription ACTIVE với ngày hiệu lực hợp lệ.
Nghệ sĩ khác và khách hàng chưa có bản quyền vẫn bị chặn.

Phiên nghe thử của nghệ sĩ/admin không gửi `/api/player/listens` sau 30 giây.
Backend nhận cả `played_seconds` từ web player và `listened_seconds` từ client cũ,
kiểm tra giá trị số và quyền nghe trước khi ghi nhận. Không thay đổi trạng thái
duyệt hay cấp bản quyền mới để khắc phục lỗi phát nhạc.

Kiểm thử thực tế trên Chrome dùng bài MP3 đã upload: stream trả 206, trình duyệt
giải mã được thời lượng, phát, tạm dừng và tua. Kiểm thử hồi quy nằm trong
`backend/test/audio-api.test.js`, `backend/test/track-play.test.js` và
`frontend/test/listen-session.test.mjs`.

## “Lỗi máy chủ khi lấy danh sách bản quyền”

Sau khi cập nhật API chứng nhận, database cũ thiếu `revoked_at`, `revoked_by`,
`revoked_reason`, khiến `/api/subscriptions/my-licenses` và `/api/certificates`
trả 500. Backend development hiện kiểm tra và áp dụng migration cộng thêm trong
transaction trước khi mở cổng. Dữ liệu tài khoản, bài hát và đơn hàng được giữ nguyên.

Production chỉ kiểm tra schema và yêu cầu chạy `npm run migrate` trong `backend/`
với `DATABASE_URL` đúng trước khi khởi động. Không chạy lại seed/init để sửa lỗi.
Docker Compose mount file migration và cấu hình `CERTIFICATE_MIGRATION_PATH`;
nếu dùng image/backend riêng, đặt biến này tới file SQL migration trong môi trường đó.

Đã xác minh API trả 200 và Chrome hiển thị trạng thái chưa có giấy chứng nhận
cho database local chưa có đơn hàng bản quyền.
