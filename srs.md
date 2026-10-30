# TÀI LIỆU PHÂN TÍCH MODULE HỆ THỐNG AI CẢNH BÁO HỌC VỤ

## 1. Tổng quan

### 1.1. Tên đề tài
**Xây dựng hệ thống AI cảnh báo học vụ cho sinh viên có nguy cơ nợ học phần dựa trên dữ liệu học tập.**

### 1.2. Mục tiêu hệ thống
- Thu thập và quản lý dữ liệu học tập của sinh viên.
- Phát hiện sớm sinh viên có nguy cơ không đạt học phần.
- Hiển thị mức độ nguy cơ và các yếu tố có liên quan đến dự đoán.
- Đề xuất lộ trình học tập phù hợp để sinh viên cải thiện kết quả.
- Hỗ trợ giảng viên theo dõi và đưa ra biện pháp hỗ trợ.
- Cung cấp công cụ cho quản trị viên quản lý dữ liệu, tài khoản và hoạt động hệ thống.

### 1.3. Phạm vi và giả định
- Các học phần thử nghiệm gồm: **Nhập môn lập trình, Kỹ thuật lập trình, Cấu trúc dữ liệu**.
- Ở giai đoạn hiện tại, dữ liệu có thể là **dữ liệu mô phỏng** hoặc được nhập thủ công/từ tệp CSV, Excel.
- Hệ thống **chưa tích hợp trực tiếp với LMS**. Vì vậy, tài liệu không xem LMS là tác nhân bên ngoài và không giả định dữ liệu được đồng bộ tự động từ LMS.
- Mô hình AI Python đã có sẵn; việc tích hợp vào hệ thống cần bảo đảm dữ liệu đầu vào đúng định dạng mà mô hình yêu cầu.
- Các chức năng mô tả dưới đây là yêu cầu cần xây dựng, không đồng nghĩa rằng chúng đã được triển khai hoàn chỉnh.

### 1.4. Tác nhân chính
1. **Sinh viên:** xem dữ liệu và nguy cơ học tập của bản thân, nhận cảnh báo, theo dõi lộ trình học tập.
2. **Giảng viên:** theo dõi lớp/học phần được phân công, xem sinh viên có nguy cơ và ghi nhận hoạt động hỗ trợ.
3. **Quản trị viên (Admin):** quản lý tài khoản, phân quyền, dữ liệu, học phần và giám sát hệ thống.
4. **Dịch vụ AI dự đoán (tùy kiến trúc):** chỉ xem là tác nhân phụ khi mô hình được triển khai thành dịch vụ độc lập, ví dụ Python FastAPI. Nếu mô hình chạy như một mô-đun nội bộ thì không cần biểu diễn thành tác nhân bên ngoài.

### 1.5. Kiến trúc tham khảo
- **Frontend:** React.
- **Backend API:** ASP.NET Core Web API.
- **Cơ sở dữ liệu:** SQL Server.
- **Dịch vụ AI:** Python/FastAPI nếu cần tách mô hình thành dịch vụ độc lập.
- **Nhập dữ liệu:** biểu mẫu thủ công hoặc tệp CSV/Excel trong giai đoạn chưa có tích hợp LMS.

---

## 2. Quy ước về yêu cầu

Mỗi module gồm:
- **Mô tả module:** vai trò và phạm vi xử lý.
- **Chức năng (FR):** hệ thống cần làm gì.
- **Yêu cầu phi chức năng (NFR):** các tiêu chí về bảo mật, hiệu năng, độ tin cậy, khả năng sử dụng và bảo trì.

Các mã như `MOD01-F01` là mã định danh yêu cầu, giúp liên kết với User Story, API, bảng dữ liệu và test case.

---

## 3. MOD01 – Xác thực và đăng nhập

### 3.1. Mô tả
Module xác thực danh tính người dùng trước khi cho phép truy cập hệ thống. Sau khi đăng nhập, hệ thống xác định vai trò để điều hướng đến giao diện và chức năng phù hợp. Module cũng quản lý phiên đăng nhập và đăng xuất.

### 3.2. Chức năng
- **MOD01-F01 – Đăng nhập:** Người dùng nhập thông tin đăng nhập. Hệ thống kiểm tra thông tin, phản hồi lỗi phù hợp nếu không hợp lệ và chỉ tạo phiên đăng nhập khi xác thực thành công.
- **MOD01-F02 – Đăng xuất:** Người dùng kết thúc phiên làm việc. Hệ thống vô hiệu hóa hoặc xóa thông tin xác thực phía ứng dụng theo cơ chế đang sử dụng.
- **MOD01-F03 – Kiểm tra trạng thái tài khoản:** Chỉ tài khoản đang hoạt động mới được đăng nhập; tài khoản bị khóa hoặc vô hiệu hóa phải bị từ chối.
- **MOD01-F04 – Điều hướng theo vai trò:** Sau đăng nhập, hệ thống đưa người dùng đến khu vực Sinh viên, Giảng viên hoặc Admin tương ứng.
- **MOD01-F05 – Quản lý phiên:** Hệ thống kiểm tra tính hợp lệ của phiên/token và yêu cầu đăng nhập lại khi phiên hết hạn.
- **MOD01-F06 – Phản hồi lỗi xác thực:** Hiển thị thông báo dễ hiểu nhưng không tiết lộ thông tin nhạy cảm như mật khẩu hoặc chi tiết nội bộ.

### 3.3. Yêu cầu phi chức năng
- **MOD01-NFR01 – Bảo mật:** Mật khẩu phải được lưu dưới dạng băm an toàn, không lưu dạng văn bản thuần.
- **MOD01-NFR02 – An toàn phiên:** Token/phiên phải được quản lý an toàn; các API riêng tư phải kiểm tra xác thực.
- **MOD01-NFR03 – Hiệu năng:** Thao tác đăng nhập thông thường nên phản hồi trong khoảng 2 giây khi hệ thống hoạt động bình thường.
- **MOD01-NFR04 – Khả dụng:** Thông báo lỗi rõ ràng, giao diện hoạt động tốt trên kích thước màn hình phổ biến.

