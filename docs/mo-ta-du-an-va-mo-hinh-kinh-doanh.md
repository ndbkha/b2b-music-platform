# Mô tả dự án MusicB2B và mô hình kinh doanh

Tài liệu nền cho thiết kế business, phân tích nghiệp vụ và xây dựng phương án thương mại.

Phiên bản 1.0 · Ngày 26/11/2026 · Sản phẩm: B2B Music Platform, tên làm việc MusicB2B.

Phạm vi hiện tại là MVP cấp phép nhạc nền cho cơ sở kinh doanh, với danh mục có hồ sơ quyền, mua gói 10 bài, chứng nhận điện tử, phát nhạc trên web và đối soát tiền bản quyền. Các mức giá dưới đây là cấu hình sản phẩm đang có; các ví dụ chi phí, khách hàng và hòa vốn là giả định để thiết kế business, không phải kết quả kinh doanh thực tế.

## 1. Tóm tắt dự án

MusicB2B kết nối chủ sở hữu âm nhạc với doanh nghiệp cần sử dụng nhạc nền tại địa điểm kinh doanh. Nghệ sĩ hoặc đại diện quyền cung cấp bản ghi, hồ sơ quyền và tỷ lệ phân chia. Nền tảng kiểm tra hồ sơ, đưa bài vào danh mục được cung cấp, bán quyền sử dụng có thời hạn cho doanh nghiệp và phân bổ quỹ bản quyền theo lượt nghe hợp lệ.

Khách hàng mua quyền sử dụng trong phạm vi gói; quyền sở hữu tác phẩm và bản ghi vẫn thuộc các chủ thể có quyền. Một gói tiêu chuẩn gồm 10 bài khác nhau, có địa chỉ sử dụng, thời hạn và giới hạn số thiết bị phát đồng thời. Khi đơn được xác nhận thanh toán, hệ thống phát hành một chứng nhận PDF chung kèm phụ lục và mã QR.

Nguồn thu chính được thiết kế là phí quản lý giữ lại từ tiền mua gói. Phần còn lại được ghi nhận thành quỹ bản quyền dành cho người có quyền. Tiền khách trả, phần nền tảng giữ lại và lợi nhuận sau chi phí là ba đại lượng khác nhau.

Sản phẩm đã có luồng MVP chạy từ cung cấp hồ sơ đến phát nhạc và đối soát. Thanh toán hiện là mô phỏng trong môi trường thử nghiệm hoặc admin xác nhận thủ công; chưa có cổng thu tiền, tự chuyển khoản cho nghệ sĩ hay dịch vụ hóa đơn VAT tích hợp.

## 2. Bài toán kinh doanh và người sử dụng

### 2.1. Nhu cầu của doanh nghiệp

Doanh nghiệp cần lựa chọn nhạc phù hợp không gian, biết bài nào được phép sử dụng, quản lý chứng từ và kiểm soát việc sử dụng tại từng cơ sở. Với chuỗi cửa hàng, nhu cầu còn bao gồm theo dõi thời hạn của nhiều địa điểm và tránh dùng một giấy phép cho quá nhiều thiết bị.

Giá trị MusicB2B hướng đến là tập trung danh mục, phạm vi sử dụng, bằng chứng giao dịch và trình phát vào một quy trình. Hệ thống không cấp quyền cho mọi bài hát trên thị trường và không bao phủ nhạc lấy từ nguồn ngoài nền tảng.

### 2.2. Nhu cầu của nghệ sĩ và chủ sở hữu quyền

Người có quyền cần kênh khai thác thương mại, cách khai báo đồng sở hữu, số liệu sử dụng và lịch sử quyết toán. Việc có tài khoản nghệ sĩ hoặc tải được một file MP3 không tự chứng minh người đó có đủ quyền cấp phép.

### 2.3. Các phân khúc mục tiêu để kiểm chứng

| Phân khúc | Tình huống sử dụng | Nội dung cần kiểm chứng khi làm business |
| --- | --- | --- |
| Quán cà phê nhỏ | Phát nhạc nền thường xuyên tại một điểm | Mức sẵn sàng trả, nhu cầu đổi bài và độ dài playlist |
| Nhà hàng, cửa hàng bán lẻ | Dùng nhạc theo khung giờ và hình ảnh thương hiệu | Thể loại phù hợp, số khu vực phát và nhu cầu vận hành |
| Salon, spa, phòng dịch vụ | Cần âm nhạc phù hợp trải nghiệm khách | Yêu cầu về tiết tấu, sự ổn định và dung lượng danh mục |
| Chuỗi cơ sở | Nhiều địa điểm, nhiều thiết bị và thời hạn | Quản trị tập trung, giá theo chi nhánh, quyền của nhân viên |
| Nhãn hàng, đơn vị sản xuất nội dung | Cần đồng bộ nhạc với video, quảng cáo hoặc dự án riêng | Phạm vi quyền, kênh phân phối, thời gian, lãnh thổ và báo giá riêng |

Đây là phân khúc đề xuất cho nghiên cứu khách hàng. Dự án chưa cung cấp số liệu thị trường, số khách trả tiền hoặc bằng chứng xác nhận nhu cầu của từng phân khúc.

## 3. Mô hình các bên và trao đổi giá trị

| Bên tham gia | Cung cấp | Nhận lại | Nghĩa vụ chính |
| --- | --- | --- | --- |
| Doanh nghiệp mua gói | Tiền mua quyền, thông tin cơ sở, khai báo diện tích | Quyền phát các bài trong gói, chứng nhận và trình phát | Dùng đúng bài, địa điểm, thời hạn và số luồng |
| Nghệ sĩ, người đại diện quyền | Bản ghi, hồ sơ quyền, tỷ lệ phân chia | Cơ hội khai thác và phần tiền được phân bổ | Khai báo chính xác, có quyền ủy quyền, cập nhật khi có thay đổi |
| Đơn vị vận hành nền tảng | Hạ tầng, kiểm duyệt, giao dịch, chứng nhận, đối soát | Phần phí quản lý đã cấu hình | Quản lý hồ sơ, cung cấp dịch vụ, lưu vết và xử lý sự cố |
| Người tra cứu công khai | Đường dẫn hoặc QR trên chứng nhận | Thông tin đối chiếu trạng thái và phạm vi | Không cần tài khoản để tra cứu từ QR |

Nền tảng có ba vai trò tài khoản thực tế: BUSINESS, ARTIST và ADMIN. Các chức danh như chăm sóc khách hàng, nhân viên kiểm tra quyền hoặc kế toán là cách tổ chức nhân sự dự kiến; hiện chưa được tách thành các vai trò phân quyền độc lập.

## 4. Business Model Canvas để phát triển thiết kế

| Thành phần | Nội dung nền |
| --- | --- |
| Phân khúc khách hàng | Cơ sở kinh doanh một địa điểm, chuỗi cơ sở; dự án đồng bộ nhạc là hướng mở rộng |
| Giá trị cung cấp | Danh mục đã kiểm tra hồ sơ, phạm vi sử dụng rõ, gói có thời hạn, chứng nhận tra cứu được |
| Kênh tiếp cận | Website hiện có; bán hàng trực tiếp, hợp tác ngành hàng và giới thiệu là phương án cần thử nghiệm |
| Quan hệ khách hàng | Tự đăng ký, tự chọn gói; hỗ trợ xử lý thanh toán, hồ sơ, gia hạn và sự cố |
| Nguồn thu | Phần phí nền tảng trong tiền mua gói; báo giá dự án riêng chưa có luồng hoàn chỉnh |
| Nguồn lực chính | Danh mục đủ quyền, hợp đồng, đội vận hành, dữ liệu giao dịch, hệ thống web và phát nhạc |
| Hoạt động chính | Thu nhận và duyệt nhạc, bán gói, duy trì trình phát, hỗ trợ doanh nghiệp, đối soát và chi trả |
| Đối tác chính | Chủ sở hữu quyền; đơn vị thanh toán, kế toán, tư vấn quyền và hạ tầng khi mở rộng |
| Cấu trúc chi phí | Hạ tầng, lưu trữ, băng thông, kiểm tra hồ sơ, vận hành, chăm sóc, tiếp thị, thanh toán và xử lý khiếu nại |

