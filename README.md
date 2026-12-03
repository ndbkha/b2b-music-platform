# B2B Music Platform

Monorepo gồm Next.js frontend, Express backend và PostgreSQL database.

## Vai trò người dùng

- `admin`: nhân sự công ty quản lý nghệ sĩ, nội dung và giao dịch bản quyền.
- `artist`: đăng tải nhạc và cung cấp quyền sử dụng bản quyền.
- `client`: thuê bản quyền và phát các bản nhạc đã được cấp phép.

## Yêu cầu

- Docker Desktop
- Git
- Node.js 20+ (dùng để phát triển ngoài Docker)

## Chạy toàn bộ hệ thống

```bash
DB_PORT=5434 \
BACKEND_PORT=8081 \
FRONTEND_PORT=3001 \
API_URL=http://localhost:8081 \
CORS_ORIGIN=http://localhost:3001 \
docker compose up --build -d
```

Truy cập:

- Web: http://localhost:3001
- API: http://localhost:8081/health
- Database: `localhost:5434` — user `admin`, password `password123`, database `music_b2b`

Nếu các cổng này không bị chiếm, có thể dùng cấu hình mặc định:

```bash
docker compose up --build -d
```

Khi dùng cổng tuỳ chỉnh, kết nối database từ máy host qua cổng đã chọn. Backend vẫn kết nối
database nội bộ qua tên service `db`, nên không cần đổi `DATABASE_URL`.

Dừng hệ thống:

```bash
docker compose down
```

Muốn xóa cả dữ liệu database local:

```bash
docker compose down -v
```

## Triển khai frontend lên GitHub Pages

GitHub Pages chỉ lưu web tĩnh; Express, PostgreSQL và file nhạc phải được triển khai
riêng. Với GitHub Free, repository phải public để sử dụng Pages. Không đổi visibility
nếu chưa kiểm tra mã nguồn và lịch sử Git có thông tin riêng tư hay không.

1. Triển khai backend và PostgreSQL ở dịch vụ hỗ trợ Node.js và database. Backend cần
   `DATABASE_URL`, `JWT_SECRET` và `CORS_ORIGIN=https://ndbkha.github.io` (không thêm
   `/b2b-music-platform`). File upload cần ổ đĩa lưu bền vững; không dùng ổ đĩa tạm
   nếu muốn giữ nhạc sau khi dịch vụ khởi động lại.
2. Trong repository, mở **Settings → Secrets and variables → Actions → Variables**,
   tạo `NEXT_PUBLIC_API_URL` bằng địa chỉ HTTPS public của backend, không thêm `/api`
   ở cuối. Đây là cấu hình công khai trong JavaScript, không đặt mật khẩu hoặc token
   ở biến này. Thay đổi biến cần chạy lại workflow để build lại web.
3. Mở **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. Push nhánh thay đổi và mở PR vào `main`. Workflow kiểm tra static build trên PR.
   Sau khi PR được duyệt và merge, workflow **Deploy frontend to GitHub Pages** sẽ
   build và xuất bản web. Có thể chạy lại từ tab **Actions → Run workflow**, chọn `main`.

Địa chỉ dự kiến sau khi deploy thành công:
`https://ndbkha.github.io/b2b-music-platform/`.

Kiểm tra build Pages tại máy (thay URL ví dụ bằng API thực tế để thử đăng nhập):

```bash
cd frontend
npm ci
GITHUB_PAGES=true \
NEXT_PUBLIC_BASE_PATH=/b2b-music-platform \
NEXT_PUBLIC_API_URL=https://api.example.com \
npm run build
```

Kết quả ở `frontend/out/`. Build bình thường và Docker vẫn dùng chế độ Next.js server.
Workflow dừng nếu chưa có API HTTPS để tránh xuất bản ứng dụng trỏ về localhost.
Để kiểm tra sau triển khai: mở trang chủ, tải trực tiếp `/login/`, chọn gói Business
qua `/checkout/?plan=business`, rồi thử đăng nhập, tải và phát nhạc với backend thật.
Nếu cần quay lại bản trước, tạo PR revert commit triển khai, duyệt và merge để workflow
build lại; có thể chạy lại workflow của `main` sau khi sửa cấu hình API.

Tài liệu: [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages),
[custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages),
[Next.js static export](https://nextjs.org/docs/14/app/building-your-application/deploying/static-exports).

## Quy tắc Git

Không push trực tiếp vào `main`. Tạo branch (`feature/login`), push branch và mở Pull Request. Chỉ merge sau khi Dev 1 approve. Chủ repository cần bật Branch protection cho `main`, yêu cầu Pull Request và tối thiểu 1 approval, đồng thời tắt force-push và direct push.