---

## 4. MOD02 – Quản lý tài khoản và phân quyền

### 4.1. Mô tả
Module cho phép Admin quản lý tài khoản và vai trò. Hệ thống phải bảo đảm người dùng chỉ xem hoặc thao tác với dữ liệu đúng phạm vi được cấp quyền.

### 4.2. Chức năng
- **MOD02-F01 – Xem danh sách tài khoản:** Admin xem, tìm kiếm và lọc tài khoản theo tên, mã người dùng, vai trò hoặc trạng thái.
- **MOD02-F02 – Tạo tài khoản:** Admin tạo tài khoản và gắn thông tin cần thiết như mã sinh viên/giảng viên, email, trạng thái.
- **MOD02-F03 – Cập nhật tài khoản:** Admin cập nhật thông tin được phép sửa, không làm mất liên kết đến dữ liệu học tập đã có.
- **MOD02-F04 – Khóa/mở khóa tài khoản:** Admin thay đổi trạng thái tài khoản; hệ thống lưu lại người thực hiện và thời điểm thay đổi.
- **MOD02-F05 – Gán vai trò:** Admin gán vai trò Sinh viên, Giảng viên hoặc Quản trị viên theo quy định.
- **MOD02-F06 – Kiểm tra quyền truy cập:** Backend kiểm tra quyền ở từng API, không chỉ ẩn nút trên giao diện.
- **MOD02-F07 – Phân tách phạm vi dữ liệu:** Sinh viên chỉ được xem dữ liệu của mình; giảng viên chỉ xem lớp/học phần được phân công; Admin được truy cập theo quyền quản trị.
- **MOD02-F08 – Ghi nhật ký thay đổi:** Lưu các thao tác quan trọng như tạo tài khoản, đổi vai trò và khóa tài khoản.

### 4.3. Yêu cầu phi chức năng
- **MOD02-NFR01 – Phân quyền nhất quán:** Tất cả API cần dữ liệu riêng tư phải kiểm tra quyền truy cập.
- **MOD02-NFR02 – Bảo vệ dữ liệu:** Chỉ thu thập và hiển thị dữ liệu cần thiết cho vai trò tương ứng.
- **MOD02-NFR03 – Toàn vẹn:** Không xóa hoặc thay đổi liên kết học tập ngoài ý muốn khi cập nhật tài khoản.
- **MOD02-NFR04 – Truy vết:** Thao tác quản trị quan trọng phải có nhật ký.

---

## 5. MOD03 – Quản lý học phần, lớp học và phân công

### 5.1. Mô tả
Module quản lý cấu trúc học vụ, gồm học phần, lớp học, học kỳ, giảng viên phụ trách và danh sách sinh viên đăng ký học phần. Đây là cơ sở xác định phạm vi dữ liệu mà sinh viên và giảng viên được xem.

### 5.2. Chức năng
- **MOD03-F01 – Quản lý học phần:** Tạo, xem, cập nhật và ngừng sử dụng học phần.
- **MOD03-F02 – Quản lý lớp/học kỳ:** Tạo lớp học phần, mã lớp, học kỳ và các thông tin liên quan.
- **MOD03-F03 – Phân công giảng viên:** Gán giảng viên vào lớp/học phần và cập nhật phân công khi cần.
- **MOD03-F04 – Quản lý danh sách sinh viên:** Thêm, cập nhật hoặc đưa sinh viên ra khỏi danh sách đăng ký theo quy tắc nghiệp vụ.
- **MOD03-F05 – Tra cứu học phần của sinh viên:** Hệ thống xác định các học phần sinh viên đang hoặc đã đăng ký.
- **MOD03-F06 – Kiểm tra liên kết dữ liệu:** Không cho phép tạo đăng ký trùng hoặc phân công đến đối tượng không tồn tại.
- **MOD03-F07 – Lọc theo học kỳ/lớp/học phần:** Hỗ trợ các module báo cáo và theo dõi nguy cơ lấy đúng phạm vi dữ liệu.

### 5.3. Yêu cầu phi chức năng
- **MOD03-NFR01 – Toàn vẹn tham chiếu:** Các quan hệ giữa học phần, lớp, giảng viên và sinh viên phải hợp lệ.
- **MOD03-NFR02 – Khả năng mở rộng:** Có thể bổ sung học phần và học kỳ mới mà không cần thay đổi lớn cấu trúc hệ thống.
- **MOD03-NFR03 – Dễ sử dụng:** Biểu mẫu tạo và cập nhật cần kiểm tra dữ liệu trước khi lưu.
- **MOD03-NFR04 – Phân quyền:** Chỉ Admin hoặc người được ủy quyền mới được thay đổi cấu trúc học vụ.

---

## 6. MOD04 – Quản lý dữ liệu học tập

### 6.1. Mô tả
Module lưu trữ dữ liệu học tập theo sinh viên, học phần và thời điểm. Dữ liệu có thể bao gồm điểm bài tập, điểm quiz, chuyên cần, tiến độ nộp bài và các chỉ số học tập khác mà hệ thống thực sự thu thập được. Dữ liệu dùng làm đầu vào cho mô hình AI.

