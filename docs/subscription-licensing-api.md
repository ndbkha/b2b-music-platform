# API cấp phép theo gói

Prefix `/api/v1`; JSON `{success,data}` hoặc `{success:false,error}`. JWT Bearer theo API đăng nhập hiện có. API cũ về subscription từng bài vẫn giữ nguyên; dữ liệu gói nằm trong `subscription_plans` và `license_orders`.

| API | Quyền | Nội dung |
| --- | --- | --- |
| GET /plans | Công khai | Giá VNĐ nguyên, kỳ tháng, số bài, phiên bản điều khoản, cờ mock |
| POST /orders | BUSINESS | `sub_id`, `idempotency_key` UUID, `business_name`, `tax_code`, `business_address`, `area_m2`, `track_ids` số nguyên, `accepted_terms:true`; tùy chọn `locations:[{address,area_m2}]`, `renewal_of`, `terms_version` |
| GET /orders | BUSINESS/ADMIN | Đơn của mình/toàn bộ, tối đa 500 mới nhất; kèm PDF/URL xác minh có chữ ký |
| POST /orders/:id/confirm | Chủ đơn/ADMIN | Xác nhận mock, chỉ khi bật ngoài production |
| POST /admin/orders/:id/activate | ADMIN | Đối chiếu thủ công và kích hoạt, gọi lặp không tạo chứng nhận thứ hai |
| GET /songs/stream/:id | Có JWT/quyền bài | MP3 200/206, kiểm tra thời hạn gói hoặc quyền từng bài cũ |
| GET /certificates/verify/:code?sig=… | Công khai | Alias xác minh chứng nhận có chữ ký QR |
| POST /play-sessions | BUSINESS | `{track_id,device_id}` → `playback_id` UUID của máy chủ |
| POST /track-play | BUSINESS | `{track_id,playback_id,played_seconds}`; >30, tối đa 86400, không vượt thời gian phiên; `{recorded,capped?,duplicate?}` |
| GET/POST /admin/plans | ADMIN | Liệt kê/kế hoạch mới; mã phạm vi `starter`, `business`, `enterprise`, `project`, có thể thêm hậu tố `-2027` |
| PUT/DELETE /admin/plans/:id | ADMIN | Cập nhật/ngừng bán; không sửa snapshot đơn cũ |
| PUT /admin/royalty-splits/:id | ADMIN | `{splits:[{user_id,right_type,share_bps}]}`; tổng 10000, nghệ sĩ đang hoạt động |
| POST /admin/royalties/settle | ADMIN | `{period_month:'YYYY-MM',tax_bps:0..10000,tax_policy_confirmed:true}`; chỉ tháng đã đóng, cùng kỳ/cùng thuế trả snapshot đã có |
| GET /payouts | ARTIST/ADMIN | Lịch sử, thuế, net, tổng số dư đủ tối thiểu hay chưa |
| PATCH /admin/payouts/:id/paid | ADMIN | `{payment_ref,paid_at}`; ghi chi toàn bộ các kỳ pending của cùng nghệ sĩ nếu tổng >=200000 |

API chứng nhận hiện hữu `/api/certificates/download/:code`, `/verify/:code?sig=...`, PATCH `/:code/revoke` cũng hỗ trợ gói mới. PDF là endpoint có xác thực; không trả đường dẫn lưu trữ. Public verification chỉ trả thông tin xác minh tối thiểu, diện tích, số bài và trạng thái theo thời gian thực.

`POST /admin/plans`, `PUT /admin/plans/:id` nhận đầy đủ `code,name,price,duration_months,track_limit,quote_required,active,platform_fee_bps`. `track_limit:null` là toàn thư viện đã duyệt; mặc định các gói nền nhạc là 10 bài. `platform_fee_bps:100` nghĩa là 1%. Project bắt buộc báo giá riêng, chưa có API thanh toán báo giá.

## Quy tắc kế toán và giới hạn

Snapshot giá/phí tại lúc đặt; số tiền không nhận từ client. Thu vào tháng được tính tại `paid_at` theo tháng giờ Việt Nam; giao dịch gói giữ `artist_revenue` cũ bằng tổng quỹ để bảo toàn ràng buộc legacy. Chia đến từng nghệ sĩ tại bảng payouts; không cộng hai nguồn vào báo cáo thu nhập. Hoàn tiền/chargeback chưa tích hợp; thu hồi chỉ dừng quyền, không tự đảo dòng tiền đã thu. Quỹ chưa có lượt được lưu riêng để xử lý theo chính sách được phê duyệt.

Client báo bằng chứng nghe liên tục/có âm lượng. Phiên server và giới hạn ngày giảm gian lận nhưng không chứng minh được loa vật lý đang phát hoặc chống hoàn toàn client bị sửa. Quyền được kiểm tra lúc mở từng HTTP stream; stream đã mở không bị máy chủ cắt giữa chừng khi thu hồi.

Ngày hiệu lực Nghị định 134/2026/NĐ-CP trong nguồn được sửa theo [Cổng thông tin Chính phủ](https://vanban.chinhphu.vn/?docid=217833&pageid=27160): 09/04/2026. Phạm vi áp dụng trần quản lý cần đối chiếu tư cách và hợp đồng của đơn vị, không coi đây là tỷ lệ bắt buộc phổ quát cho mọi mô hình nền tảng.


Bổ sung ngày 26/11/2026: [hồ sơ hai lớp quyền, phiên đồng thời, danh mục, vùng và kiểm toán](rights-compliance-revision.md). Hợp đồng API chi tiết nằm trong OpenAPI/Postman. Phần chia thu nhập bắt buộc có cả hai nhóm quyền, tổng 100%; không còn mặc định chủ bài nhận toàn bộ nếu chưa có hồ sơ. Nghệ sĩ nhận hai nhóm vẫn chỉ có một khoản tổng hợp và không bị nhân đôi số lượt.