Các kênh bán, đối tác và chi phí ở bảng này là khung thiết kế cần hoàn thiện. Không nên mô tả chúng là quan hệ hợp tác hoặc mức chi phí đã phát sinh thực tế.

## 5. Phạm vi sản phẩm đã có và phần chưa hoàn chỉnh

| Nhóm chức năng | Hiện trạng MVP | Ý nghĩa cho thiết kế business |
| --- | --- | --- |
| Tài khoản | Có xác thực và ba nhóm vai trò | Đã phân biệt bên mua, bên cung cấp và bên vận hành |
| Cung cấp nội dung | Upload MP3, tải PDF bằng chứng quyền, khai báo hai nhóm quyền | Có đầu vào cho quy trình tiếp nhận nội dung |
| Kiểm duyệt | Admin tải hồ sơ, xác nhận và duyệt hoặc từ chối | Việc kiểm tra nội dung hồ sơ vẫn cần con người |
| Danh mục công khai | Chỉ hiển thị bài đang cung cấp, đã có xác nhận hồ sơ | Có nơi minh bạch danh mục và chủ sở hữu quyền |
| Mua gói | Có tạo đơn, tính giá trên máy chủ, chống lặp cùng yêu cầu | Có nền cho quy trình bán hàng có lưu vết |
| Thu tiền | Mock có điều kiện hoặc xác nhận thủ công | Chưa phải luồng thu tiền tự động qua ngân hàng |
| Chứng nhận | Có PDF, phụ lục, QR, tải lại, tra cứu và thu hồi | Là chứng nhận của nền tảng theo phạm vi đơn hàng |
| Phát nhạc | Có kiểm tra quyền, thời hạn, phiên và số luồng | Không phải giải pháp DRM hoặc định vị vật lý cơ sở |
| Theo dõi sử dụng | Có quy tắc lượt nghe và giới hạn theo ngày | Có dữ liệu đầu vào cho phân bổ quỹ trong MVP |
| Quyết toán | Có chốt tháng, chia theo quyền, khấu trừ và số dư chờ | Chính sách kế toán, thuế và xử lý ngoại lệ cần được phê duyệt |
| Chi trả | Có nhập thời điểm và tham chiếu chuyển tiền thực tế | Chỉ ghi nhận, chưa tự chuyển khoản |
| Quản trị tổ chức, báo cáo tổng hợp | Có một số màn hình, mức hoàn thiện không đồng đều | Không nên coi mọi màn hình là năng lực đã hoàn chỉnh |

Các năng lực chưa có luồng hoàn chỉnh gồm hóa đơn VAT, hoàn tiền, chargeback, tự gia hạn và trừ tiền, đổi bài giữa kỳ, xử lý tranh chấp theo hồ sơ vụ việc, cam kết SLA và quản trị nhân viên theo chi nhánh.

## 6. Sản phẩm được bán và phạm vi giấy phép

### 6.1. Gói nhạc nền

Một gói mặc định cấp quyền sử dụng 10 bài khác nhau đã được duyệt hồ sơ. Khách chọn bài trước khi đặt đơn. Danh sách bài được chốt theo đơn, cùng tên gói, số tiền, thông tin cơ sở, thời hạn, khu vực và sức chứa luồng phát.

Gói tiêu chuẩn không phải quyền truy cập toàn bộ thư viện. Admin có thể cấu hình số bài hoặc toàn thư viện cho một phiên bản gói khác, nhưng đó không phải mặc định của ba gói nền nhạc hiện tại.

### 6.2. Hai lớp quyền

| Nhóm | Cách hiểu trong nghiệp vụ | Dữ liệu cần có |
| --- | --- | --- |
| Quyền tác giả | Quyền đối với tác phẩm âm nhạc | Người có quyền, căn cứ quyền hoặc ủy quyền, phần thu nhập |
| Quyền liên quan | Quyền liên quan đến bản ghi, cuộc biểu diễn và các chủ thể liên quan theo hồ sơ | Người có quyền, căn cứ quyền hoặc ủy quyền, phần thu nhập |

Hồ sơ phải có cả hai nhóm. Split Sheet ghi tỷ lệ thu nhập trên tổng phần được phân bổ cho bài; tổng hai nhóm bằng 100%. Một người có thể tham gia cả hai nhóm. Hệ thống không tự mặc định tỷ lệ 50/50 là tỷ lệ pháp luật bắt buộc.

`in_house` thể hiện khai báo tự sản xuất và có đầy đủ quyền; `full_cleared` thể hiện khai báo đã nhận đủ quyền hoặc ủy quyền. Cả hai đều cần bằng chứng và admin kiểm tra. Đây là phân loại xử lý hồ sơ, không phải kết quả xác minh độc lập của cơ quan nhà nước.

### 6.3. Giới hạn sử dụng

Quyền sử dụng chỉ áp dụng cho các bài thuộc phạm vi gói và danh mục được cung cấp, phát trực tiếp qua MusicB2B Web Player tại đúng địa chỉ trên giấy phép, trong thời hạn còn hiệu lực và trong số luồng cho phép.

Nhạc từ YouTube, Spotify hoặc nguồn ngoài hệ thống không nằm trong phạm vi này. Quyền đồng bộ với TVC, quảng cáo, phân phối lại, chuyển nhượng hoặc cấp lại quyền không được tự suy ra từ gói nhạc nền.

## 7. Cách định giá hiện tại

### 7.1. Bảng giá mặc định

| Gói | Điều kiện trong một đơn | Giá cho kỳ 12 tháng | Quy đổi theo tháng | Danh mục mặc định | Luồng đồng thời mặc định |
| --- | --- | --- | --- | --- | --- |
| Starter | Một cơ sở, diện tích dưới 50 m² | 1.500.000 VNĐ | 125.000 VNĐ | 10 bài khác nhau | 1 |
| Business | Một cơ sở, từ 50 đến 150 m², gồm cả hai mốc | 4.200.000 VNĐ | 350.000 VNĐ | 10 bài khác nhau | 1 |
| Enterprise | Một cơ sở trên 150 m² hoặc nhiều cơ sở trong cùng đơn | 7.200.000 VNĐ mỗi cơ sở | 600.000 VNĐ mỗi cơ sở | 10 bài chung theo đơn | 1 cho mỗi cơ sở đã mua |
| Project | Nhu cầu dự án riêng, cần báo giá | Chưa có giá thanh toán cuối cùng | Không quy đổi như gói năm | Theo thỏa thuận | Theo thỏa thuận |

Giá tháng là số quy đổi của giá năm chia 12; MVP hiện không vì thế cung cấp quyền trả góp hoặc thu tiền hàng tháng cho các gói năm.

Bản ghi Project đang có giá tham khảo từ 500.000 VNĐ và cờ bắt buộc báo giá. API đặt gói không cho mua trực tiếp Project. Khoảng 500.000–3.000.000 VNĐ/bài trong ý tưởng ban đầu chưa phải khung báo giá tự động hoặc cam kết giá cuối cùng của hệ thống.

Các số trên chưa thể tự diễn giải thành giá đã gồm hoặc chưa gồm VAT: MVP chưa tách thuế trên giá bán. Đây là quyết định thương mại cần chốt trước khi công bố báo giá chính thức và xuất hóa đơn.

### 7.2. Các yếu tố hiện tác động đến giá