### 6.2. Chức năng
- **MOD04-F01 – Lưu dữ liệu học tập:** Lưu bản ghi gắn với sinh viên, học phần, thời điểm và nguồn dữ liệu.
- **MOD04-F02 – Cập nhật dữ liệu:** Người có quyền cập nhật dữ liệu sai theo quy trình được phép; hệ thống ghi nhận thay đổi quan trọng.
- **MOD04-F03 – Xem dữ liệu học tập:** Sinh viên xem dữ liệu của bản thân; giảng viên xem dữ liệu trong lớp được phân công.
- **MOD04-F04 – Quản lý thời điểm dữ liệu:** Ghi nhận thời điểm đo/thu thập để hỗ trợ theo dõi biến động và dự đoán sớm.
- **MOD04-F05 – Xử lý giá trị thiếu:** Đánh dấu dữ liệu thiếu hoặc không hợp lệ; không tự ý thay thế bằng giá trị tùy tiện.
- **MOD04-F06 – Lưu nguồn dữ liệu:** Phân biệt dữ liệu mô phỏng, nhập thủ công và dữ liệu nhập từ tệp.
- **MOD04-F07 – Truy vấn dữ liệu theo kỳ:** Lọc dữ liệu theo sinh viên, học phần, lớp, học kỳ và khoảng thời gian.
- **MOD04-F08 – Chuẩn hóa cấu trúc đầu vào AI:** Chuyển dữ liệu sang đúng tên trường, kiểu dữ liệu, thứ tự và thang đo mà mô hình Python yêu cầu.

### 6.3. Yêu cầu phi chức năng
- **MOD04-NFR01 – Toàn vẹn dữ liệu:** Điểm số, tỷ lệ và số lượng phải nằm trong miền giá trị hợp lệ theo từng loại dữ liệu.
- **MOD04-NFR02 – Truy vết:** Mỗi bản ghi cần xác định được nguồn và thời điểm ghi nhận.
- **MOD04-NFR03 – Bảo mật:** Dữ liệu học tập chỉ hiển thị cho người có quyền.
- **MOD04-NFR04 – Tương thích mô hình:** Tên trường, kiểu dữ liệu, cách chuẩn hóa và xử lý thiếu phải nhất quán với pipeline huấn luyện.
- **MOD04-NFR05 – Không rò rỉ dữ liệu:** Khi dự đoán sớm, không đưa vào đầu vào các thông tin chỉ có sau thời điểm dự đoán, chẳng hạn điểm thi cuối kỳ nếu chưa diễn ra.

---

## 7. MOD05 – Nhập và kiểm tra chất lượng dữ liệu

### 7.1. Mô tả
Module cho phép Admin nhập dữ liệu học tập từ CSV/Excel hoặc biểu mẫu, kiểm tra lỗi trước khi ghi vào cơ sở dữ liệu và lưu lịch sử nhập. Module đặc biệt quan trọng trong giai đoạn hệ thống chưa kết nối LMS.

### 7.2. Chức năng
- **MOD05-F01 – Tải tệp dữ liệu:** Admin chọn tệp CSV/Excel theo định dạng được hỗ trợ.
- **MOD05-F02 – Kiểm tra định dạng tệp:** Kiểm tra phần mở rộng, cấu trúc cột, tiêu đề và dung lượng.
- **MOD05-F03 – Kiểm tra dữ liệu bắt buộc:** Phát hiện trường thiếu như mã sinh viên, mã học phần hoặc giá trị đặc trưng bắt buộc.
- **MOD05-F04 – Kiểm tra kiểu và miền giá trị:** Phát hiện điểm ngoài thang cho phép, ngày tháng sai hoặc dữ liệu sai kiểu.
- **MOD05-F05 – Phát hiện trùng lặp:** Phát hiện các dòng trùng theo khóa nghiệp vụ đã định nghĩa.
- **MOD05-F06 – Xem trước kết quả:** Hiển thị số dòng hợp lệ, số dòng lỗi và chi tiết lỗi trước khi xác nhận nhập.
- **MOD05-F07 – Nhập dữ liệu hợp lệ:** Chỉ ghi dữ liệu sau khi người dùng xác nhận; chính sách nhập một phần/toàn bộ phải được quy định rõ.
- **MOD05-F08 – Tải báo cáo lỗi:** Cho phép tải danh sách dòng lỗi và lý do để sửa.
- **MOD05-F09 – Ghi lịch sử nhập:** Lưu người nhập, thời gian, tên tệp, số dòng thành công/thất bại và trạng thái xử lý.
- **MOD05-F10 – Chặn nhập không hợp lệ:** Không đưa dữ liệu sai cấu trúc vào mô hình AI.

### 7.3. Yêu cầu phi chức năng
- **MOD05-NFR01 – Khả năng phục hồi:** Lỗi nhập dữ liệu không được để lại trạng thái cơ sở dữ liệu nửa chừng ngoài chính sách đã công bố.
- **MOD05-NFR02 – Hiệu năng:** Tệp có kích thước trong giới hạn cấu hình cần được kiểm tra trong thời gian chấp nhận được.
- **MOD05-NFR03 – An toàn tệp:** Kiểm tra định dạng và giới hạn kích thước; không thực thi nội dung tệp.
- **MOD05-NFR04 – Dễ sử dụng:** Lỗi phải chỉ rõ dòng/cột và nguyên nhân để người dùng sửa.
- **MOD05-NFR05 – Truy vết:** Mỗi lần nhập có mã giao dịch hoặc mã lịch sử duy nhất.

---

## 8. MOD06 – Dự đoán nguy cơ bằng AI

### 8.1. Mô tả
Module tích hợp mô hình AI Python hiện có để ước lượng nguy cơ sinh viên không đạt từng học phần. Module tiếp nhận dữ liệu đã kiểm tra, áp dụng đúng quy trình tiền xử lý và trả về xác suất hoặc mức nguy cơ theo cách mô hình đã được xây dựng.

