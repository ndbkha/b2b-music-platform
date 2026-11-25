# Gói 10 bài hát và cách lấy chứng nhận

Ngày kiểm tra: 25/11/2026. Dự thảo giấy phép đã đổi thành gói 10 bài khác nhau, chung thời hạn và một chứng nhận chung kèm danh mục. Đây là mô hình đề xuất; backend hiện tại vẫn cấp riêng theo từng bài.

## Những gì đã xác minh trên bản local

- API catalogue hiện có 1 bài được duyệt: ID `3`.
- `POST /api/cart` thêm từng bài cùng số chu kỳ `months` (mỗi chu kỳ 30 ngày).
- `POST /api/payments/mock-checkout` tạo giao dịch thử, subscription và chứng nhận cho từng bài. 10 bài trong giỏ hiện tạo 10 mã đơn và 10 chứng nhận, không phải một chứng nhận bao trọn gói.
- `/checkout` hiện là giao diện demo lưu localStorage; thao tác ở đó không tạo chứng nhận database.
- Trang “Gói & thanh toán” chưa có luồng mua gói 10 nối với backend. Không thể chỉ bấm chọn gói trên màn hình đó để nhận chứng nhận chung.
- Upload và duyệt bài là công việc của nghệ sĩ/admin; giấy phép thuộc tài khoản BUSINESS đã mua quyền sử dụng.

## Để có chứng nhận thử nghiệm ngay với bài đang có

Hướng dẫn này dùng đúng database local và tài khoản thử nghiệm đã tạo trong phiên làm việc. Đây là thanh toán mô phỏng, không thu tiền và không chứng minh đã có hồ sơ quyền thương mại.

1. Giữ backend ở `localhost:8080` và frontend ở `localhost:3000` đang chạy.
2. Đăng nhập website bằng `business@example.test`, mật khẩu `test-password`.
3. Thực hiện đoạn lệnh dưới đây trong Terminal để mua thử bài ID 3 qua API. Lệnh yêu cầu giỏ hàng trống; nếu đã có giấy phép đang hoạt động cho bài đó, mở trang chứng nhận để tải bản đã có, không mua lại.

```sh
node <<'NODE'
(async () => {
  const base = 'http://localhost:8080';
  let token;
  async function request(path, method = 'GET', body) {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(30000),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    return data;
  }
  const login = await request('/api/auth/login', 'POST', {
    email: 'business@example.test', password: 'test-password',
  });
  token = login.data.accessToken;
  const cart = await request('/api/cart');
  if (cart.data.items.length) throw new Error('Giỏ hàng đã có bài. Kiểm tra giỏ trước khi mua thử.');
  await request('/api/cart', 'POST', { track_id: 3, months: 1 });
  const checkout = await request('/api/payments/mock-checkout', 'POST', { payment_method: 'MOCK_PAYMENT' });
  console.log('Đã tạo chứng nhận thử nghiệm:', checkout.data.orders.map(order => order.certificate.certificate_code));
  console.log('Mở http://localhost:3000/app/certificates bằng tài khoản BUSINESS rồi bấm Tải PDF.');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
NODE
```

4. Mở `http://localhost:3000/app/certificates`, nhấn tải lại trang. Khi chứng nhận xuất hiện, chọn **Tải PDF**; liên kết **Trang xác minh** mở thông tin từ hệ thống.
5. Admin xem chứng nhận của khách hàng tại `http://localhost:3000/admin/certificates`.

Nếu lệnh bị timeout trong bước checkout, kiểm tra danh sách chứng nhận và lịch sử trước khi gửi lại. Không chạy seed/init để tạo giấy phép vì chúng có thể xóa dữ liệu đang dùng. Đoạn lệnh trên chỉ hướng dẫn lấy một chứng nhận thử với dữ liệu sẵn có; không giả lập rằng đã mua gói 10.

## Để áp dụng đúng gói 10 bài và cấp một chứng nhận chung

1. Có đủ 10 bài khác nhau đã duyệt, kèm hồ sơ quyền phù hợp; không nhân bản cùng một bài để đủ số lượng.
2. Chốt giá trọn gói, số chu kỳ/ngày giờ, doanh nghiệp và địa điểm được sử dụng; hoàn thiện các ô trong dự thảo.
3. Bổ sung dữ liệu gói/đơn hàng gồm 10 dòng bài, snapshot giá/phạm vi và một mã chứng nhận chung. Schema `certificates` hiện trỏ tới một `track_id`, nên cần đổi mô hình trước khi làm bước này.
4. Nối màn hình chọn gói và thanh toán với backend; kiểm tra đúng 10 bài khác nhau, cùng thời hạn, lưu bằng chứng chấp thuận điều khoản và tạo toàn bộ giao dịch trong một transaction.
5. PDF và trang QR phải liệt kê đủ 10 bài; kiểm tra hiệu lực và thu hồi áp dụng nhất quán cho cả gói. Thanh toán thật cần đối soát riêng với luồng MOCK_PAYMENT.

Sau khi triển khai mô hình đó, quy trình người dùng sẽ là: **BUSINESS chọn 10 bài → xác nhận giá/phạm vi → thanh toán thành công → Giấy chứng nhận → tải một PDF kèm phụ lục 10 bài**. Hiện quy trình gói chung này chưa có trên web.