| Yếu tố | Cách xử lý hiện tại |
| --- | --- |
| Loại gói | Chọn mức giá và điều kiện diện tích tương ứng |
| Số cơ sở trong đơn | Nhân giá gói với số cơ sở; nhiều cơ sở chỉ được đặt dưới gói Enterprise |
| Thời hạn | Lấy từ cấu hình gói; mặc định ba gói nền nhạc là 12 tháng |
| Số bài | Phải chọn đúng giới hạn gói, hiện là 10; không cộng đơn giá từng bài trong luồng gói |
| Khu vực | Có trường vùng, mặc định tier_1; chưa tự tính hệ số giảm theo tỉnh hoặc loại đô thị |
| Thể loại, độ nổi tiếng và lượt nghe của bài | Chưa làm thay đổi giá đơn gói mặc định |
| Số người nghe hoặc doanh thu của quán | Chưa là đầu vào tính giá |
| Khuyến mãi và chiết khấu chuỗi | Chưa có cơ chế tự động trong luồng gói |
| Tỷ lệ phí nền tảng | Chia tiền sau khi xác định giá gói, không tự cộng thêm vào giá khách phải trả |

### 7.3. Công thức tính tiền khách hàng

Công thức đang áp dụng:

`Tổng tiền đơn = Giá một cơ sở cho toàn kỳ của gói × Số cơ sở trong đơn`

Giá một cơ sở là giá đã cấu hình cho toàn bộ thời hạn. Nếu admin tạo một phiên bản gói 6 tháng với mức giá riêng, máy chủ dùng đúng mức giá và thời hạn đó; không tự lấy giá gói 12 tháng chia đôi.

Máy chủ truy vấn giá gói, không dùng số tiền client tự gửi. Khách không tự sửa được số tiền thanh toán bằng cách sửa thông tin giá trên giao diện.

### 7.4. Ví dụ và các mốc diện tích

| Tình huống | Kết quả theo quy tắc hiện tại |
| --- | --- |
| Một quán 35 m², chọn Starter | 1.500.000 VNĐ cho 12 tháng và 10 bài |
| Một quán 49,99 m², chọn Starter | Đủ điều kiện diện tích Starter |
| Một quán đúng 50 m² | Thuộc Business, không thuộc Starter |
| Một quán 90 m², chọn Business | 4.200.000 VNĐ cho 12 tháng và 10 bài |
| Một quán đúng 150 m² | Vẫn thuộc Business |
| Một quán trên 150 m² | Thuộc Enterprise nếu là đơn một cơ sở |
| Hai cơ sở trong một đơn Enterprise | 7.200.000 × 2 = 14.400.000 VNĐ/kỳ, mặc định 2 luồng |
| Ba cơ sở trong một đơn Enterprise | 7.200.000 × 3 = 21.600.000 VNĐ/kỳ, mặc định 3 luồng |
| Chọn 9 hoặc 11 bài cho gói giới hạn 10 | Không tạo được đơn hợp lệ |
| Thư viện chưa có đủ 10 bài hoàn tất hồ sơ | Chưa bán được gói tiêu chuẩn 10 bài |

Diện tích là thông tin khách khai báo. Hệ thống kiểm tra giá trị và điều kiện gói, chưa tự đo diện tích hoặc xác nhận giấy tờ mặt bằng.

### 7.5. Định giá theo khu vực

Trang giá hiện ghi phạm vi tối ưu cho Hà Nội, TP.HCM và đô thị loại I. Dữ liệu đã có `region_tier` để hỗ trợ vùng khác. Chưa có bộ máy tự áp tỷ lệ 50%, 20% hoặc hệ số địa lý khác vào giá bán.

Khi mở rộng địa bàn, cần xây dựng bảng giá được duyệt cho từng vùng, xác định căn cứ áp dụng và lưu phiên bản. Chỉ việc có trường vùng trong database chưa tạo ra một chính sách giá vùng hoàn chỉnh.

### 7.6. Những điểm định giá cần quyết định trong thiết kế business

Thứ nhất, bước chuyển từ Starter sang Business làm giá tăng 2,8 lần dù cơ sở chỉ vừa vượt mốc diện tích. Cần kiểm chứng mức chấp nhận và cách xử lý diện tích thay đổi trong kỳ.

Thứ hai, quy tắc nhiều cơ sở hiện áp dụng trong từng đơn; hệ thống vẫn cho một tài khoản có nhiều đơn độc lập. Ví dụ, hai cơ sở đều dưới 50 m² có thể được mua bằng hai đơn Starter, tổng 3.000.000 VNĐ/năm, trong khi một đơn Enterprise gồm hai cơ sở là 14.400.000 VNĐ/năm. Hai phương án có cấu trúc chứng nhận khác nhau, nhưng chưa có bộ lợi ích Enterprise đủ rõ trong phần mềm để mặc định giải thích chênh lệch này.

Cần quyết định Enterprise là gói bắt buộc cho chuỗi hay là sản phẩm quản trị bổ sung. Một phương án cần đánh giá là lấy tổng giá phù hợp của từng cơ sở làm nền, rồi áp chính sách chuỗi được duyệt. Đây là phương án thiết kế, chưa phải công thức đã cài đặt.

Thứ ba, giới hạn 10 bài cho 12 tháng có thể ảnh hưởng trải nghiệm phát lặp. Hiện chưa có luồng đổi bài giữa kỳ hoặc đổi danh mục theo tháng. Nên kiểm chứng trước khi mô tả gói là giải pháp âm nhạc đủ cho mọi nhu cầu vận hành quanh năm.

Thứ tư, MVP chưa có giảm giá mua nhiều địa điểm, báo giá theo doanh thu, giá theo khung giờ hoặc điều chỉnh tự động theo thể loại. Không đưa các khả năng này vào báo giá như chức năng đã có.

### 7.7. Phân biệt với cách tính giá từng bài cũ

Hệ thống vẫn giữ luồng lịch sử mua từng bài để bảo toàn dữ liệu. Luồng này dùng giá tháng của mỗi bài nhân số chu kỳ, chia tiền trực tiếp theo tỷ lệ cũ 70% cho nghệ sĩ và 30% cho nền tảng; thời hạn chu kỳ được tính theo 30 ngày.

Luồng gói mới dùng giá theo diện tích/số cơ sở, thời hạn theo tháng lịch và quỹ bản quyền phân bổ theo lượt nghe. Tài liệu kinh doanh mới nên lấy luồng gói làm sản phẩm chính, đồng thời mô tả dữ liệu mua từng bài là phần tương thích cần có kế hoạch chuyển đổi.

Không cộng đồng thời doanh thu của giao dịch cũ, phần quỹ tạm ghi trong giao dịch gói và khoản đối soát nghệ sĩ để tính thành ba lần doanh thu.

## 8. Hành trình khách hàng và vòng đời đơn

### 8.1. Mua lần đầu

1. Khách xem bảng giá và danh mục công khai.
2. Khách đăng nhập bằng tài khoản doanh nghiệp.
3. Chọn gói phù hợp diện tích và số cơ sở.
4. Nhập tên cơ sở, mã số thuế, địa chỉ, diện tích và các địa điểm bổ sung nếu có.
5. Chọn đúng 10 bài đủ điều kiện, xác nhận phạm vi sử dụng.
6. Tạo đơn chờ thanh toán; hệ thống chốt giá và thông tin đơn.
7. Admin đối chiếu tiền và kích hoạt, hoặc dùng xác nhận mock trong môi trường thử đã bật tính năng.
8. Hệ thống xác định thời hạn, tạo chứng nhận, PDF và đường dẫn QR.
9. Khách tải chứng nhận và phát bài trong phạm vi gói.

Tên doanh nghiệp, địa chỉ và mã số thuế là thông tin bắt buộc. Kiểm tra định dạng mã số thuế hiện là 10 hoặc 13 chữ số; chưa kết nối cơ quan đăng ký để xác nhận chủ thể thực tế.

### 8.2. Trạng thái nghiệp vụ