### 8.2. Chức năng
- **MOD06-F01 – Kiểm tra đầu vào:** Xác nhận các đặc trưng bắt buộc, kiểu dữ liệu và miền giá trị trước khi dự đoán.
- **MOD06-F02 – Chuẩn hóa đầu vào:** Áp dụng đúng pipeline tiền xử lý đã dùng khi huấn luyện, gồm mã hóa, chuẩn hóa và xử lý thiếu nếu có.
- **MOD06-F03 – Chạy dự đoán:** Gửi dữ liệu đến mô hình và nhận kết quả dự đoán.
- **MOD06-F04 – Xác định mức nguy cơ:** Ánh xạ kết quả mô hình sang mức nguy cơ theo ngưỡng đã được cấu hình và đánh giá.
- **MOD06-F05 – Lưu kết quả:** Lưu sinh viên, học phần, thời điểm dự đoán, phiên bản mô hình, xác suất (nếu có) và mức nguy cơ.
- **MOD06-F06 – Dự đoán lại:** Cho phép chạy dự đoán mới khi có dữ liệu học tập cập nhật hoặc theo lịch được cấu hình.
- **MOD06-F07 – Xử lý lỗi mô hình:** Ghi nhận lỗi, thông báo trạng thái phù hợp và không tạo kết quả giả khi mô hình không hoạt động.
- **MOD06-F08 – Gắn phiên bản mô hình:** Mỗi kết quả phải truy xuất được mô hình đã tạo ra nó.
- **MOD06-F09 – Cung cấp trạng thái dịch vụ:** Nếu mô hình là dịch vụ riêng, cung cấp kiểm tra sức khỏe và trạng thái sẵn sàng.

### 8.3. Yêu cầu phi chức năng
- **MOD06-NFR01 – Tính nhất quán:** Tiền xử lý lúc suy luận phải tương thích với tiền xử lý lúc huấn luyện.
- **MOD06-NFR02 – Độ trễ:** Thời gian dự đoán phải đáp ứng mục tiêu hiệu năng được xác định qua kiểm thử.
- **MOD06-NFR03 – Khả năng phục hồi:** Lỗi kết nối dịch vụ AI cần được xử lý có kiểm soát, có thể thử lại theo chính sách.
- **MOD06-NFR04 – Khả năng tái lập:** Lưu phiên bản mô hình và thông tin cần thiết để giải thích kết quả đã tạo.
- **MOD06-NFR05 – Đánh giá khoa học:** Theo dõi các chỉ số phù hợp như precision, recall, F1-score, ROC-AUC và ma trận nhầm lẫn; chú trọng recall với nhóm sinh viên nguy cơ cao.
- **MOD06-NFR06 – Không gây hiểu nhầm:** Xác suất dự đoán không được trình bày như độ chính xác của mô hình.
- **MOD06-NFR07 – Dự đoán sớm:** Không sử dụng dữ liệu tương lai hoặc kết quả cuối kỳ chưa có tại thời điểm dự đoán.

---

## 9. MOD07 – Quản lý cảnh báo và giải thích nguy cơ

### 9.1. Mô tả
Module hiển thị kết quả dự đoán theo cách dễ hiểu, tạo cảnh báo khi sinh viên có nguy cơ và cung cấp các yếu tố liên quan đến kết quả. Nội dung giải thích phải dựa trên thông tin mà mô hình hoặc phương pháp giải thích thực sự hỗ trợ.

### 9.2. Chức năng
- **MOD07-F01 – Hiển thị mức nguy cơ:** Hiển thị mức nguy cơ cho từng học phần cùng thời điểm đánh giá.
- **MOD07-F02 – Hiển thị xác suất:** Nếu mô hình cung cấp xác suất đã được hiệu chỉnh phù hợp, hiển thị kèm chú thích đây là ước lượng của mô hình.
- **MOD07-F03 – Tạo cảnh báo:** Tạo cảnh báo khi kết quả vượt ngưỡng hoặc thỏa quy tắc cảnh báo đã cấu hình.
- **MOD07-F04 – Hiển thị yếu tố liên quan:** Hiển thị các yếu tố có đóng góp/ liên hệ với dự đoán theo phương pháp được hỗ trợ.
- **MOD07-F05 – Đưa ra khuyến nghị:** Liên kết yếu tố cần cải thiện với hành động học tập cụ thể, tránh khẳng định quan hệ nhân quả nếu chưa có bằng chứng.
- **MOD07-F06 – Xem lịch sử cảnh báo:** Sinh viên xem lịch sử cảnh báo của mình; giảng viên xem lịch sử trong phạm vi lớp được phân công.
- **MOD07-F07 – Cập nhật trạng thái cảnh báo:** Ghi nhận cảnh báo đã xem/đã xử lý nếu nghiệp vụ yêu cầu.
- **MOD07-F08 – Cập nhật theo dự đoán mới:** Hiển thị kết quả mới nhất nhưng vẫn giữ lịch sử để so sánh.

### 9.3. Yêu cầu phi chức năng
- **MOD07-NFR01 – Dễ hiểu:** Dùng ngôn ngữ rõ ràng, giải thích mức nguy cơ và hành động nên làm.
- **MOD07-NFR02 – Tránh kỳ thị:** Cảnh báo mang tính hỗ trợ, không gắn nhãn tiêu cực cho sinh viên.
- **MOD07-NFR03 – Chính xác về nguồn:** Phân biệt kết quả dự đoán, dữ liệu thực tế và khuyến nghị.
- **MOD07-NFR04 – Quyền riêng tư:** Sinh viên không được xem kết quả riêng tư của người khác.
- **MOD07-NFR05 – Tính cập nhật:** Cần hiển thị thời điểm dự đoán để người dùng biết kết quả mới hay cũ.

---

## 10. MOD08 – Quản lý lộ trình học tập

