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

## Quy tắc Git

Không push trực tiếp vào `main`. Tạo branch (`feature/login`), push branch và mở Pull Request. Chỉ merge sau khi Dev 1 approve. Chủ repository cần bật Branch protection cho `main`, yêu cầu Pull Request và tối thiểu 1 approval, đồng thời tắt force-push và direct push.