| Trạng thái hiển thị | Ý nghĩa | Quyền phát |
| --- | --- | --- |
| Chờ thanh toán | Đã đặt nhưng chưa xác nhận thu tiền | Không |
| Đã trả tiền, chờ đến hạn | Gói gia hạn đã được xác nhận nhưng chưa bắt đầu | Chỉ có thể dùng gói khác đang còn hiệu lực |
| Đang hiệu lực | Đã kích hoạt và đang nằm trong khoảng thời gian cho phép | Có nếu bài đủ điều kiện và còn suất phát |
| Hết hạn | Đã qua thời điểm kết thúc | Không từ gói đó |
| Đã thu hồi | Admin đã thu hồi giấy phép | Không từ gói đó |

Trạng thái trả tiền và trạng thái được phép sử dụng cần được tách trong thiết kế. Nhãn PENDING của một giấy phép gia hạn đã trả tiền không có cùng ý nghĩa với đơn chưa thanh toán.

### 8.3. Chống tạo trùng

Cùng một mã yêu cầu và cùng nội dung đặt hàng trả về cùng một đơn. Gửi lại mã đó với nội dung khác bị từ chối. Xác nhận thanh toán lặp cho cùng đơn không tạo thêm một bộ giao dịch/chứng nhận mới.

Quy tắc này không có nghĩa hệ thống cấm khách chủ động tạo hai đơn hợp lệ bằng hai yêu cầu khác nhau. Quy trình xử lý mua nhầm hai đơn và hoàn tiền vẫn cần được thiết kế.

### 8.4. Gia hạn và thay đổi thông tin

Gói mới mua lần đầu bắt đầu khi xác nhận kích hoạt. Gia hạn bắt đầu sau thời hạn còn lại của gói liên quan nếu còn hạn; nếu đã hết hạn thì bắt đầu tại thời điểm kích hoạt. Kỳ gói mới cộng theo số tháng lịch được cấu hình.

Gia hạn là đơn mới với giá và dữ liệu được chốt cho lần mua mới. Hệ thống không tự thu tiền định kỳ và không tự bảo đảm gia hạn giữ nguyên mức giá cũ.

Đổi địa chỉ, chuyển pháp nhân, tăng diện tích, đổi bài giữa kỳ hoặc điều chỉnh giấy phép đã phát hành cần chính sách và luồng riêng. Không nên hứa khả năng chỉnh sửa các thông tin này tùy ý.

## 9. Quy trình cung cấp và duyệt nội dung

Nghệ sĩ tải MP3 tối đa 50 MB và PDF bằng chứng quyền tối đa 10 MB. Nghệ sĩ chọn loại hồ sơ, xác nhận quyền và khai báo người nhận của từng nhóm quyền. Bài chuyển sang chờ xét duyệt.

Admin tải hồ sơ và kiểm tra phạm vi ủy quyền, chủ thể, đối tượng quyền, thời hạn và khả năng cấp quyền qua nền tảng. Giao diện yêu cầu xác nhận đã kiểm tra hai lớp quyền trước khi duyệt. API cũng kiểm tra bài đã có thông tin và hồ sơ cần thiết.

Nếu hồ sơ hoặc âm thanh chưa phù hợp, admin từ chối và ghi lý do. Với bài cũ thiếu hồ sơ hoặc cần thay đổi hồ sơ, nghệ sĩ nộp lại qua màn hình Hồ sơ quyền; bài phải được duyệt lại trước khi cung cấp thương mại.

Nhật ký lưu người thao tác, thời gian, hồ sơ và kê khai tại các sự kiện nộp, duyệt và cập nhật tỷ lệ. Hồ sơ PDF được phục vụ qua quyền truy cập, không đưa vào danh mục công khai.

Việc phần mềm kiểm tra đủ trường và tổng tỷ lệ không thay cho việc đọc hợp đồng. Trước thương mại hóa cần ban hành checklist kiểm duyệt, quy trình xử lý quyền hết hạn, khiếu nại và rút tác phẩm.

## 10. Phát nhạc, địa điểm và lượt nghe

### 10.1. Điều kiện phát thương mại

Một yêu cầu phát phải thỏa đồng thời: tài khoản hợp lệ, bài được duyệt hồ sơ và đang cung cấp, có gói áp dụng cho bài còn hiệu lực, đúng phiên được cấp và không vượt sức chứa luồng phát.

Mỗi gói đơn lẻ mặc định có một luồng đồng thời. Đơn nhiều cơ sở có sức chứa bằng cấu hình luồng của gói nhân số cơ sở đã mua. Với một tài khoản có nhiều giấy phép phù hợp, sức chứa được xét theo từng giấy phép; không giới hạn cứng toàn tài khoản chỉ một luồng trong mọi trường hợp.

### 10.2. Vòng đời phiên

Trình phát giữ phiên bằng heartbeat mỗi 15 giây; phiên hết hạn sau 45 giây nếu không được duy trì. Thiết bị thứ hai bị chặn nếu hết suất. Dừng, kết thúc bài hoặc rời trình phát sẽ gửi yêu cầu giải phóng; nếu đóng đột ngột thì chờ hết hạn.

Khi tạm dừng, phiên có thể còn giữ tối đa 45 giây. Khi tiếp tục, trình phát kiểm tra lại quyền trước khi phát cả phần đã đệm. Sau thu hồi hoặc thay đổi điều kiện quyền, các yêu cầu mới bị chặn; trình phát đang hoạt động kiểm tra lại qua heartbeat.

Cơ chế này quản lý phiên và số luồng. Nó chưa đo vị trí địa lý thực tế hoặc bảo đảm không ai sửa client để sao chép dữ liệu âm thanh.

### 10.3. Lượt nghe được tính cho quỹ

Lượt hợp lệ phải dài hơn 30 giây liên tục, không tắt tiếng và có mức âm lượng trên 0 theo dữ liệu trình phát. Tạm dừng, tua hoặc tắt tiếng làm chuỗi thời gian hợp lệ bắt đầu lại. Phiên do máy chủ cấp và thời lượng báo cáo không được vượt thời gian đã trôi qua của phiên.

Một phiên chỉ ghi một lượt hợp lệ. Mặc định một tài khoản được tính tối đa 5 lượt/ngày cho cùng bài theo giờ Việt Nam; cấu hình cho phép từ 3 đến 5. Sau trần, khách vẫn có thể nghe nếu còn quyền, nhưng lượt đó không tăng phân bổ quỹ.

Nghệ sĩ nghe thử bài của mình và admin nghe kiểm duyệt không tham gia quỹ thương mại. Dữ liệu trình phát không chứng minh được loa vật lý có phát ra âm thanh; đây là cơ chế kiểm soát MVP, chưa phải hệ thống chống gian lận hoàn chỉnh.

## 11. Phân tách tiền và quỹ bản quyền

### 11.1. Tiền khách trả, phí nền tảng và quỹ

Gọi P là tiền của đơn và r là tỷ lệ phí đã chốt:

`Phí nền tảng F = làm tròn xuống (P × r)`

`Quỹ bản quyền R = P − F`

Tỷ lệ thực tế lấy mức cấu hình gói nhưng không vượt trần chính sách được cài đặt theo ngày thành lập: 40% trong 5 năm đầu, 30% trong giai đoạn tiếp theo đến trước năm thứ 11 và 25% sau đó. Nếu cấu hình gói thấp hơn trần thì dùng mức thấp hơn. Nếu chưa cấu hình ngày thành lập, phần mềm hiện dùng trần 40%.

Đây là cách phần mềm thực thi chính sách phí, không tự chứng minh đơn vị vận hành thuộc đối tượng được áp dụng một cơ chế pháp lý cụ thể. Căn cứ quyền, hợp đồng, tư cách chủ thể và chính sách tài chính cần được xác nhận riêng trước vận hành thương mại.