### 10.1. Mô tả
Module cung cấp kế hoạch học tập khả thi cho sinh viên đang có nguy cơ. Kế hoạch có thể gồm mục tiêu, nhiệm vụ, tài liệu, thời hạn và thứ tự ưu tiên. Kế hoạch nên được xây dựng dựa trên học phần, yếu tố cần cải thiện và nguồn lực hiện có.

### 10.2. Chức năng
- **MOD08-F01 – Tạo lộ trình:** Tạo kế hoạch học tập mẫu hoặc cá nhân hóa theo học phần và yếu tố cần cải thiện.
- **MOD08-F02 – Chia nhỏ nhiệm vụ:** Mỗi kế hoạch gồm các nhiệm vụ cụ thể, có mô tả và thứ tự ưu tiên.
- **MOD08-F03 – Gán thời hạn:** Cho phép xác định ngày bắt đầu, hạn hoàn thành và khối lượng học tập dự kiến.
- **MOD08-F04 – Gắn tài liệu học tập:** Liên kết tài liệu, bài tập hoặc nội dung ôn tập phù hợp.
- **MOD08-F05 – Xem lộ trình:** Sinh viên xem kế hoạch của mình theo dạng danh sách hoặc tiến độ.
- **MOD08-F06 – Điều chỉnh kế hoạch:** Cho phép cập nhật nhiệm vụ/thời hạn theo quyền và quy trình đã quy định.
- **MOD08-F07 – Theo dõi trạng thái:** Mỗi nhiệm vụ có trạng thái như chưa bắt đầu, đang thực hiện, hoàn thành hoặc cần hỗ trợ.
- **MOD08-F08 – Liên kết với cảnh báo:** Kế hoạch hiển thị lý do đề xuất và học phần mà kế hoạch hướng đến.

### 10.3. Yêu cầu phi chức năng
- **MOD08-NFR01 – Tính khả thi:** Nhiệm vụ cần cụ thể, có thể thực hiện và phù hợp thời gian còn lại.
- **MOD08-NFR02 – Khả năng cá nhân hóa:** Kế hoạch có thể thay đổi theo dữ liệu và tiến độ thực tế.
- **MOD08-NFR03 – Dễ sử dụng:** Sinh viên có thể hiểu nhiệm vụ và cách hoàn thành mà không cần hướng dẫn phức tạp.
- **MOD08-NFR04 – Tính minh bạch:** Nêu rõ đây là kế hoạch hỗ trợ, không cam kết chắc chắn sinh viên sẽ đậu môn.

---

## 11. MOD09 – Theo dõi tiến độ học tập

### 11.1. Mô tả
Module ghi nhận việc sinh viên thực hiện các nhiệm vụ trong lộ trình và hiển thị tiến độ. Tiến độ kế hoạch là một chỉ số hỗ trợ theo dõi, không tự động đồng nghĩa với việc nguy cơ học vụ đã giảm.

### 11.2. Chức năng
- **MOD09-F01 – Cập nhật tiến độ:** Sinh viên đánh dấu nhiệm vụ đã bắt đầu, đang làm hoặc hoàn thành.
- **MOD09-F02 – Ghi chú kết quả:** Cho phép sinh viên ghi chú khó khăn hoặc kết quả thực hiện nếu phù hợp.
- **MOD09-F03 – Tính tiến độ:** Tính tỷ lệ nhiệm vụ hoàn thành dựa trên trạng thái được lưu.
- **MOD09-F04 – Xem lịch sử tiến độ:** Sinh viên và giảng viên có quyền xem lịch sử phù hợp với vai trò.
- **MOD09-F05 – Nhắc nhiệm vụ quá hạn:** Hiển thị nhiệm vụ quá hạn hoặc sắp đến hạn.
- **MOD09-F06 – Yêu cầu hỗ trợ:** Cho phép sinh viên báo khó khăn hoặc đề nghị giảng viên hỗ trợ.
- **MOD09-F07 – Đánh giá lại nguy cơ:** Chỉ cập nhật nguy cơ khi có dữ liệu học tập mới và chạy lại mô hình/quy trình đánh giá; không tự động giảm nguy cơ chỉ vì sinh viên đánh dấu hoàn thành nhiệm vụ.

### 11.3. Yêu cầu phi chức năng
- **MOD09-NFR01 – Toàn vẹn lịch sử:** Lưu thời điểm cập nhật trạng thái để có thể theo dõi tiến độ theo thời gian.
- **MOD09-NFR02 – Tính nhất quán:** Tỷ lệ tiến độ phải được tính từ dữ liệu nhiệm vụ, không nhập tùy ý.
- **MOD09-NFR03 – Khả năng sử dụng:** Cập nhật trạng thái cần ít thao tác và có phản hồi rõ ràng.
- **MOD09-NFR04 – Phân quyền:** Người dùng chỉ được cập nhật hoặc xem tiến độ theo quyền được cấp.

---

## 12. MOD10 – Quản lý thông báo

### 12.1. Mô tả
Module tạo và hiển thị thông báo nội bộ trên hệ thống, chẳng hạn có cảnh báo nguy cơ mới, lộ trình học tập được cập nhật hoặc nhiệm vụ sắp đến hạn. Nếu tương lai tích hợp email/SMS hoặc nhà cung cấp thông báo ngoài, phần đó mới được xem là dịch vụ bên ngoài.

### 12.2. Chức năng
- **MOD10-F01 – Tạo thông báo nội bộ:** Tạo thông báo từ các sự kiện nghiệp vụ được quy định.
- **MOD10-F02 – Hiển thị danh sách:** Người dùng xem danh sách thông báo theo quyền.
- **MOD10-F03 – Đánh dấu đã đọc:** Cho phép cập nhật trạng thái đã đọc/chưa đọc.
- **MOD10-F04 – Lọc thông báo:** Lọc theo loại, thời gian hoặc trạng thái.
- **MOD10-F05 – Điều hướng từ thông báo:** Liên kết đến trang cảnh báo, lộ trình hoặc nhiệm vụ liên quan.
- **MOD10-F06 – Tránh thông báo trùng:** Áp dụng quy tắc hạn chế tạo nhiều thông báo giống nhau cho cùng một sự kiện.
- **MOD10-F07 – Quản lý trạng thái gửi:** Nếu có kênh gửi bên ngoài trong tương lai, lưu trạng thái gửi/thất bại và xử lý lỗi phù hợp.

