# Triển khai miễn phí: Render + Neon, GitHub Pages làm trang dẫn

Ứng dụng dùng Next.js Route Handlers cho phiên phát nhạc, cookie HttpOnly,
stream có Range và ghi nhận lượt nghe. GitHub Pages chỉ phục vụ file tĩnh nên không
thể chạy trực tiếp ứng dụng đầy đủ. Không dùng `output: "export"` cho bản hiện tại.

Phương án đề xuất: frontend và backend trên hai Render Web Services Free, PostgreSQL
ở Neon Free. GitHub Pages chỉ chứa liên kết mở ứng dụng. Tạo tài nguyên và xuất bản
sau khi kết nối tài khoản và chốt phương án; các file cấu hình chưa tạo dịch vụ nào.

## Cấu hình

`render.yaml` khai báo hai service Free, Node 22, tắt tự deploy khi push. Backend dùng
thư mục gốc repo để tìm được migration và font PDF. Frontend giữ Next.js server và
`/api/player/*`. Không tạo database Render hoặc ổ đĩa trả phí.

## Triển khai ứng dụng

1. Kết nối Render và Neon bằng tài khoản có quyền trên repository. Tạo PostgreSQL
   trong **Neon Free**, lấy connection string có `sslmode=require`. Lưu connection
   string và khóa bí mật trong dashboard; không gửi vào chat, PR hoặc Git.
2. Khởi tạo **database mới, rỗng** bằng `db-init/init.sql`, rồi các migration trong
   `db-init/migrations/` theo thứ tự tên. `init.sql` có `DROP TABLE`: không chạy file
   này lên database có dữ liệu. Không chạy seed trên production nếu chưa rà soát tài
   khoản demo. Start backend chỉ chạy migration bổ sung; không tự chạy `init.sql`.
3. Tạo Render Blueprint từ nhánh chứa `render.yaml`, xác nhận cả hai service là Free.
   Nhập các biến `sync: false` trong dashboard, dùng URL thực tế Render cấp:
   - Backend: `DATABASE_URL` từ Neon; `CORS_ORIGIN` và `PUBLIC_APP_URL` bằng URL HTTPS
     frontend Render (không dùng Pages). Giữ các khóa JWT và xác minh được tạo tự động.
   - Các biến `R2_*` và `CLOUDINARY_*` cấu hình storage mà dự án đang hỗ trợ. Cần tài
     khoản và hạn mức tương ứng để upload/lưu nhạc và ảnh.
   - Frontend: `NEXT_PUBLIC_API_URL` và `BACKEND_URL` bằng URL HTTPS backend Render,
     không thêm `/api` cuối URL. Biến `NEXT_PUBLIC_*` công khai và cần build lại khi đổi.
4. Deploy backend, kiểm tra `/health` trả `database: connected`, rồi deploy frontend.
   Thử đăng ký, đăng nhập, upload, phê duyệt quyền, kích hoạt gói bằng quản trị,
   phát/tua nhạc, ghi nhận lượt nghe, tải PDF và mở QR xác minh. Production giữ
   `ENABLE_MOCK_PAYMENTS=false`; thanh toán mô phỏng không phải thanh toán thật.

## GitHub Pages (tùy chọn)

Pages chỉ xuất bản trang có nút **Mở ứng dụng B2B Music**; đăng nhập và phát nhạc
thực thi trên Render. GitHub Free chỉ có Pages cho repository public. Nếu repo
private, không tự đổi visibility; có thể dùng URL Render trực tiếp.

Sau khi ứng dụng hoạt động, đặt repository variable `APP_URL` bằng URL HTTPS của
frontend. Settings → Pages → Source → GitHub Actions. Mở PR, lấy approval theo quy
tắc repo, merge `main`, rồi chạy workflow **Deploy application entry page to GitHub
Pages** thủ công trên `main`. Kiểm tra `https://ndbkha.github.io/b2b-music-platform/`.

## Giới hạn và rollback

Render Free ngủ sau 15 phút không có traffic; mở lại có thể cần khoảng một phút.
Hai service chia sẻ hạn mức giờ Free của workspace. File local mất khi restart,
redeploy hoặc ngủ. Audio R2 và ảnh Cloudinary có thể lưu bền vững, nhưng hồ sơ quyền
hiện lưu local nên cần chuyển sang object storage trước khi dùng hồ sơ thật.

Neon Free có hạn mức compute và dung lượng. Không tự chuyển sang gói trả phí.
Phiên bản Next.js hiện có trong repo là 14.2.5, npm cảnh báo lỗ hổng bảo mật:
cần nâng lên phiên bản đã vá và kiểm tra trước khi đưa máy chủ ra Internet.

Rollback ứng dụng bằng Render dashboard → deploy commit trước; không reset database
tự động. Đổi `APP_URL` rồi chạy lại Pages nếu cần trỏ về frontend cũ. Giữ nguyên
`CERT_VERIFY_SECRET` sau khi cấp chứng nhận để liên kết QR cũ còn hợp lệ.

Nguồn: [Render Free](https://render.com/docs/free),
[Next.js trên Render](https://render.com/docs/deploy-nextjs-app),
[Blueprint spec](https://render.com/docs/blueprint-spec),
[Neon Free](https://neon.com/pricing),
[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).