| Gói một cơ sở | Tiền đơn | Phí với giả định r = 40% | Quỹ bản quyền 60% |
| --- | --- | --- | --- |
| Starter | 1.500.000 | 600.000 | 900.000 |
| Business | 4.200.000 | 1.680.000 | 2.520.000 |
| Enterprise | 7.200.000 | 2.880.000 | 4.320.000 |

Tỷ lệ và số tiền của giao dịch được lưu cố định. Thay đổi giá hoặc mức phí của gói không làm viết lại giao dịch đã tạo. Phí nền tảng là nguồn để trang trải vận hành, chưa phải lợi nhuận thuần.

### 11.2. Kỳ quỹ hiện tại

MVP cộng quỹ từ các gói có thời điểm xác nhận thanh toán trong tháng và phân bổ cho lượt hợp lệ của tháng đó, theo tháng giờ Việt Nam. Admin chỉ chốt tháng đã kết thúc. Kỳ đã chốt được giữ nguyên dữ liệu phân bổ.

Ví dụ, tiền một gói năm mua trong tháng 1 đang được đưa toàn bộ vào quỹ tháng 1, không trải đều 12 tháng. Cách làm này đơn giản cho MVP nhưng có thể khiến tháng thu nhiều gói và tháng ít thu tiền có quỹ khác nhau dù thời lượng dịch vụ gần giống nhau.

Thiết kế business phải chọn giữ cách ghi theo tiền thu hay phát triển phân bổ giá trị dịch vụ theo thời hạn. Chính sách quỹ và chính sách ghi nhận doanh thu kế toán là hai vấn đề cần được xác định rõ, không suy ra tự động từ dữ liệu MVP.

### 11.3. Công thức chia theo lượt nghe

`Phần của bài i = Tổng quỹ kỳ × Lượt hợp lệ của bài i / Tổng lượt hợp lệ của kỳ`

Quỹ hiện là quỹ chung của các gói trong kỳ, không chia riêng từng khách hay từng danh sách 10 bài. Vì vậy không thể khẳng định tiền của riêng một khách chỉ được chuyển đến đúng 10 bài khách đó chọn.

Hệ thống phân bổ tiếp phần của từng bài cho các chủ sở hữu theo Split Sheet. Việc làm tròn đến VNĐ dùng phần dư để tổng tiền chia không bị thất thoát do làm tròn. Nếu một người nhận ở cả hai nhóm, các khoản được cộng về cùng nghệ sĩ, không nhân đôi số lượt hợp lệ.

### 11.4. Ví dụ chia quỹ

Giả định trong một kỳ có 300.000.000 VNĐ tiền gói được xác nhận và tỷ lệ phí của mọi đơn đều là 40%. Phí nền tảng là 120.000.000 VNĐ; quỹ là 180.000.000 VNĐ. Kỳ có 10.000 lượt hợp lệ:

| Bài | Lượt hợp lệ | Tỷ trọng | Phần được phân bổ |
| --- | --- | --- | --- |
| A | 4.000 | 40% | 72.000.000 VNĐ |
| B | 3.500 | 35% | 63.000.000 VNĐ |
| C | 2.500 | 25% | 45.000.000 VNĐ |
| Tổng | 10.000 | 100% | 180.000.000 VNĐ |

Giả định riêng bài A có nhạc sĩ sở hữu phần quyền tác giả 60% thu nhập và nhà sản xuất nhận phần quyền liên quan 40%. Hai bên lần lượt được phân bổ 43.200.000 và 28.800.000 VNĐ trước khấu trừ. Tỷ lệ này là giả định theo thỏa thuận, không phải tỷ lệ tự động bắt buộc cho mọi bài.

Nếu một kỳ không có lượt hợp lệ, quỹ được ghi là chưa phân bổ. MVP chưa có chính sách tự động chuyển phần chưa phân bổ sang kỳ sau, phân chia tối thiểu hoặc hoàn lại khách hàng; cần quyết định trước vận hành chính thức.

## 12. Thuế, số dư và chi trả

Admin phải nhập và xác nhận tỷ lệ khấu trừ áp dụng khi chốt kỳ; không có một tỷ lệ thuế mặc định cho mọi nghệ sĩ. MVP đang dùng một tỷ lệ chung được xác nhận cho cả kỳ, chưa phân loại thuế chi tiết theo từng người nhận.

Công thức hiện tại:

`Khấu trừ = làm tròn xuống (Phần được phân bổ × Tỷ lệ khấu trừ của kỳ)`

`Số tiền nhận = Phần được phân bổ − Khấu trừ`

Ví dụ thuần túy để minh họa: nếu một người được phân bổ 1.000.000 VNĐ và tỷ lệ giả định là 5%, phần khấu trừ là 50.000 VNĐ, số tiền còn lại là 950.000 VNĐ. Không dùng ví dụ 5% này làm kết luận về mức thuế của bất kỳ chủ thể thực tế nào.

Số dư chờ được cộng dồn qua các kỳ. Admin chỉ ghi nhận chi theo luồng hiện tại khi tổng chờ của nghệ sĩ đạt tối thiểu 200.000 VNĐ; thao tác chi xử lý toàn bộ các khoản pending của nghệ sĩ đó. MVP chưa có rút một phần, chia nhiều đợt hoặc người nhận tự gửi lệnh rút tiền.

Khi ghi đã chi, admin nhập thời điểm chuyển khoản thực tế và mã tham chiếu ngân hàng. Hệ thống lưu thêm người nhập và thời điểm nhập. Không được dùng thời điểm nhập để giả định thời điểm ngân hàng thực sự chuyển tiền.

Có mốc theo dõi kết thúc kỳ cộng 6 tháng và cờ quá hạn cho khoản đang chờ. Ngưỡng tối thiểu không tự loại bỏ nghĩa vụ xử lý các khoản quá hạn theo hợp đồng và quy định áp dụng. Phần mềm chưa thực hiện chuyển tiền và chưa tự bảo đảm việc chi đúng hạn ngoài đời.

## 13. Mô hình doanh thu và chi phí để thiết kế business

### 13.1. Những khái niệm nên tách trong báo cáo

| Chỉ tiêu | Ý nghĩa sử dụng |
| --- | --- |
| Tổng giá trị gói đã xác nhận | Tổng số tiền đơn đã được xác nhận trong kỳ lựa chọn |
| Phần phí nền tảng | Số tiền nền tảng giữ lại theo tỷ lệ chốt từng đơn |
| Quỹ bản quyền | Phần dành cho các chủ thể có quyền, chưa phải tiền nền tảng được tự do sử dụng |
| Phần quỹ chưa phân bổ | Quỹ chưa có cơ sở chia trong kỳ |
| Số đã phân bổ, chờ chi | Nghĩa vụ chi theo dữ liệu đối soát |
| Số đã chi thực tế | Khoản có ngày chuyển và tham chiếu đã ghi nhận |
| Chi phí vận hành | Hạ tầng, nhân sự, bán hàng, hỗ trợ, thanh toán và các khoản khác |
| Kết quả sau chi phí trong mô phỏng | Phí nền tảng trừ các chi phí đã đưa vào mô hình, chưa mặc định là lợi nhuận kế toán |

### 13.2. Các nhóm chi phí cần thu thập

Chi phí hạ tầng gồm lưu file nhạc, PDF, database, băng thông phát nhạc, sao lưu và giám sát. Chi phí vận hành gồm kiểm tra quyền, hỗ trợ nghệ sĩ, đối chiếu thanh toán, chăm sóc doanh nghiệp và xử lý khiếu nại. Chi phí tăng trưởng gồm tìm khách, bán hàng, giới thiệu và giữ chân khách.

Cần ghi riêng phí thanh toán, hoàn tiền, chi phí pháp lý và thuế nghĩa vụ của pháp nhân. Không lấy quỹ bản quyền làm phần dự phòng bù chi phí nền tảng nếu chưa có căn cứ sử dụng phù hợp.

### 13.3. Ví dụ mô phỏng năm kinh doanh

