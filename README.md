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

## Triển khai miễn phí

Phiên bản hiện tại cần máy chủ Next.js cho `/api/player/*`, cookie HttpOnly và
stream nhạc. Không sử dụng `output: "export"`: GitHub Pages không chạy được các
route này. Xem [hướng dẫn triển khai](docs/deployment-free.md) cho ứng dụng đầy đủ
trên Render Free + Neon Free và trang dẫn vào ứng dụng trên GitHub Pages.

## Tài liệu mô hình kinh doanh

- [Mô tả dự án, nghiệp vụ và cách định giá](docs/mo-ta-du-an-va-mo-hinh-kinh-doanh.md).
- [Bản Word có thể chỉnh sửa](docs/mo-ta-du-an-va-mo-hinh-kinh-doanh.docx).

Tài liệu gồm 22 phần, phân biệt chức năng MVP, chính sách giá đang có và các giả định cần chốt khi viết thiết kế business.

## Nội dung giấy phép sử dụng nhạc

- [Báo cáo rà soát chức năng và nội dung giấy phép](docs/ra-soat-giay-phep-su-dung-nhac.md).
- [Dự thảo giấy phép gói 10 bài hát tại địa điểm kinh doanh](docs/giay-phep-su-dung-nhac-du-thao.md).
- [Cách lấy chứng nhận thử và giới hạn của luồng mua hiện tại](docs/huong-dan-mua-goi-10-va-chung-nhan.md).

Dự thảo còn các ô cần chốt về pháp nhân, hồ sơ quyền và phạm vi; chưa phải giấy phép đã phát hành.
Để xuất PDF phục vụ rà soát: từ `backend/`, chạy
`node scripts/render-license-draft.js /private/tmp/b2b-giay-phep-du-thao.pdf`.

## Quy tắc Git

Không push trực tiếp vào `main`. Tạo branch (`feature/login`), push branch và mở Pull Request. Chỉ merge sau khi Dev 1 approve. Chủ repository cần bật Branch protection cho `main`, yêu cầu Pull Request và tối thiểu 1 approval, đồng thời tắt force-push và direct push.