### 12.3. Yêu cầu phi chức năng
- **MOD10-NFR01 – Tin cậy:** Không mất thông báo quan trọng trong các tình huống lỗi thông thường.
- **MOD10-NFR02 – Riêng tư:** Nội dung thông báo không làm lộ dữ liệu học tập cho người không có quyền.
- **MOD10-NFR03 – Hiệu năng:** Danh sách thông báo cần tải nhanh với phân trang khi dữ liệu lớn.
- **MOD10-NFR04 – Khả năng mở rộng:** Có thể bổ sung email hoặc kênh ngoài mà không làm thay đổi logic cốt lõi.

---

## 13. MOD11 – Quản lý hoạt động hỗ trợ sinh viên

### 13.1. Mô tả
Module giúp giảng viên ghi nhận các hoạt động hỗ trợ sinh viên có nguy cơ, ví dụ trao đổi, tư vấn học tập, hướng dẫn bổ sung hoặc hẹn gặp. Thông tin này phục vụ theo dõi quá trình hỗ trợ và phối hợp giữa các bên có thẩm quyền.

### 13.2. Chức năng
- **MOD11-F01 – Tạo ghi nhận hỗ trợ:** Giảng viên ghi lại nội dung hỗ trợ, ngày thực hiện và hình thức hỗ trợ.
- **MOD11-F02 – Liên kết với sinh viên/học phần:** Mỗi ghi nhận gắn với sinh viên và học phần phù hợp.
- **MOD11-F03 – Cập nhật kết quả:** Ghi nhận kết quả, hướng xử lý tiếp theo hoặc tình trạng cần theo dõi.
- **MOD11-F04 – Xem lịch sử hỗ trợ:** Giảng viên xem lịch sử hỗ trợ trong phạm vi được phân công; Admin chỉ xem theo quyền quản trị.
- **MOD11-F05 – Tạo lịch theo dõi tiếp:** Ghi nhận ngày dự kiến trao đổi hoặc kiểm tra lại nếu cần.
- **MOD11-F06 – Bảo vệ ghi chú:** Giới hạn nội dung và người được xem; tránh lưu thông tin cá nhân không cần thiết.

### 13.3. Yêu cầu phi chức năng
- **MOD11-NFR01 – Bảo mật:** Ghi chú hỗ trợ chỉ hiển thị cho vai trò có thẩm quyền.
- **MOD11-NFR02 – Truy vết:** Lưu người tạo, người sửa và thời điểm thay đổi.
- **MOD11-NFR03 – Tối thiểu hóa dữ liệu:** Chỉ lưu thông tin cần thiết cho hoạt động hỗ trợ học tập.
- **MOD11-NFR04 – Dễ tra cứu:** Có thể lọc theo sinh viên, học phần, thời gian và trạng thái theo dõi.

---

## 14. MOD12 – Thống kê và báo cáo học vụ

### 14.1. Mô tả
Module tổng hợp tình hình học tập và nguy cơ ở cấp sinh viên, lớp, học phần hoặc học kỳ. Báo cáo phục vụ giảng viên và Admin nhận diện nhóm cần hỗ trợ, không thay thế quyết định chuyên môn của con người.

### 14.2. Chức năng
- **MOD12-F01 – Thống kê nguy cơ:** Thống kê số lượng/tỷ lệ sinh viên theo từng mức nguy cơ.
- **MOD12-F02 – Lọc báo cáo:** Lọc theo học kỳ, lớp, học phần và khoảng thời gian.
- **MOD12-F03 – Xem danh sách cần hỗ trợ:** Hiển thị sinh viên có nguy cơ cao theo phạm vi người dùng được phép xem.
- **MOD12-F04 – Theo dõi thay đổi theo thời gian:** So sánh số lượng hoặc tỷ lệ nguy cơ giữa các lần đánh giá.
- **MOD12-F05 – Báo cáo tiến độ lộ trình:** Tổng hợp tỷ lệ nhiệm vụ hoàn thành và nhiệm vụ quá hạn.
- **MOD12-F06 – Xuất báo cáo:** Cho phép xuất dữ liệu tổng hợp ra CSV/Excel nếu được phân quyền.
- **MOD12-F07 – Hiển thị thông tin nguồn:** Báo cáo cần có thời điểm cập nhật, phạm vi dữ liệu và phiên bản mô hình nếu liên quan.

### 14.3. Yêu cầu phi chức năng
- **MOD12-NFR01 – Chính xác:** Số liệu tổng hợp phải khớp với dữ liệu đã lưu và bộ lọc đang chọn.
- **MOD12-NFR02 – Phân quyền:** Không cho phép giảng viên xem dữ liệu ngoài lớp/học phần được phân công.
- **MOD12-NFR03 – Hiệu năng:** Dùng phân trang, truy vấn tổng hợp hoặc bộ lọc để xử lý dữ liệu lớn.
- **MOD12-NFR04 – Minh bạch:** Không trình bày kết quả dự đoán như kết quả học tập chính thức.
- **MOD12-NFR05 – An toàn xuất dữ liệu:** Tệp xuất chỉ chứa các trường cần thiết và được kiểm soát quyền truy cập.

---

## 15. MOD13 – Giám sát hệ thống, mô hình AI và nhật ký