Chỉ để tính thử thiết kế: giả định bán 300 gói Starter trong một năm, tất cả đã thu tiền, mỗi gói 1.500.000 VNĐ; phí nền tảng 40%; phí dịch vụ thanh toán giả định bằng 1% tiền khách trả. Giả định chi phí cố định cả năm là 120.000.000 VNĐ, gồm hạ tầng 40 triệu, vận hành 60 triệu và tiếp thị 20 triệu.

| Khoản | Cách tính | Giá trị giả định |
| --- | --- | --- |
| Tiền gói | 300 × 1.500.000 | 450.000.000 VNĐ |
| Phần nền tảng | 450.000.000 × 40% | 180.000.000 VNĐ |
| Quỹ bản quyền | 450.000.000 × 60% | 270.000.000 VNĐ |
| Phí thanh toán giả định | 450.000.000 × 1% | 4.500.000 VNĐ |
| Chi phí cố định giả định | Hạ tầng + vận hành + tiếp thị trong cùng năm | 120.000.000 VNĐ |
| Phần còn lại sau các chi phí đã giả định | 180.000.000 − 4.500.000 − 120.000.000 | 55.500.000 VNĐ |

Đây không phải dự báo đã xác thực hoặc lợi nhuận sau thuế. Mô phỏng chưa đưa VAT, nghĩa vụ thuế doanh nghiệp, hoàn tiền, chi phí thay đổi khác, nợ xấu hoặc khác biệt thời điểm thu và ghi nhận vào công thức. Các con số chi phí và phí thanh toán không lấy từ hợp đồng thực tế của dự án.

### 13.4. Hòa vốn và độ nhạy

Trong cùng giả định năm ở trên:

`Phần đóng góp một gói = Giá gói × Tỷ lệ phí nền tảng − Phí thanh toán một gói`

`Số gói hòa vốn mô phỏng = làm tròn lên (Chi phí cố định năm / Phần đóng góp một gói)`

| Tỷ lệ nền tảng giả định | Phần nền tảng/gói Starter | Phí thanh toán giả định/gói | Phần đóng góp/gói | Số gói cần để bù 120 triệu chi phí cố định/năm |
| --- | --- | --- | --- | --- |
| 40% | 600.000 | 15.000 | 585.000 | 206 |
| 30% | 450.000 | 15.000 | 435.000 | 276 |
| 25% | 375.000 | 15.000 | 360.000 | 334 |

Mô hình này cho thấy thay đổi tỷ lệ phí ảnh hưởng số khách cần có. Khi viết kế hoạch chính thức phải thay giả định bằng báo giá hạ tầng, kế hoạch nhân sự, chi phí thu hút khách, cơ cấu gói và chính sách tài chính đã duyệt. Số chi phí ở đây là chi phí năm; không trộn với số bán hoặc phí quy đổi theo tháng.

## 14. Vận hành và trách nhiệm

| Hoạt động | Người chịu trách nhiệm nghiệp vụ đề xuất | Quyền trong MVP |
| --- | --- | --- |
| Khai báo quyền và cung cấp bản ghi | Nghệ sĩ hoặc đại diện quyền | ARTIST |
| Kiểm tra hợp đồng và duyệt bài | Nhân sự phụ trách quyền | ADMIN |
| Cấu hình giá, vùng và số luồng | Quản lý sản phẩm/thương mại | ADMIN |
| Đối chiếu và xác nhận thu tiền | Vận hành tài chính | ADMIN |
| Thu hồi chứng nhận | Nhân sự có thẩm quyền theo quy trình | ADMIN |
| Chốt đối soát và khấu trừ | Tài chính, kế toán | ADMIN |
| Chuyển tiền thực tế và ghi nhận | Nhân sự tài chính có thẩm quyền | Ngoài hệ thống + ADMIN ghi nhận |
| Sử dụng và quản lý chứng nhận | Chủ cơ sở hoặc người được doanh nghiệp giao | BUSINESS |

Hiện nhiều công việc tập trung vào cùng vai trò ADMIN. Khi có nhân sự thực tế, cần phân tách người cấu hình, người xác nhận tiền và người phê duyệt chi; quyền ADMIN không tự tương đương quy trình kiểm soát hai cấp.

Các quy trình cần có văn bản vận hành: thời gian duyệt hồ sơ, đối chiếu khoản tiền không rõ nội dung, phục hồi PDF lỗi, bài bị rút quyền, khách mua nhầm gói, thay đổi địa chỉ, tranh chấp quyền và chuyển giao công việc khi nhân sự nghỉ.

## 15. Mô hình nghiệp vụ và dữ liệu chính

| Đối tượng | Ý nghĩa nghiệp vụ | Quan hệ quan trọng |
| --- | --- | --- |
| Tài khoản | Chủ thể truy cập và vai trò | Có thể là bên mua, người cung cấp hoặc người vận hành |
| Bản nhạc | Nội dung âm thanh được đề nghị khai thác | Có chủ cung cấp, hồ sơ và trạng thái duyệt |
| Hồ sơ quyền | Bằng chứng và cam kết được lưu riêng tư | Liên quan bản nhạc và người nộp |
| Split Sheet | Các người nhận và phần thu nhập theo hai lớp quyền | Tổng tỷ lệ của một bài bằng 100% |
| Gói bán | Phiên bản sản phẩm và điều kiện giá | Có giá, kỳ, giới hạn bài, khu vực và số luồng |
| Đơn/giấy phép đã mua | Nội dung giao dịch đã chốt theo doanh nghiệp | Tham chiếu phiên bản gói và danh mục bài đã chọn |
| Cơ sở sử dụng | Địa chỉ và diện tích trong đơn | Một đơn có một hoặc nhiều cơ sở theo điều kiện gói |
| Giao dịch tiền | Bản ghi số tiền và phí | Liên quan đơn; tỷ lệ phí được giữ cố định |
| Chứng nhận | Tài liệu và mã tra cứu phạm vi sử dụng | Một chứng nhận chung cho đơn gói đã kích hoạt |
| Phiên phát | Suất phát được cấp cho thiết bị | Phụ thuộc tài khoản, bài và giấy phép đang hiệu lực |
| Lượt nghe hợp lệ | Sự kiện được dùng cho đối soát | Không trùng phiên và chịu giới hạn ngày |
| Kỳ đối soát | Quỹ và kết quả chia của tháng đã chốt | Có số liệu tổng và snapshot phân bổ |
| Khoản phải trả | Tiền được phân bổ, khấu trừ và trạng thái chi | Có người nhận, kỳ, ngày chuyển và tham chiếu |
| Nhật ký quyền | Dấu vết nộp, duyệt, sửa tỷ lệ | Giữ người thao tác và thời gian |

Trong thiết kế, cần phân biệt gói đang bán với giấy phép đã mua. Chỉnh giá gói là chỉnh sản phẩm cho đơn mới; không sửa lại giá hoặc phạm vi của chứng từ giao dịch cũ.

## 16. Danh sách use case cho tài liệu phân tích business

