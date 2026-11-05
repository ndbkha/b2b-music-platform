# B2B Music Platform

Monorepo gồm Next.js frontend, Express backend và PostgreSQL database.

## Yêu cầu

- Docker Desktop
- Git
- Node.js 20+ (dùng để phát triển ngoài Docker)

## Chạy toàn bộ hệ thống

```bash
docker compose up --build
```

Truy cập:

- Web: http://localhost:3000
- API: http://localhost:8080
- Database: `localhost:5432` — user `admin`, password `password123`, database `music_b2b`

Nếu máy đã có PostgreSQL chạy trên cổng `5432`, dùng cổng host khác cho Docker:

```bash
DB_PORT=5433 docker compose up --build
```

Khi đó kết nối database từ máy host qua `localhost:5433`. Backend vẫn kết nối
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