### 15.1. Mô tả
Module hỗ trợ Admin kiểm tra trạng thái hoạt động của backend, cơ sở dữ liệu và dịch vụ AI; theo dõi phiên bản mô hình, lỗi xử lý và lịch sử thao tác quan trọng. Module giúp phát hiện lỗi và hỗ trợ bảo trì.

### 15.2. Chức năng
- **MOD13-F01 – Kiểm tra sức khỏe hệ thống:** Hiển thị trạng thái các thành phần được giám sát.
- **MOD13-F02 – Kiểm tra dịch vụ AI:** Nếu AI là dịch vụ riêng, kiểm tra endpoint sức khỏe, trạng thái sẵn sàng và thông tin phiên bản.
- **MOD13-F03 – Quản lý thông tin phiên bản mô hình:** Lưu tên/phiên bản, ngày triển khai, mô tả và trạng thái sử dụng.
- **MOD13-F04 – Theo dõi lỗi:** Ghi nhận lỗi nhập dữ liệu, lỗi dự đoán và lỗi API theo mức độ phù hợp.
- **MOD13-F05 – Nhật ký quản trị:** Lưu các hành động quan trọng như thay đổi phân quyền, nhập dữ liệu và cập nhật cấu hình.
- **MOD13-F06 – Tra cứu nhật ký:** Admin lọc nhật ký theo thời gian, loại sự kiện hoặc người thực hiện.
- **MOD13-F07 – Theo dõi chất lượng mô hình:** Lưu các chỉ số đánh giá mô hình trên tập kiểm thử/đánh giá và theo dõi thay đổi giữa các phiên bản.
- **MOD13-F08 – Cảnh báo lỗi vận hành:** Hiển thị hoặc tạo thông báo khi dịch vụ quan trọng không sẵn sàng.

### 15.3. Yêu cầu phi chức năng
- **MOD13-NFR01 – An toàn nhật ký:** Không ghi mật khẩu, token hoặc dữ liệu nhạy cảm không cần thiết vào log.
- **MOD13-NFR02 – Khả năng truy vết:** Sự kiện quan trọng cần có thời gian, loại sự kiện và chủ thể thực hiện.
- **MOD13-NFR03 – Khả năng bảo trì:** Log cần có cấu trúc và mức độ để thuận tiện tìm lỗi.
- **MOD13-NFR04 – Tách biệt môi trường:** Không hiển thị thông tin kỹ thuật nhạy cảm cho người dùng cuối.
- **MOD13-NFR05 – Độ tin cậy:** Tình trạng lỗi dịch vụ AI phải được thể hiện rõ; không hiển thị dự đoán mới nếu yêu cầu dự đoán thất bại.

---

## 16. Yêu cầu phi chức năng chung của toàn hệ thống

- **NFR-G01 – Bảo mật và phân quyền:** Xác thực người dùng, kiểm tra quyền tại backend và giới hạn dữ liệu theo vai trò.
- **NFR-G02 – Quyền riêng tư:** Chỉ thu thập, lưu trữ và hiển thị dữ liệu học tập cần thiết cho mục tiêu cảnh báo và hỗ trợ.
- **NFR-G03 – Hiệu năng:** Các thao tác thường dùng cần phản hồi trong thời gian chấp nhận được; kiểm thử tải để xác định ngưỡng thực tế.
- **NFR-G04 – Độ tin cậy:** Có xử lý lỗi, ghi log và cơ chế tránh ghi dữ liệu không nhất quán.
- **NFR-G05 – Khả năng bảo trì:** Phân tách giao diện, API, nghiệp vụ, dữ liệu và dịch vụ AI để dễ kiểm thử, sửa đổi.
- **NFR-G06 – Khả năng tương thích:** Hỗ trợ trình duyệt phổ biến và định dạng dữ liệu nhập được công bố.
- **NFR-G07 – Khả năng sử dụng:** Giao diện rõ ràng, thông báo lỗi dễ hiểu, phù hợp người dùng không chuyên kỹ thuật.
- **NFR-G08 – Toàn vẹn dữ liệu:** Dùng khóa, ràng buộc và kiểm tra nghiệp vụ để hạn chế dữ liệu trùng hoặc sai.
- **NFR-G09 – Truy vết:** Có thể truy xuất nguồn dữ liệu, thời điểm dự đoán và phiên bản mô hình đã sử dụng.
- **NFR-G10 – Tính hợp lệ khoa học:** Đánh giá mô hình trên dữ liệu phù hợp, tách tập huấn luyện/kiểm thử đúng cách và tránh rò rỉ dữ liệu.
- **NFR-G11 – Minh bạch:** Phân biệt rõ dữ liệu thực tế, dữ liệu mô phỏng, dự đoán AI và khuyến nghị.
- **NFR-G12 – Khả năng mở rộng:** Cho phép bổ sung học phần, loại đặc trưng, báo cáo và tích hợp dữ liệu trong tương lai.

---

## 17. Mối quan hệ giữa các module

1. **MOD01 – Xác thực** xác định người dùng và kết hợp với **MOD02 – Phân quyền** để kiểm soát truy cập.
2. **MOD03 – Cấu trúc học vụ** cung cấp thông tin học phần, lớp, sinh viên và phân công.
3. **MOD05 – Nhập dữ liệu** kiểm tra dữ liệu đầu vào trước khi lưu vào **MOD04 – Dữ liệu học tập**.
4. **MOD06 – AI** lấy dữ liệu đã được xác thực/chuẩn hóa để tạo kết quả dự đoán.
5. **MOD07 – Cảnh báo** trình bày mức nguy cơ và yếu tố liên quan dựa trên kết quả dự đoán.
6. **MOD08 – Lộ trình** cung cấp nhiệm vụ học tập phù hợp với nhu cầu cải thiện.
7. **MOD09 – Theo dõi tiến độ** ghi nhận quá trình thực hiện lộ trình.
8. **MOD10 – Thông báo** gửi thông báo nội bộ về cảnh báo, kế hoạch hoặc nhiệm vụ.
9. **MOD11 – Hỗ trợ sinh viên** lưu hoạt động hỗ trợ của giảng viên.
10. **MOD12 – Báo cáo** tổng hợp dữ liệu, nguy cơ và tiến độ theo quyền.
11. **MOD13 – Giám sát** theo dõi lỗi, trạng thái hệ thống, nhật ký và thông tin mô hình.