| Mã | Use case | Tác nhân | Kết quả mong muốn |
| --- | --- | --- | --- |
| UC01 | Xem danh mục và bảng giá | Khách công khai | Biết bài được cung cấp và điều kiện gói |
| UC02 | Nộp bản ghi và hồ sơ quyền | ARTIST | Bài vào hàng đợi cùng bằng chứng và Split Sheet |
| UC03 | Bổ sung hồ sơ cho bài cũ | ARTIST | Hồ sơ được lưu và bài được xét duyệt lại |
| UC04 | Duyệt hoặc từ chối bài | ADMIN | Chỉ cung cấp thương mại bài đã kiểm tra đủ hồ sơ |
| UC05 | Tạo đơn gói | BUSINESS | Giá, cơ sở, thời hạn và danh mục được chốt |
| UC06 | Xác nhận thanh toán | ADMIN; mock trong môi trường thử | Không tạo trùng và sinh chứng nhận đúng đơn |
| UC07 | Tải và xác minh chứng nhận | Chủ đơn, ADMIN, người có QR | Đối chiếu được phạm vi và trạng thái |
| UC08 | Phát nhạc có giấy phép | BUSINESS | Bài hợp lệ phát được, hết quyền hoặc hết suất thì bị chặn |
| UC09 | Gia hạn gói | BUSINESS và ADMIN xác nhận | Kỳ mới nối tiếp hợp lý, có đơn mới |
| UC10 | Thu hồi chứng nhận | ADMIN | Giấy phép đó dừng cấp quyền phát |
| UC11 | Chốt tỷ lệ đồng sở hữu | ADMIN | Đủ hai nhóm, tổng 100%, có dấu vết |
| UC12 | Chốt kỳ đối soát | ADMIN | Quỹ được chia một lần theo dữ liệu hợp lệ |
| UC13 | Ghi nhận chi trả thực tế | ADMIN | Có ngày chuyển, tham chiếu, người nhập và số dư được xử lý |
| UC14 | Xem tiền được phân bổ | ARTIST | Theo dõi từng kỳ, khấu trừ và trạng thái chi |
| UC15 | Thay đổi phiên bản gói | ADMIN | Giá mới không làm thay đổi giao dịch đã chốt |

Khi chuyển thành đặc tả use case, bổ sung cho mỗi mã: điều kiện trước, luồng chính, luồng thay thế, thông báo lỗi, điều kiện sau và dữ liệu kiểm toán cần giữ.

## 17. Quy tắc business cần thể hiện rõ

| Mã | Quy tắc |
| --- | --- |
| BR01 | Chỉ bài đã được duyệt hồ sơ và đang cung cấp mới vào danh mục thương mại |
| BR02 | Hồ sơ phải có cả quyền tác giả và quyền liên quan |
| BR03 | Tổng tỷ lệ thu nhập của các chủ sở hữu cho bài bằng 100% |
| BR04 | Gói tiêu chuẩn yêu cầu 10 bài khác nhau, được chọn trước khi tạo đơn |
| BR05 | Máy chủ quyết định giá và kỳ từ gói, không nhận số tiền do khách tự quyết |
| BR06 | Starter một cơ sở dưới 50 m²; Business một cơ sở từ 50 đến 150 m² |
| BR07 | Đơn nhiều cơ sở dùng Enterprise; đơn Enterprise một cơ sở phải trên 150 m² |
| BR08 | Giá đơn gói bằng giá toàn kỳ của một cơ sở nhân số cơ sở |
| BR09 | Chưa trả tiền hoặc chưa đến thời điểm bắt đầu thì không cấp quyền từ gói đó |
| BR10 | Gọi lặp cùng yêu cầu không được làm phát sinh bộ đơn/chứng nhận thứ hai |
| BR11 | Thời hạn gói mới tính theo tháng lịch, khác chu kỳ 30 ngày của luồng cũ |
| BR12 | Gia hạn không được làm mất thời hạn còn lại của gói liên quan |
| BR13 | Quyền phát còn phụ thuộc phạm vi bài, trạng thái quyền và số luồng, không chỉ nhãn đã thanh toán |
| BR14 | Lượt được tính phải dài hơn 30 giây liên tục, có âm lượng và không trùng phiên |
| BR15 | Mặc định chỉ tối đa 5 lượt/ngày/tài khoản/bài tham gia tính quỹ |
| BR16 | Giá, phí và tỷ lệ phí được giữ cố định trên giao dịch đã tạo |
| BR17 | Phí nền tảng và quỹ bản quyền phải được phân biệt trong báo cáo |
| BR18 | Đối soát mới chỉ áp dụng cho tháng đã kết thúc; kỳ đã chốt được giữ nguyên |
| BR19 | Tỷ lệ thuế cần được xác nhận cho kỳ; MVP chưa phân loại riêng từng người |
| BR20 | Chi trả hiện xử lý tổng số dư chờ đạt 200.000 VNĐ và phải có thông tin chuyển tiền thực tế |
| BR21 | Thu hồi giấy phép không tự tạo hoàn tiền hay đảo dòng tiền đã thu |
| BR22 | Không tự đổi bài, đổi địa điểm hay tăng số cơ sở trong giấy phép cũ |
| BR23 | Không dùng chứng nhận để bao phủ nhạc ngoài MusicB2B hoặc quyền đồng bộ chưa được thỏa thuận |
| BR24 | Việc có một tài khoản không đồng nghĩa có quyền phát không giới hạn tại mọi chi nhánh |

## 18. Chỉ số đo lường và các giả thuyết cần kiểm chứng

Các chỉ số dưới đây là bộ đo đề xuất; không mặc định mọi chỉ số đã có dashboard hoặc dữ liệu đủ sạch trong MVP.

| Nhóm | Chỉ số | Cách dùng |
| --- | --- | --- |
| Danh mục | Số bài có hồ sơ đã duyệt, số bài theo thể loại, tỷ lệ hồ sơ bị từ chối | Đánh giá năng lực cung ứng trước khi bán |
| Thu hút | Lượt xem giá, khách tạo đơn, khách xác nhận thanh toán | Xác định rơi rụng trong hành trình |
| Chuyển đổi | Số khách trả tiền chia số khách tạo đơn trong cùng nhóm theo dõi | Đo hiệu quả bán và thao tác thanh toán |
| Doanh thu | Tổng giá trị gói và phần phí nền tảng theo kỳ | Tách quy mô giao dịch với nguồn thu nền tảng |
| Gia hạn | Khách gia hạn chia khách đến hạn đủ điều kiện trong cùng cohort | Đo khả năng giữ chân |
| Sử dụng | Cơ sở có phát nhạc, lượt hợp lệ, ngày hoạt động | Đánh giá mức độ sử dụng dịch vụ |
| Chất lượng | Lỗi phát, thời gian khởi phát, số lần bị chặn phiên | Phát hiện khó khăn vận hành |
| Vận hành quyền | Thời gian duyệt, hồ sơ cần bổ sung, số khiếu nại | Đo tải công việc và rủi ro nội dung |
| Tài chính | Quỹ chưa phân bổ, khoản chờ chi, khoản quá mốc theo dõi | Theo dõi nghĩa vụ với chủ sở hữu |
| Hiệu quả bán | Chi phí thu hút khách, phần đóng góp và thời gian thu hồi chi phí | Chỉ tính sau khi có dữ liệu chi phí và khách thực tế |

Giả thuyết quan trọng để thử nghiệm là khách chấp nhận mức giá năm, 10 bài đáp ứng đủ một nhóm nhu cầu, doanh nghiệp duy trì dùng Web Player và nghệ sĩ chấp nhận cơ chế quỹ chung. Chưa nên đặt chỉ tiêu tăng trưởng hoặc cam kết lợi nhuận từ các giả thuyết chưa được đo.

## 19. Rủi ro và quyết định cần chốt

| Ưu tiên | Quyết định | Vì sao ảnh hưởng business | Trạng thái hiện tại |
| --- | --- | --- | --- |
| Cao | Pháp nhân, tư cách cấp phép và mẫu hợp đồng với người có quyền | Xác định ai có quyền cam kết điều gì với bên mua | Cần hoàn thiện theo hồ sơ thực tế |
| Cao | Giá đã gồm VAT hay chưa và cách phát hành hóa đơn | Ảnh hưởng số phải thu, báo giá và kế toán | Chưa có engine thuế giá bán/hóa đơn |
| Cao | Enterprise so với nhiều đơn riêng cho chi nhánh | Tránh giá chuỗi thiếu hợp lý và khó bán | Công thức hiện tại có chênh lệch lớn trong một số tình huống |
| Cao | Tiêu chuẩn danh mục và quyền đổi 10 bài | Quyết định giá trị sử dụng suốt 12 tháng | Danh mục được chốt; chưa có đổi giữa kỳ |
| Cao | Cách hình thành quỹ cho gói năm | Ảnh hưởng công bằng giữa tháng và người nhận | Thu vào tháng nào, đưa quỹ vào tháng đó |
| Cao | Dừng bài hoặc mất quyền trong khi khách còn hạn | Cần thay bài, bồi hoàn hoặc cách xử lý hợp đồng | Đã có chặn phát, chưa có luồng bồi hoàn/thay thế hoàn chỉnh |
| Cao | Hoàn tiền, thanh toán trùng và chargeback | Ảnh hưởng số dư, quỹ và chứng nhận | Chưa có luồng hoàn chỉnh |
| Cao | Khấu trừ theo từng loại người nhận | Tránh áp cùng một cách xử lý cho mọi trường hợp | MVP dùng một tỷ lệ được xác nhận cho kỳ |
| Cao | Khoản nhỏ nhưng đến mốc phải xử lý | Ngưỡng chi không tự thay cho nghĩa vụ chi trả | Có cộng dồn và cờ theo dõi, cần quy trình ngoại lệ |
| Trung bình | Tự gia hạn và thông báo đến hạn | Ảnh hưởng giữ chân và vận hành thu tiền | Hiện khách chủ động tạo đơn gia hạn |
| Trung bình | Quản trị nhân viên/chi nhánh và phân quyền tài chính | Giảm chia sẻ tài khoản và rủi ro thao tác | Vai trò hiện còn tập trung |
| Trung bình | Giá vùng và chiết khấu | Ảnh hưởng khả năng bán ngoài khu vực mục tiêu | Có dữ liệu vùng, chưa tự áp hệ số |
| Trung bình | SLA, hỗ trợ, phát khi mất mạng | Ảnh hưởng kỳ vọng của khách hàng | Chưa có cam kết và luồng offline hoàn chỉnh |
| Sau MVP | Báo giá và cấp quyền đồng bộ dự án | Khác phạm vi và cách định giá nhạc nền | Project đang chặn mua trực tiếp để báo giá riêng |

## 20. Lộ trình đề xuất để hoàn thiện business

Giai đoạn một là hoàn thiện khả năng bán một sản phẩm cụ thể: đủ danh mục có quyền, hồ sơ pháp nhân và hợp đồng, chính sách giá rõ VAT, quy tắc Enterprise, đổi/rút bài, hoàn tiền và quy trình hỗ trợ. Chỉ nên dùng một nhóm khách hàng nhỏ để kiểm chứng vận hành và mức sẵn sàng trả.

Giai đoạn hai là giảm thao tác tài chính thủ công: cổng thanh toán có xác minh thông báo, đối chiếu giao dịch, hóa đơn, cảnh báo gia hạn, thông báo quyết toán và kiểm soát quyền nhân sự. Mỗi tính năng cần giữ được lịch sử đơn và số tiền đã chốt.

Giai đoạn ba là mở rộng giá trị sản phẩm: phân quyền chi nhánh, thư viện lớn hơn hoặc thay đổi bài theo chính sách, playlist theo hoàn cảnh, báo giá dự án riêng và báo cáo phục vụ chuỗi. Định giá cho các tính năng này cần dựa trên thử nghiệm và chi phí thực tế, chưa phải gói đã có sẵn.

## 21. Khung sử dụng để viết thiết kế business

Có thể chuyển tài liệu này thành hồ sơ thiết kế theo thứ tự: mục tiêu và vấn đề; phân khúc và giá trị; phạm vi sản phẩm; tác nhân; hành trình; danh mục sản phẩm và giá; quy tắc cấp phép; mô hình dữ liệu nghiệp vụ; luồng tiền; quy trình đối soát; ngoại lệ; chỉ số; yêu cầu vận hành; tiêu chí nghiệm thu; các quyết định còn mở.

Đoạn mô tả có thể dùng làm phần mở đầu:

“MusicB2B là nền tảng cung cấp quyền sử dụng nhạc nền có thời hạn cho cơ sở kinh doanh thông qua danh mục bản ghi có hồ sơ quyền được kiểm tra. Doanh nghiệp chọn gói theo diện tích và số địa điểm, đăng ký thông tin cơ sở, chọn danh mục bài và nhận chứng nhận điện tử sau khi giao dịch được xác nhận. Việc sử dụng được thực hiện qua Web Player với kiểm tra thời hạn và số luồng phát. Nền tảng lưu vết sử dụng và phân bổ quỹ bản quyền theo chính sách đối soát cho các chủ sở hữu quyền.”

Đoạn mô tả nguồn thu có thể sử dụng:

“Doanh nghiệp thanh toán giá gói cho toàn kỳ sử dụng. Nền tảng giữ lại phần phí quản lý theo tỷ lệ đã chốt và ghi nhận phần còn lại thành quỹ bản quyền. Nguồn để trang trải chi phí vận hành là phần phí nền tảng, trong khi tiền phân bổ cho chủ thể có quyền được theo dõi riêng. Lợi nhuận cần được tính sau các chi phí và nghĩa vụ tài chính áp dụng, không bằng toàn bộ số tiền mua gói.”

## 22. Căn cứ mô tả và giới hạn của tài liệu

Các mức giá và điều kiện sản phẩm được đối chiếu với cấu hình API local và mã nguồn tại mốc commit `150a75f`. Đây là cấu hình của sản phẩm, không phải bảng giá Nhà nước, dữ liệu khảo sát thị trường hay chứng minh giá đã tối ưu thương mại.

Nguồn triển khai chính trong repository:

| Nội dung | Vị trí đối chiếu |
| --- | --- |
| Danh mục và giá gói mặc định | `db-init/migrations/2026-11-25-license-plans.sql` |
| Điều kiện diện tích, số bài, công thức giá và trần phí | `backend/src/modules/licensing/policy.js` |
| Tạo đơn, lưu giá/phí, kích hoạt và gia hạn | `backend/src/modules/licensing/orders.js` |
| Hồ sơ quyền, tổng tỷ lệ và kiểm duyệt | `backend/src/modules/rights/` và `backend/src/models/track.model.js` |
| Số luồng, giữ và giải phóng phiên | `backend/src/modules/licensing/leases.js` |
| Lượt nghe hợp lệ và giới hạn ngày | `backend/src/modules/licensing/plays.js`, `frontend/lib/listen-session.mjs` |
| Chia quỹ, khấu trừ và ghi nhận chi | `backend/src/modules/licensing/royalties.js` |
| Chứng nhận và phạm vi | `backend/src/modules/certificates/` |
| Luồng mua từng bài lịch sử | `backend/src/models/subscription.model.js` |
| Hướng dẫn thao tác | `docs/huong-dan-mua-goi-10-va-chung-nhan.md` |
| Hồ sơ quyền và kiểm toán | `docs/rights-compliance-revision.md` |

Kết quả kiểm thử được ghi nhận ở lần hoàn thiện chức năng trước: 53 bài backend, 20 bài frontend, build production và kịch bản Chrome gồm upload hồ sơ, duyệt, mua gói, PDF, QR, phát và chặn thiết bị thứ hai. Kết quả phần mềm này không đồng nghĩa đã hoàn thành hồ sơ pháp lý hoặc sẵn sàng cung cấp dịch vụ thương mại trên diện rộng.

Về nguồn văn bản, [Cổng thông tin Chính phủ công bố Nghị định 134/2026/NĐ-CP](https://vanban.chinhphu.vn/?docid=217833&pageid=27160) có hiệu lực từ 09/04/2026. Phạm vi áp dụng các nghĩa vụ về quyền, trần chi phí quản lý, thuế và quyết toán phải được đối chiếu với tư cách đơn vị và hợp đồng thực tế; không dùng các con số trong cấu hình MVP làm kết luận pháp lý phổ quát.