### Luồng xử lý tổng quát

```text
Đăng nhập và phân quyền
        ↓
Quản lý học phần, lớp và danh sách sinh viên
        ↓
Nhập dữ liệu học tập (CSV/Excel hoặc thủ công)
        ↓
Kiểm tra chất lượng và lưu dữ liệu
        ↓
Chuẩn hóa dữ liệu theo mô hình Python
        ↓
Dự đoán nguy cơ học vụ
        ↓
Lưu kết quả, hiển thị mức nguy cơ và yếu tố liên quan
        ↓
Tạo cảnh báo và lộ trình học tập
        ↓
Sinh viên cập nhật tiến độ ──→ Giảng viên theo dõi/hỗ trợ
        ↓
Đánh giá lại khi có dữ liệu học tập mới
        ↓
Báo cáo, giám sát và lưu nhật ký
```

---

## 18. Thứ tự triển khai đề xuất

Thứ tự dưới đây ưu tiên tạo được luồng demo hoạt động đầu-cuối, đồng thời có thể điều chỉnh theo trạng thái mã nguồn hiện tại.

1. **MOD04 – Quản lý dữ liệu học tập:** xác định các trường dữ liệu đầu vào thật sự được mô hình sử dụng.
2. **MOD05 – Nhập và kiểm tra dữ liệu:** tạo dữ liệu mô phỏng hoặc nhập CSV/Excel, kiểm tra lỗi và lưu dữ liệu.
3. **MOD06 – Dự đoán AI:** tích hợp mô hình Python và lưu kết quả có phiên bản mô hình.
4. **MOD01 – Xác thực** và **MOD02 – Phân quyền:** tạo đăng nhập và bảo vệ API.
5. **MOD03 – Quản lý học phần/lớp:** liên kết sinh viên với học phần và giảng viên.
6. **MOD07 – Cảnh báo:** hiển thị mức nguy cơ, thời điểm dự đoán và yếu tố liên quan.
7. **MOD08 – Lộ trình** và **MOD09 – Tiến độ:** tạo kế hoạch và theo dõi việc thực hiện.
8. **MOD10 – Thông báo** và **MOD11 – Hỗ trợ:** bổ sung thông báo nội bộ và ghi nhận hỗ trợ.
9. **MOD12 – Báo cáo:** tổng hợp nguy cơ, tiến độ và dữ liệu theo phạm vi quyền.
10. **MOD13 – Giám sát:** hoàn thiện log, trạng thái dịch vụ và thông tin phiên bản mô hình.

### Tiêu chí tối thiểu để demo
- Có thể nhập một bộ dữ liệu mô phỏng hợp lệ.
- Hệ thống kiểm tra dữ liệu và báo lỗi với dữ liệu không hợp lệ.
- Mô hình Python nhận đúng đặc trưng và trả về kết quả.
- Kết quả được lưu và hiển thị theo sinh viên/học phần.
- Có ít nhất một màn hình cảnh báo và một lộ trình học tập mẫu.
- Vai trò Sinh viên, Giảng viên và Admin có phạm vi xem dữ liệu khác nhau.
- Có thể giải thích rõ dữ liệu mô phỏng và giới hạn của mô hình trong báo cáo.

---

## 19. Lưu ý quan trọng khi triển khai

- **Không giả định đã có tích hợp LMS.** Ở giai đoạn hiện tại, mô tả dữ liệu là dữ liệu mô phỏng, nhập thủ công hoặc nhập từ CSV/Excel.
- **Đối chiếu đặc trưng mô hình:** tên trường, thứ tự cột, kiểu dữ liệu, đơn vị, cách mã hóa, cách chuẩn hóa và xử lý giá trị thiếu phải khớp với mô hình Python.
- **Tránh rò rỉ dữ liệu:** nếu mục tiêu là cảnh báo sớm, không sử dụng kết quả cuối kỳ hoặc dữ liệu chỉ xuất hiện sau thời điểm cần cảnh báo.
- **Không nhầm xác suất với độ chính xác:** xác suất dự đoán là ước lượng cho một trường hợp; độ chính xác là chỉ số đánh giá mô hình trên một tập dữ liệu.
- **Không tự động hạ mức nguy cơ chỉ vì hoàn thành kế hoạch:** cần có dữ liệu học tập cập nhật và đánh giá lại.
- **Giải thích AI có giới hạn:** chỉ trình bày các yếu tố có căn cứ từ phương pháp giải thích hoặc phân tích mô hình đang sử dụng.
- **Quyết định hỗ trợ cuối cùng cần có con người tham gia:** kết quả AI là công cụ hỗ trợ, không nên dùng một mình để đưa ra quyết định kỷ luật hoặc kết luận chính thức về sinh viên.

---

## 20. Tài liệu liên quan nên xây dựng tiếp theo

Để chuyển yêu cầu thành công việc phát triển và kiểm thử, nên lập **ma trận truy vết** theo cấu trúc:

`User Story → Module → Function ID → API endpoint → Bảng dữ liệu → Test Case → Trạng thái triển khai`

Ma trận này giúp kiểm tra mỗi User Story có chức năng tương ứng, API, dữ liệu và ca kiểm thử hay chưa.
