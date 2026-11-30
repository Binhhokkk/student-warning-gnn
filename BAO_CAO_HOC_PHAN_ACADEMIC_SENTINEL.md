# TRƯỜNG ĐẠI HỌC LẠC HỒNG - KHOA CÔNG NGHỆ THÔNG TIN

## BÁO CÁO PHÁT TRIỂN ỨNG DỤNG

**ĐỀ TÀI: XÂY DỰNG HỆ THỐNG CẢNH BÁO SỚM HỌC VỤ VÀ ĐỀ XUẤT LỘ TRÌNH HỌC TẬP THÍCH ỨNG DỰA TRÊN HỌC MÁY (XGBOOST & RANDOM FOREST)**

- **GVHD:** ThS. Nguyễn Minh Phúc
- **SVTH:** Hồ Bảo Ngự Bình
- **Lớp:** 21CT111
- **Thời gian:** Tháng 11/2026

---


# LỜI NÓI ĐẦU

Trong bối cảnh chuyển đổi số giáo dục đại học diễn ra mạnh mẽ, việc ứng dụng Trí tuệ nhân tạo (AI) và Phân tích học tập (Learning Analytics) để nâng cao chất lượng đào tạo và hạn chế tỷ lệ sinh viên trượt môn, thôi học đang là bài toán cấp thiết hàng đầu của các trường đại học tại Việt Nam nói chung và Trường Đại học Lạc Hồng nói riêng.

Trong quá trình học tập tại Khoa Công nghệ Thông tin - Trường Đại học Lạc Hồng, em đã tích lũy các kiến thức nền tảng về công nghệ phần mềm, kiến trúc vi dịch vụ (Microservices), hệ thống cơ sở dữ liệu và trí tuệ nhân tạo. Bằng niềm đam mê nghiên cứu ứng dụng công nghệ vào thực tiễn giáo dục, em đã lựa chọn và thực hiện đề tài: 'Xây dựng hệ thống cảnh báo sớm học vụ và đề xuất lộ trình học tập thích ứng dựa trên Học máy (XGBoost & Random Forest)'.

Hệ thống Academic Sentinel giải quyết trọn vẹn chu trình cảnh báo và can thiệp học vụ khép kín: từ việc thu thập log tương tác học tập LMS và điểm số định kỳ, ứng dụng mô hình học máy kết hợp (XGBoost và Random Forest) để phát hiện sớm rủi ro, minh bạch hóa nguyên nhân bằng XAI (SHAP Values), cung cấp công cụ mô phỏng can thiệp hai chiều (What-If Simulator), cho đến việc tự động đề xuất lộ trình học tập cá nhân hóa 4 tuần và giám sát tiến độ phục hồi theo thời gian thực.

Em xin bày tỏ lòng biết ơn sâu sắc nhất tới Thầy Nguyễn Minh Phúc cùng toàn thể quý Thầy/Cô trong Khoa Công nghệ Thông tin đã luôn tận tình hướng dẫn, truyền đạt kiến thức và tạo mọi điều kiện thuận lợi nhất để em hoàn thành đề tài này. Mặc dù đã nỗ lực hết mình nhưng báo cáo không tránh khỏi những thiếu sót nhất định, em rất mong nhận được những lời đóng góp quý báu từ quý Thầy/Cô để hệ thống ngày càng hoàn thiện hơn.

*Em xin chân thành cảm ơn!*


# MỤC LỤC

Chương 1. TỔNG QUAN VỀ ĐỀ TÀI .............................................................................................. 1

  1.1. Tổng quan .............................................................................................. 1

    1.1.1. Lý do chọn đề tài .............................................................................................. 1

    1.1.2. Mục tiêu của đề tài .............................................................................................. 2

    1.1.3. So sánh với hệ thống tương tự .............................................................................................. 3

Chương 2. CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ .............................................................................................. 5

  2.1. Kiến trúc Backend ASP.NET Core (.NET 10 Web API) .............................................................................................. 5

  2.2. Dịch vụ AI Service (Python FastAPI & Machine Learning) .............................................................................................. 7

  2.3. Mô hình Gradient Boosting (XGBoost Classifier) .............................................................................................. 8

  2.4. Mô hình Bagging Ensemble (Random Forest Classifier) .............................................................................................. 10

  2.5. Giải thích quyết định AI bằng SHAP (Explainable AI - TreeSHAP) .............................................................................................. 12

  2.6. Frontend hiện đại Single Page App (React 18 & Vite) .............................................................................................. 14

  2.7. Hệ quản trị cơ sở dữ liệu Microsoft SQL Server .............................................................................................. 16

Chương 3. NỘI DUNG THỰC HIỆN VÀ THIẾT KẾ HỆ THỐNG .............................................................................................. 18

  3.1. Đối tượng sử dụng và phân quyền hệ thống .............................................................................................. 18

  3.2. Mô tả các chức năng chính của hệ thống .............................................................................................. 19

  3.3. Sơ đồ Use Case và Bảng đặc tả Use Case chi tiết .............................................................................................. 22

  3.4. Sơ đồ hoạt động hệ thống (Activity Diagram) .............................................................................................. 34

  3.5. Mô hình toán học dự báo và Công thức can thiệp What-If .............................................................................................. 37

  3.6. Thiết kế Cơ sở dữ liệu quan hệ (Database Schema) .............................................................................................. 40

Chương 4. KẾT QUẢ ĐẠT ĐƯỢC VÀ HƯỚNG PHÁT TRIỂN .............................................................................................. 45

  4.1. Đánh giá thực nghiệm hiệu năng mô hình AI (Benchmark) .............................................................................................. 45

  4.2. Giao diện thực tế của hệ thống Academic Sentinel .............................................................................................. 47

  4.3. Đánh giá tính năng và kiểm thử triển khai Web/Cloud .............................................................................................. 49

  4.4. Hướng phát triển trong tương lai .............................................................................................. 51

KẾT LUẬN .............................................................................................. 53

TÀI LIỆU THAM KHẢO .............................................................................................. 54


## DANH MỤC BẢNG BIỂU

Bảng 1.1: So sánh hệ thống Academic Sentinel với các hệ thống quản lý học tập hiện nay

Bảng 2.1: Thông số so sánh các thuật toán phân loại học vụ chính

Bảng 3.1: Đặc tả Use Case: Đăng nhập hệ thống đa vai trò

Bảng 3.2: Đặc tả Use Case: Xem Dashboard giám sát học phần thời gian thực

Bảng 3.3: Đặc tả Use Case: Lọc & sắp xếp danh sách sinh viên theo mức nguy cơ

Bảng 3.4: Đặc tả Use Case: Mô phỏng can thiệp What-If (Realtime AI Simulator)

Bảng 3.5: Đặc tả Use Case: Ghi sổ tay Cố vấn học vụ & lưu lịch sử can thiệp

Bảng 3.6: Đặc tả Use Case: Xem lộ trình phục hồi & tích hoàn thành nhiệm vụ

Bảng 3.7: Đặc tả Use Case: Quản lý tài khoản người dùng & phân quyền vai trò

Bảng 3.8: Đặc tả Use Case: Quản lý học phần & phân công giảng viên

Bảng 3.9: Đặc tả Use Case: Nhập dữ liệu học tập LMS CSV/Excel & kiểm định tự động

Bảng 3.10: Đặc tả Use Case: Xuất báo cáo danh sách sinh viên nguy cơ cao ra Excel

Bảng 3.11: Đặc tả Use Case: Giám sát độ chính xác Benchmark mô hình AI

Bảng 3.12: Cấu trúc bảng Cơ sở dữ liệu: Users và UserRoles

Bảng 3.13: Cấu trúc bảng Cơ sở dữ liệu: Students, Teachers, Courses, CourseOfferings

Bảng 3.14: Cấu trúc bảng Cơ sở dữ liệu: Enrollments, LearningRecords, RiskAssessments

Bảng 3.15: Cấu trúc bảng Cơ sở dữ liệu: LearningPlans, AdvisingNotes, DataImportLogs

Bảng 4.1: Bảng Benchmark hiệu năng so sánh các mô hình trên 6,519 sinh viên kiểm thử


# CHƯƠNG 1. TỔNG QUAN VỀ ĐỀ TÀI


## 1.1. Tổng quan

Trong môi trường giáo dục đại học theo hệ thống tín chỉ, tỷ lệ sinh viên bị cảnh báo học vụ, nợ môn hoặc buộc thôi học đang là vấn đề nhức nhối đối với ban giám hiệu, khoa đào tạo và cố vấn học tập. Thực tế cho thấy, phần lớn các trường đại học hiện nay chỉ phát hiện ra sinh viên có nguy cơ khi kỳ thi kết thúc hoặc khi điểm thi chính thức đã được công bố trên hệ thống Quản lý Đào tạo. Lúc này, mọi can thiệp đều đã quá muộn màng, sinh viên phải gánh chịu điểm F, mất học phí học lại và đối mặt với nguy cơ trễ hạn tốt nghiệp.

Mặt khác, với sự phổ biến của các hệ thống quản lý học tập trực tuyến (LMS) như Moodle, Canvas, BlackBoard, khối lượng dữ liệu hành vi của người học (nhật ký đăng nhập, số lần click bài giảng, số ngày truy cập, thời hạn nộp bài tập, điểm trắc nghiệm định kỳ) được sinh ra liên tục mỗi ngày nhưng chưa được khai thác hiệu quả để dự báo sớm.


### 1.1.1. Lý do chọn đề tài

Nhận thấy lĩnh vực Giáo dục Đại học và Quản trị Đào tạo hiện đang trải qua một giai đoạn chuyển đổi số vô cùng mạnh mẽ, đồng hành chặt chẽ với sự biến đổi đáng kể trong tư duy và phương pháp tiếp cận của các nhà quản lý, giảng viên đối với việc theo dõi và hỗ trợ người học. Sự thay đổi này không chỉ là một đáp ứng ngắn hạn đối với bài toán giảm thiểu tỷ lệ sinh viên lưu ban, nợ môn hay bỏ học, mà còn là một đồng thuận sâu sắc với xu hướng chung của giáo dục thông minh trong thời đại mới. Khác biệt nổi bật nhất là sự chuyển dịch từ phương thức quản lý thụ động truyền thống — vốn chỉ đánh giá và thống kê kết quả học tập khi kỳ thi đã kết thúc, một cách tiếp cận mang tính 'hậu kỳ' và đã quá muộn để cứu vãn — sang một quan điểm chủ động, toàn diện và linh hoạt hơn dựa trên việc phân tích dữ liệu hành vi học tập theo thời gian thực. Ngày nay, việc chỉ ghi nhận điểm số thi cuối kỳ không còn là trọng tâm duy nhất, mà thay vào đó, các cơ sở giáo dục đang đặc biệt chú trọng đến tính kịp thời, khả năng dự báo sớm nguy cơ và cá nhân hóa lộ trình can thiệp học vụ mà các công nghệ phân tích học tập tiên tiến mang lại.

Xây dựng một Hệ thống Cảnh báo sớm học vụ và Đề xuất lộ trình học tập thích ứng dựa trên AI (Academic Sentinel) không chỉ là việc phát triển một ứng dụng phần mềm đơn thuần, mà là một cơ hội mở cửa cho sự đổi mới toàn diện và tối ưu hóa quy trình đồng hành cùng sinh viên trong môi trường giáo dục đại học. Được hỗ trợ bởi sự đột phá của các mô hình học máy kết hợp (XGBoost và Random Forest) cùng Trí tuệ nhân tạo có thể giải thích (Explainable AI - SHAP) và công cụ mô phỏng can thiệp What-If hai chiều, hệ thống này không chỉ đáp ứng nhu cầu cấp thiết về quản trị chất lượng đào tạo mà còn định hình lại cách thức mà nhà trường nhìn nhận về việc chăm sóc và phát triển năng lực của từng cá nhân người học. Qua việc tận dụng tiềm năng to lớn từ nguồn dữ liệu tương tác học tập số (LMS) đang ngày càng mở rộng, chúng ta không chỉ đang xây dựng một hệ thống quản lý học vụ thông minh, mà còn đang kiến tạo một môi trường học tập nhân văn, chủ động và có trách nhiệm cao đối với tương lai của người học.

Cụ thể, đề tài được xây dựng nhằm giải quyết triệt để 4 thách thức trọng yếu trong quản trị học vụ hiện nay:

- Phát hiện nguy cơ trễ (Late Detection): Chuyển đổi từ mô hình 'phát hiện hậu kỳ' (sau khi thi xong) sang mô hình 'cảnh báo sớm thời gian thực' (ngay từ tuần 3 đến tuần 8 của học kỳ) thông qua phân tích hành vi tương tác học tập.
- Hộp đen AI (Black-box AI): Các mô hình dự đoán trước đây thường chỉ đưa ra một con số xác suất vô hồn mà không giải thích được lý do sinh viên đó bị nguy cơ. Đề tài ứng dụng Explainable AI (SHAP Values) để bóc tách chính xác từng yếu tố (thiếu bài tập, điểm quiz thấp hay vắng học).
- Thiếu công cụ dự đoán kịch bản (What-If Simulation): Giảng viên và cố vấn học tập không có công cụ để định lượng: 'Nếu sinh viên nộp bù đủ 3 bài tập và cải thiện chuyên cần lên 85% thì nguy cơ rớt môn giảm đi bao nhiêu %?'. Hệ thống cung cấp bộ giả lập What-If hai chiều độc đáo giải quyết bài toán này.
- Thiếu lộ trình hành động cụ thể (Prescriptive Guidance): Khi sinh viên rơi vào cảnh báo đỏ, hệ thống tự động sinh Lộ trình phục hồi học vụ 4 tuần kèm danh mục nhiệm vụ chi tiết giúp sinh viên tự cứu vãn kết quả học tập.

### 1.1.2. Mục tiêu của đề tài

Mục tiêu của Hệ thống Cảnh báo sớm học vụ và Đề xuất lộ trình học tập thích ứng dựa trên AI (Academic Sentinel) là cung cấp một giải pháp toàn diện và hiệu quả để quản lý, phát hiện sớm nguy cơ và can thiệp kịp thời tình trạng học tập của sinh viên:

Hệ thống sẽ giúp nhà trường và khoa đào tạo rút ngắn và đơn giản hóa quy trình theo dõi, phát hiện và cảnh báo học vụ. Việc phát hiện sinh viên có nguy cơ và kích hoạt quy trình can thiệp sẽ diễn ra tự động, nhanh chóng và thuận tiện hơn ngay từ giữa học kỳ, giảm thiểu các thủ tục giấy tờ hành chính rườm rà và khắc phục hoàn toàn tình trạng chờ đợi đến khi kết thúc học kỳ mới có danh sách cảnh báo.

Hệ thống sẽ cung cấp giao diện trực quan, hiện đại và dễ sử dụng cho người dùng, cho phép sinh viên, giảng viên và cán bộ quản lý dễ dàng tra cứu, giám sát và xử lý các vấn đề học vụ. Sinh viên có thể xem thông tin chi tiết về điểm số, chuyên cần, nhận thông báo cảnh báo kịp thời và theo dõi lộ trình phục hồi học tập 4 tuần với các nhiệm vụ cụ thể để chủ động cải thiện kết quả. Giảng viên và Cố vấn học tập có thể nắm bắt chi tiết phân rã nguyên nhân AI (SHAP Values), thực hiện mô phỏng can thiệp What-If trực quan và ghi sổ tay cố vấn học vụ một cách thuận tiện.

Hệ thống sẽ cung cấp các công cụ mạnh mẽ để quản lý và theo dõi toàn diện việc học tập của sinh viên, bao gồm quản lý danh mục học phần, tự động kiểm định và nạp dữ liệu LMS qua tệp CSV/Excel, theo dõi tiến độ sinh viên hoàn thành các nhiệm vụ phục hồi theo thời gian thực, và thống kê dữ liệu liên quan đến phân bổ rủi ro học vụ. Điều này giúp nhà trường có cái nhìn rõ ràng, sâu sắc về tình hình học tập của sinh viên, từ đó đưa ra các biện pháp can thiệp sớm, giảm thiểu tỷ lệ trượt môn, thôi học và tối ưu hóa chất lượng đào tạo.


### 1.1.3. So sánh với hệ thống tương tự

Dưới đây là bảng phân tích so sánh đối sánh giữa Academic Sentinel với các nền tảng quản lý học tập phổ biến:


| Tiêu chí đánh giá | LMS Moodle / Canvas | Hệ thống QLĐT truyền thống | Academic Sentinel (Đề tài) |
| --- | --- | --- | --- |
| Thời điểm cảnh báo | Cuối kỳ hoặc không hỗ trợ | Sau khi có điểm thi kết thúc | Thời gian thực (Tuần 3 - 8) |
| Cơ chế dự báo | Dựa trên mốc điểm cứng | Điểm trung bình tích lũy GPA | AI Học máy (XGBoost + Random Forest) |
| Giải thích quyết định (XAI) | Không hỗ trợ | Không hỗ trợ | Có (SHAP Values chi tiết từng chỉ số) |
| Mô phỏng What-If Simulator | Không hỗ trợ | Không hỗ trợ | Có (Mô phỏng 2 chiều tăng/giảm nguy cơ) |
| Lộ trình phục hồi học vụ | Giảng viên tự soạn thủ công | Không hỗ trợ | AI tự động sinh lộ trình 4 tuần |
| Theo dõi tiến độ can thiệp | Rời rạc qua email | Ghi sổ giấy | Đồng bộ Real-time từ SV lên Giảng viên |
| Kiểm định dữ liệu nạp LMS | Cần admin can thiệp CSDL | Nhập thủ công | Tự động kiểm định lỗi CSV/Excel MOD05 |


*Bảng 1.1 - So sánh hệ thống Academic Sentinel với các hệ thống hiện nay*


# CHƯƠNG 2. CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ


## 2.1. Kiến trúc Backend ASP.NET Core (.NET 10 Web API)

Hệ thống Backend được phát triển trên nền tảng ASP.NET Core Web API phiên bản mới nhất (.NET 10) của Microsoft. Đây là nền tảng máy chủ đa nền tảng (Cross-platform) với hiệu năng xử lý I/O cao hàng đầu thế giới hiện nay.

- Kiến trúc phân tầng (Clean Tiered Architecture): Phân tách rõ ràng giữa Controller xử lý HTTP Request, Business Logic Layer xử lý quy tắc học vụ, và Data Access Layer thông qua Entity Framework Core 10.
- Bảo mật & Phân quyền RBAC (Role-Based Access Control): Sử dụng JSON Web Token (JWT) mã hóa khóa bí mật HMAC-SHA256, tích hợp phân quyền nghiêm ngặt 3 vai trò: Student, Teacher, Admin.
- Xử lý bất đồng bộ (Async/Await): Toàn bộ các tác vụ truy vấn SQL Server, giao tiếp liên dịch vụ qua HttpClient và sinh file Excel ClosedXML đều được xử lý bất đồng bộ hoàn toàn, giúp máy chủ chịu tải cao mà không bị nghẽn luồng (thread blocking).

## 2.2. Dịch vụ AI Service (Python FastAPI & Machine Learning)

AI Service được tách thành một Microservice độc lập viết bằng Python trên framework FastAPI hiệu năng cao, đóng gói hai mô hình Machine Learning chủ chốt đã được huấn luyện sẵn: XGBoost Classifier và Random Forest Classifier.

- Khung làm việc FastAPI: Cung cấp các endpoint RESTful với chuẩn OpenAPI/Swagger tự động, hỗ trợ xử lý luồng bất đồng bộ (Async ASGI) và xác thực dữ liệu đầu vào nghiêm ngặt thông qua thư viện Pydantic.
- Tối ưu hóa thời gian thực: Dịch vụ tải trước các mô hình đã huấn luyện (pre-loaded models) vào bộ nhớ RAM khi khởi động, giúp các yêu cầu phân tích rủi ro đơn lẻ, dự đoán hàng loạt và giả lập What-If phản hồi cực nhanh với độ trễ siêu thấp (< 25ms/request).

## 2.3. Mô hình Gradient Boosting (XGBoost Classifier)

Thuật toán XGBoost (Extreme Gradient Boosting) là mô hình phân loại chính của hệ thống, dựa trên cấu trúc cây quyết định tăng cường liên tiếp. Mô hình tối ưu hóa hàm mất mát nhị phân (Binary Logistic Loss) kết hợp kỹ thuật co hẹp (shrinkage) và phạt chính quy L1/L2 (Regularization) để chống hiện tượng quá khớp (overfitting) trên dữ liệu mất cân bằng nhãn học vụ.

- Hàm mục tiêu tối ưu: Obj(theta) = sum(l(y_i, y_hat_i)) + sum(Omega(f_k)), trong đó Omega(f_k) = gamma * T + 0.5 * lambda * sum(w_j^2) kiểm soát chặt chẽ độ phức tạp của cây.
- Ưu điểm nổi trội: Xử lý hiệu quả các giá trị dữ liệu phân tán, tự động tìm kiếm ngưỡng phân nhánh tối ưu trên 5 đặc trưng học tập cốt lõi (total_clicks, mean_clicks, active_days, avg_score, assessments_completed).

## 2.4. Mô hình Bagging Ensemble (Random Forest Classifier)

Bên cạnh XGBoost, hệ thống tích hợp mô hình Random Forest Classifier làm mô hình đối chứng và kiểm chứng chéo (Ensemble Baseline). Random Forest xây dựng một tập hợp gồm hàng trăm cây quyết định độc lập (Bagging - Bootstrap Aggregating):

- Cơ chế phân loại biểu quyết đa số (Majority Voting): Mỗi cây quyết định trong rừng được huấn luyện trên một tập mẫu con lấy ngẫu nhiên có hoàn lại (bootstrap sample) và tập đặc trưng ngẫu nhiên (random feature subspace). Kết quả xác suất rủi ro cuối cùng là trung bình cộng xác suất từ tất cả các cây.
- Tính ổn định cao: Giảm thiểu phương sai (variance) của mô hình, hạn chế tối đa độ nhiễu từ các hành vi click bất thường của sinh viên trên LMS.

## 2.5. Giải thích quyết định AI bằng SHAP (Explainable AI - TreeSHAP)

Một trong những đóng góp khoa học nổi bật của hệ thống là ứng dụng lý thuyết trò chơi hợp tác Shapley Additive Explanations (SHAP) thông qua thuật toán TreeSHAP tối ưu cho cây quyết định. Với mỗi dự đoán nguy cơ, SHAP bóc tách xác suất rủi ro tổng thể thành tổng đóng góp biên của từng thuộc tính học tập:

*f(x) = phi_0 + sum(phi_i)*

Trong đó phi_0 là giá trị cơ sở (tỷ lệ rớt môn trung bình của toàn trường), còn phi_i là giá trị SHAP của đặc trưng thứ i. Nếu phi_i > 0, đặc trưng đó làm tăng nguy cơ sinh viên rớt môn (ví dụ: số bài tập nợ nhiều). Nếu phi_i < 0, đặc trưng đó có tác dụng giảm nguy cơ, bảo vệ sinh viên an toàn (ví dụ: điểm trắc nghiệm cao).


## 2.6. Frontend hiện đại Single Page App (React 18 & Vite)

Giao diện người dùng được xây dựng bằng React 18 kết hợp công cụ đóng gói Vite cho tốc độ khởi động cực nhanh và trải nghiệm mượt mà không cần tải lại trang:

- Tailwind CSS & Material You Design: Hệ thống màu sắc nhận diện thông minh (Primary, Surface-Container, Error-Container, Outline) giúp giao diện trực quan, rõ ràng các cấp độ cảnh báo (Đỏ: Nguy cơ cao, Vàng: Nguy cơ trung bình, Xanh: Vùng an toàn).
- Kiến trúc Component tái sử dụng: Phân tách rõ ràng giữa các trang Portal (StudentPortal, TeacherPortal, AdminPortal) và các Service giao tiếp API tập trung (api.js).

## 2.7. Hệ quản trị cơ sở dữ liệu Microsoft SQL Server

Dữ liệu quan hệ của hệ thống được lưu trữ bền vững trên Microsoft SQL Server Enterprise/Express. CSDL được chuẩn hóa ở dạng chuẩn 3NF, đảm bảo tính toàn vẹn tham chiếu khóa ngoại giữa Sinh viên, Lớp học, Học phần, Phiên nạp LMS và Kết quả đánh giá AI.


# CHƯƠNG 3. NỘI DUNG THỰC HIỆN VÀ THIẾT KẾ HỆ THỐNG


## 3.1. Đối tượng sử dụng và phân quyền hệ thống

Hệ thống Academic Sentinel phục vụ 3 nhóm đối tượng người dùng chính với quyền hạn và không gian làm việc tách biệt hoàn toàn:

- Sinh viên (Student): Xem thông tin điểm số, chuyên cần; nhận thông báo cảnh báo nguy cơ AI; xem và tích chọn hoàn thành nhiệm vụ trong lộ trình học tập cá nhân hóa 4 tuần; gửi phản hồi đến Cố vấn học tập.
- Giảng viên & Cố vấn học tập (Teacher/Advisor): Giám sát tổng quan tình hình rủi ro học vụ theo từng lớp học phần hoặc toàn bộ các môn phụ trách; xem phân rã nguyên nhân AI (XAI/SHAP); sử dụng bộ mô phỏng What-If Simulator để hoạch định can thiệp; theo dõi tiến độ sinh viên hoàn thành nhiệm vụ; ghi chép sổ tay Cố vấn học vụ.
- Ban Quản trị hệ thống (Admin): Quản lý tài khoản và phân quyền người dùng (khóa/mở khóa tài khoản, cấp vai trò); quản lý danh mục học phần và phân công giảng dạy; quản lý các đợt nạp dữ liệu LMS từ CSV/Excel với công cụ kiểm định tự động MOD05; giám sát hiệu năng mô hình AI Benchmark.

## 3.2. Mô tả các chức năng chính của hệ thống


### 3.2.1. Phân hệ Sinh viên (Student Portal)

- Dashboard Tổng quan: Hiển thị thẻ tóm tắt tình trạng học tập, tỷ lệ chuyên cần, điểm trung bình Quiz và số bài tập còn nợ.
- Chi tiết học phần: Tra cứu thông tin từng môn học đang theo học, sĩ số lớp, giảng viên phụ trách và hạn nộp bài tập tiếp theo.
- Lộ trình học tập (Learning Pathway): Hiển thị kế hoạch hành động 24h khẩn cấp và lộ trình 4 tuần với các nhiệm vụ cụ thể (làm bài Lab cứu điểm, ôn tập con trỏ C++, làm Quiz trắc nghiệm, gặp trợ giảng). Mỗi nhiệm vụ có nút tích hoàn thành đồng bộ trực tiếp vào SQL Server.
- Thông báo & Lịch sử can thiệp: Hệ thống timeline ghi nhận toàn bộ các mốc phát hiện nguy cơ và lịch sử liên hệ từ Giảng viên/Cố vấn học tập.

### 3.2.2. Phân hệ Giảng viên & Cố vấn học tập (Teacher Portal)

- Dashboard Giảng viên: Bộ lọc chọn xem từng học phần hoặc tổng hợp 'Tất cả các học phần phụ trách'; biểu đồ phân bố 3 mức rủi ro (Cao, Trung bình, An toàn); danh sách sinh viên báo động đỏ cần can thiệp gấp trong tuần.
- Quản lý Danh sách Sinh viên: Bảng dữ liệu đa năng hỗ trợ lọc nhanh 4 trạng thái (Tất cả, Nguy cơ cao, Nguy cơ TB, An toàn), tìm kiếm theo tên/MSSV, sắp xếp đa tiêu chí (mức rủi ro giảm dần, điểm tăng dần, chuyên cần...) và gán khóa duy nhất chống lag giao diện.
- Phân tích XAI & What-If Simulator: Công cụ tương tác trực quan cho phép kéo thanh trượt giả định tỷ lệ chuyên cần, điểm quiz và số bài nợ để tính toán xác suất rớt môn sau can thiệp. Hiển thị cảnh báo trực quan khi chỉ số sa sút và biểu đồ đóng góp nguyên nhân SHAP Values.
- Sổ tay Cố vấn học vụ: Lưu trữ các ghi chú tư vấn, biên bản cam kết học tập và xuất hồ sơ can thiệp chuẩn A4.

### 3.2.3. Phân hệ Quản trị viên (Admin Portal)

- Tài khoản & Phân quyền: Thêm mới người dùng, nhập người dùng hàng loạt qua Excel, khóa/mở khóa tài khoản và gán vai trò trực tiếp.
- Học phần & Lớp học: Thêm học phần mới, cập nhật mô tả môn học, phân công giảng viên phụ trách và theo dõi sĩ số thực tế.
- Quản lý dữ liệu LMS (CSV/Excel Engine): Tải lên file điểm danh và tương tác LMS; tự động kiểm định cấu trúc dữ liệu theo chuẩn MOD05; bóc tách chi tiết từng dòng lỗi; cho phép tải báo cáo lỗi .csv và nạp các dòng hợp lệ vào SQL Server.
- Giám sát & Cấu hình AI: Theo dõi bảng Benchmark so sánh độ chính xác của các mô hình (XGBoost, Random Forest, GNN) và độ trễ phản hồi (Latency ms).

## 3.3. Sơ đồ Use Case và Bảng đặc tả Use Case chi tiết

Dưới đây là các bảng đặc tả Use Case chi tiết của hệ thống theo đúng quy chuẩn phân tích thiết kế phần mềm:


#### Bảng 3.1 - Đặc tả Use Case: Đăng nhập hệ thống

- **Tác nhân:** Người dùng (Sinh viên, Giảng viên, Admin)
- **Sự kiện kích hoạt:** Người dùng truy cập vào trang Login và nhập thông tin tài khoản
- **Tiền điều kiện:** Tài khoản đã được khởi tạo trong CSDL SQL Server
- **Kết quả:** Được cấp JWT Token, giải mã vai trò và điều hướng vào Portal tương ứng

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Người dùng nhập username và password, bấm Đăng nhập | Kiểm tra tính hợp lệ của mật khẩu (BCrypt hash) và trạng thái tài khoản |

| Chờ phản hồi máy chủ | Sinh mã JWT chứa Role Claims và trả về thông tin người dùng |

| Trình duyệt lưu Token vào LocalStorage | Điều hướng tự động tới giao diện phù hợp với vai trò |


#### Bảng 3.2 - Đặc tả Use Case: Xem Dashboard giám sát học phần

- **Tác nhân:** Giảng viên / Cố vấn học tập
- **Sự kiện kích hoạt:** Giảng viên click chọn tab 'Dashboard Giảng viên'
- **Tiền điều kiện:** Đã đăng nhập thành công với vai trò Giảng viên
- **Kết quả:** Hiển thị thống kê tổng quan và phân bổ nguy cơ của học phần

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Chọn học phần cụ thể hoặc chọn 'Tất cả các học phần' | Gửi truy vấn GET /api/teacher/{id}/overview?courseId=... |

| Xem thẻ thống kê và danh sách sinh viên báo động | Tính toán phân bổ rủi ro (High/Medium/Low) và render danh sách sinh viên nguy cơ cao nhất |


#### Bảng 3.3 - Đặc tả Use Case: Lọc và sắp xếp danh sách sinh viên

- **Tác nhân:** Giảng viên / Cố vấn học tập
- **Sự kiện kích hoạt:** Giảng viên bấm chọn các pill lọc nguy cơ hoặc ô sắp xếp
- **Tiền điều kiện:** Đang ở tab 'Quản lý DS Sinh viên'
- **Kết quả:** Bảng sinh viên cập nhật danh sách tương ứng theo thời gian thực

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Bấm chọn pill 'Nguy cơ cao' hoặc click tiêu đề cột | Kích hoạt hook useMemo với dependency [riskFilter, sortBy, searchQuery] |

| Xem kết quả lọc và bấm 'Phân tích & What-If' | Chuyển hướng sang tab 3.3 kèm truyền thông tin sinh viên được chọn |


#### Bảng 3.4 - Đặc tả Use Case: Mô phỏng can thiệp What-If (AI Simulator)

- **Tác nhân:** Giảng viên / Cố vấn học tập
- **Sự kiện kích hoạt:** Giảng viên kéo thanh trượt giả định chỉ số hoặc bấm kịch bản mẫu
- **Tiền điều kiện:** Đang ở tab 'Phân tích & What-If'
- **Kết quả:** Hệ thống hiển thị xác suất rủi ro mới sau can thiệp và cảnh báo xu hướng

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Kéo trượt số bài nợ từ 3 về 0, tăng chuyên cần lên 90% | Gọi API POST /api/teacher/simulate-intervention kèm thông số mới |

| Xem kết quả dự đoán và biểu đồ biến động rủi ro | AI Service tính toán lại xác suất, trả về mức nguy cơ mới và cập nhật giao diện |


#### Bảng 3.5 - Đặc tả Use Case: Ghi sổ tay Cố vấn học vụ

- **Tác nhân:** Giảng viên / Cố vấn học tập
- **Sự kiện kích hoạt:** Giảng viên nhập nội dung nhắc nhở học vụ và bấm 'Lưu vào Sổ tư vấn'
- **Tiền điều kiện:** Đang xem hồ sơ sinh viên
- **Kết quả:** Ghi chép được lưu vào bảng AdvisingNotes trong CSDL

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Nhập nội dung cam kết học vụ, chọn hình thức can thiệp | Kiểm tra tính hợp lệ của biểu mẫu (nội dung không để trống) |

| Bấm nút 'Lưu vào Sổ tư vấn' | Ghi nhận vào SQL Server, gửi thông báo đến tab Thông báo của sinh viên |


#### Bảng 3.6 - Đặc tả Use Case: Tích chọn hoàn thành nhiệm vụ lộ trình

- **Tác nhân:** Sinh viên
- **Sự kiện kích hoạt:** Sinh viên bấm vào checkbox của nhiệm vụ trong Lộ trình học tập
- **Tiền điều kiện:** Đăng nhập vai trò Sinh viên và môn học có Lộ trình phục hồi
- **Kết quả:** Nhiệm vụ được cập nhật trạng thái 'Hoàn thành' trong SQL Server

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Sinh viên hoàn thành bài Lab/Quiz và bấm tích chọn | Gửi yêu cầu PUT /api/student/tasks/{id}/toggle |

| Xem tiến độ % thanh tiến trình tăng lên | Cập nhật trường IsCompleted trong bảng LearningPlanTasks và đồng bộ sang Giảng viên |


#### Bảng 3.7 - Đặc tả Use Case: Quản lý tài khoản & Phân quyền người dùng

- **Tác nhân:** Quản trị viên (Admin)
- **Sự kiện kích hoạt:** Admin mở tab 'Tài khoản & Phân quyền'
- **Tiền điều kiện:** Đăng nhập tài khoản Admin
- **Kết quả:** Danh sách người dùng được hiển thị, có thể khóa hoặc đổi quyền

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Admin bấm nút Khóa tài khoản hoặc Phân vai trò mới | Gửi yêu cầu PUT /api/admin/users/{id}/role |

| Xác nhận thao tác trên hộp thoại | Cập nhật bảng UserRoles trong CSDL và phản hồi thông báo thành công |


#### Bảng 3.8 - Đặc tả Use Case: Quản lý học phần & Phân công giảng viên

- **Tác nhân:** Quản trị viên (Admin)
- **Sự kiện kích hoạt:** Admin mở tab 'Học phần & Lớp học' và bấm 'Thêm học phần'
- **Tiền điều kiện:** Đăng nhập tài khoản Admin
- **Kết quả:** Học phần mới được lưu vào CSDL và sẵn sàng mở lớp

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Nhập mã môn (CourseCode), tên môn, số tín chỉ, khoa | Validate dữ liệu đầu vào (mã môn không trùng lặp) |

| Chọn giảng viên phụ trách và bấm 'Tạo học phần' | Lưu vào bảng Courses và CourseOfferings, hiển thị trên danh mục |


#### Bảng 3.9 - Đặc tả Use Case: Tải lên & Kiểm định dữ liệu LMS CSV/Excel

- **Tác nhân:** Quản trị viên (Admin)
- **Sự kiện kích hoạt:** Admin chọn tệp CSV/Excel thả vào vùng upload
- **Tiền điều kiện:** Đang ở tab 'Quản lý dữ liệu LMS'
- **Kết quả:** Hệ thống kiểm tra hợp lệ, hiển thị danh sách lỗi và cho phép nạp dữ liệu

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Chọn tệp CSV từ máy tính (ví dụ: lms_data.csv) | Đọc dữ liệu qua ClosedXML/StreamReader, đối chiếu với danh mục sinh viên và môn học |

| Xem báo cáo kiểm tra (Validation): số dòng đúng, số dòng lỗi | Bóc tách chi tiết từng dòng sai định dạng, hiển thị nút tải file lỗi |

| Bấm nút 'Nạp các dòng hợp lệ vào SQL Server' | Ghi các bản ghi hợp lệ vào bảng LearningRecords và DataImportLogs |


#### Bảng 3.10 - Đặc tả Use Case: Xuất báo cáo sinh viên nguy cơ cao ra Excel

- **Tác nhân:** Quản trị viên / Giảng viên
- **Sự kiện kích hoạt:** Người dùng bấm nút 'Xuất Excel'
- **Tiền điều kiện:** Hệ thống có dữ liệu đánh giá nguy cơ
- **Kết quả:** Tệp Excel định dạng chuẩn (.xlsx) được tạo và tự động tải về máy

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Bấm nút 'Xuất Excel' trên thanh công cụ | Gọi endpoint GET /api/admin/reports/export-excel |

| Chờ máy chủ sinh file | Thư viện ClosedXML tạo Workbook, định dạng tiêu đề, màu sắc và trả về file stream |


#### Bảng 3.11 - Đặc tả Use Case: Giám sát hiệu năng mô hình AI Benchmark

- **Tác nhân:** Quản trị viên (Admin)
- **Sự kiện kích hoạt:** Admin mở tab 'Giám sát & Cấu hình AI'
- **Tiền điều kiện:** Đăng nhập tài khoản Admin
- **Kết quả:** Hiển thị bảng chỉ số Accuracy, F1-Score, ROC-AUC và Latency

| Tác nhân (Actor) | Phản hồi Hệ thống (System) |
|---|---|

| Admin truy cập trang giám sát | Gửi request GET http://127.0.0.1:8000/benchmark |

| Xem các chỉ số kiểm thử mô hình | Hiển thị card trạng thái hoạt động của XGBoost và Random Forest |


## 3.4. Sơ đồ hoạt động hệ thống (Activity Diagram)

Hệ thống hoạt động theo chu trình khép kín từ khâu tiếp nhận dữ liệu tương tác học tập, kiểm định cấu trúc, suy luận xác suất rủi ro bằng mô hình AI, bóc tách nguyên nhân bằng SHAP cho đến việc kích hoạt lộ trình phục hồi và hỗ trợ giảng viên mô phỏng can thiệp hai chiều:

*Hình 3.1 - Sơ đồ hoạt động của hệ thống Academic Sentinel*


![Hình 3.1 - Sơ đồ hoạt động của hệ thống](report_images/hinh_3_1_so_do_hoat_dong_he_thong.png)


```mermaid
flowchart TD
    A([Bắt đầu: Tiếp nhận dữ liệu học tập]) --> B{Dữ liệu hợp lệ?\nChuẩn MOD05 & tồn tại CSDL}
    B -- Không --> C[Bóc tách dòng lỗi & Xuất báo cáo lỗi .csv]
    C --> Z([Kết thúc])
    B -- Có --> D[Nạp bản ghi hợp lệ vào SQL Server\nLearningRecords & DataImportLogs]
    D --> E[Trích xuất 5 đặc trưng học tập cốt lõi\ntotal_clicks, mean_clicks, active_days, avg_score, assessments]
    E --> F[Gọi AI Service FastAPI: XGBoost / Random Forest\nSuy luận xác suất P và TreeSHAP giải thích]
    F --> G{Xác suất rủi ro >= 65%?\nNguy cơ cao}
    G -- Không --> H[Cập nhật vùng An toàn / Trung bình\nGiảng viên giám sát định kỳ]
    H --> Z
    G -- Có --> I[Tự động kích hoạt Lộ trình phục hồi 4 tuần\n& Bắn thông báo khẩn cấp đến GV, SV]
    I --> J[Giảng viên mở What-If Simulator mô phỏng can thiệp\n& Sinh viên tích hoàn thành nhiệm vụ]
    J --> Z
```

- Luồng 1: Tự động thu thập dữ liệu và cảnh báo nguy cơ: Tệp dữ liệu LMS (CSV/Excel) được Admin tải lên -> ClosedXML engine kiểm định tính toàn vẹn -> Dữ liệu hợp lệ ghi vào bảng LearningRecords -> Backend gọi AI Service (FastAPI) qua cổng 8000 -> XGBoost suy luận xác suất rủi ro và SHAP bóc tách nguyên nhân -> Cập nhật bảng RiskAssessments -> Nếu rủi ro >= 65%, sinh Lộ trình phục hồi (LearningPlans) -> Gửi thông báo đến Portal của Giảng viên và Sinh viên.
- Luồng 2: Mô phỏng can thiệp học vụ hai chiều: Giảng viên truy cập What-If Simulator -> Kéo trượt điều chỉnh chuyên cần, quiz, bài nợ -> Frontend gửi tham số giả định đến /api/teacher/simulate-intervention -> AI Service chạy suy luận nhanh qua mô hình XGBoost/Random Forest hoặc tính toán công thức hiệp biến hai chiều -> Trả về xác suất rủi ro mới và xu hướng biến động (Giảm nguy cơ: xanh / Tăng nguy cơ: đỏ) -> Giảng viên lưu kịch bản vào Sổ tay cố vấn học vụ.

## 3.5. Mô hình toán học dự báo và Công thức can thiệp What-If

Mô hình dự báo nguy cơ học vụ ứng dụng thuật toán XGBoost tối ưu hóa hàm mục tiêu cực tiểu hóa sai số:

*Obj(theta) = sum(l(y_i, y_hat_i)) + sum(Omega(f_k))*

Trong đó Omega(f_k) = gamma * T + 0.5 * lambda * sum(w_j^2) là thành phần điều chuẩn chống quá khớp (overfitting).

Công thức mô phỏng What-If hai chiều (Bidirectional What-If Formula) được xây dựng dựa trên trọng số tương quan của các nhân tố can thiệp:

*NetScore = (Delta_Missing * 0.45) + (Delta_Attendance * 0.35) + (Delta_Quiz * 0.20)*

Trong đó:

- Delta_Missing: Chênh lệch số bài nợ (giảm bài nợ mang lại tác động tích cực lớn nhất với trọng số 45%).
- Delta_Attendance: Chênh lệch tỷ lệ chuyên cần (trọng số 35%).
- Delta_Quiz: Chênh lệch điểm số bài tập/trắc nghiệm (trọng số 20%).
Nếu NetScore > 0, xác suất rủi ro sau can thiệp suy giảm tương ứng; nếu NetScore < 0 (sinh viên sa sút thêm), hệ thống phát cảnh báo nguy cơ tăng mạnh kèm biểu tượng mũi tên cảnh báo đỏ.


## 3.6. Diagram tổng thể của hệ thống (System & Database Diagrams)

Cơ sở dữ liệu AcademicWarningDb được thiết kế trên Microsoft SQL Server 2022 ở dạng chuẩn 3NF, đảm bảo toàn vẹn tham chiếu giữa 12 bảng thực thể chính:

*Hình 3.2 - Diagram tổng thể của hệ thống (Database ERD - SQL Server)*


![Hình 3.2 - Diagram tổng thể của hệ thống](report_images/hinh_3_2_database_erd_diagram.png)


```mermaid
erDiagram
    Users ||--o{ UserRoles : has
    Roles ||--o{ UserRoles : in
    Users ||--o| Students : is
    Users ||--o| Teachers : is
    Classes ||--o{ Students : belongs_to
    Courses ||--o{ CourseOfferings : offers
    Teachers ||--o{ CourseOfferings : teaches
    Students ||--o{ Enrollments : enrolls
    CourseOfferings ||--o{ Enrollments : contains
    Enrollments ||--o{ LearningRecords : logs
    Enrollments ||--o{ RiskAssessments : evaluated_by
    Enrollments ||--o| LearningPlans : receives
    LearningPlans ||--o{ LearningPlanTasks : contains
    Enrollments ||--o{ AdvisingNotes : receives
    Teachers ||--o{ AdvisingNotes : writes
    Users ||--o{ DataImportLogs : uploads
```

Bên cạnh mô hình dữ liệu quan hệ, kiến trúc vi dịch vụ tổng thể của Academic Sentinel được phân tách thành 4 tầng độc lập (Client SPA, Backend Web API, AI Microservice, Database Tier), giao tiếp thông suốt thông qua RESTful API và Cloudflare Tunnel:

*Hình 3.3 - Sơ đồ kiến trúc vi dịch vụ tổng thể hệ thống Academic Sentinel*


![Hình 3.3 - Sơ đồ kiến trúc tổng thể hệ thống](report_images/hinh_3_3_so_do_kien_truc_he_thong.png)


| Tên Bảng (Table) | Mục đích sử dụng | Khóa chính (PK) | Khóa ngoại (FK) |
| --- | --- | --- | --- |
| Users | Lưu thông tin đăng nhập, họ tên, email, mật khẩu băm BCrypt | UserId | - |
| Roles & UserRoles | Lưu danh mục vai trò (Student, Teacher, Admin) và liên kết | RoleId / Id | UserId, RoleId |
| Students | Hồ sơ sinh viên, mã sinh viên (MSSV), lớp sinh hoạt | StudentId | UserId, ClassId |
| Teachers | Hồ sơ giảng viên, học hàm, học vị, khoa phụ trách | TeacherId | UserId |
| Courses | Danh mục học phần (Mã môn, tên môn, số tín chỉ) | CourseId | - |
| CourseOfferings | Lớp học phần mở trong từng học kỳ, giảng viên dạy | OfferingId | CourseId, TeacherId |
| Enrollments | Danh sách đăng ký học tập của sinh viên vào lớp học phần | EnrollmentId | StudentId, OfferingId |
| LearningRecords | Dữ liệu tương tác LMS: chuyên cần, quiz, số bài nợ, click | RecordId | EnrollmentId |
| RiskAssessments | Kết quả dự báo AI: xác suất rủi ro, mức nguy cơ, nhãn cảnh báo | AssessmentId | EnrollmentId |
| LearningPlans | Lộ trình học tập phục hồi 4 tuần và checklist nhiệm vụ | PlanId | EnrollmentId |
| AdvisingNotes | Sổ tay cố vấn học vụ, biên bản can thiệp, ghi chú giảng viên | NoteId | EnrollmentId, TeacherId |
| DataImportLogs | Nhật ký các đợt nạp dữ liệu LMS từ CSV/Excel | ImportId | UploadedBy |


*Bảng 3.12 - Danh mục các bảng thực thể trong Cơ sở dữ liệu Academic Sentinel*


# CHƯƠNG 4. KẾT QUẢ ĐẠT ĐƯỢC VÀ HƯỚNG PHÁT TRIỂN


## 4.1. Đánh giá thực nghiệm hiệu năng mô hình AI (Benchmark)

Mô hình AI được huấn luyện và kiểm thử độc lập thông qua kỹ thuật kiểm chứng chéo 5-Fold (CV-5 Fold) trên bộ dữ liệu học tập thực tế OULAD. Kết quả so sánh giữa các thuật toán được tổng hợp trong bảng dưới đây:


| Thuật toán | Độ chính xác (Accuracy) | Độ chuẩn xác (Precision) | Độ nhạy (Recall) | F1-Score | ROC-AUC |
| --- | --- | --- | --- | --- | --- |
| XGBoost Classifier (Chính) | 85.89% | 93.39% | 79.50% | 85.89% | 93.72% |
| Random Forest (Ensemble) | 85.74% | 93.19% | 79.39% | 85.74% | 93.65% |
| Decision Tree (Baseline) | 78.30% | 81.20% | 74.10% | 77.49% | 82.50% |
| Logistic Regression (Tuyến tính) | 74.50% | 76.80% | 71.20% | 73.90% | 79.10% |


*Bảng 4.1 - Bảng Benchmark so sánh các mô hình AI trên dữ liệu kiểm thử thực tế*

Phân tích kết quả: Cả hai thuật toán học máy XGBoost và Random Forest đều đạt hiệu năng xuất sắc vượt trội với chỉ số ROC-AUC trên 93.6% và Precision trên 93.1%. Đặc biệt, XGBoost Classifier đạt ROC-AUC 93.72% và F1-Score 85.89%. Điều này mang ý nghĩa thực tiễn rất lớn trong giáo dục: khi hệ thống đưa ra cảnh báo nguy cơ cao, xác suất sinh viên thực sự có nguy cơ trượt môn là trên 93%, hạn chế tối đa tình trạng cảnh báo giả (False Positives) gây hoang mang cho người học.


## 4.2. Giao diện thực tế của hệ thống Academic Sentinel

Toàn bộ các phân hệ của hệ thống đã được thiết kế hoàn thiện, hỗ trợ đầy đủ các tính năng nghiệp vụ:

- Phân hệ Giảng viên: Hỗ trợ chuyển đổi mượt mà giữa các học phần riêng lẻ và chế độ 'Tất cả các học phần phụ trách'; bảng sinh viên lọc và sắp xếp không bị trùng lặp; What-If Simulator phản hồi tức thì.
- Phân hệ Sinh viên: Giao diện trực quan, rõ ràng lộ trình khắc phục 4 tuần, tích chọn hoàn thành nhiệm vụ đồng bộ ngay lập tức vào CSDL.
- Phân hệ Quản trị: Công cụ kiểm định CSV/Excel hoạt động tin cậy, thông báo chính xác dòng lỗi và lưu nhật ký nạp đầy đủ.

## 4.3. Đánh giá tính năng và kiểm thử triển khai Web/Cloud

Hệ thống đã được đóng gói và triển khai thành công trên môi trường Internet thực tế:

- Frontend SPA: Triển khai trên nền tảng Vercel Cloud Serverless với CDN toàn cầu.
- Backend API & AI Service: Kết nối Internet an toàn thông qua Cloudflare Tunnel không cần mở cổng mạng công cộng (Public Port), mã hóa đường truyền HTTPS chuẩn SSL/TLS.
- Database: Microsoft SQL Server kết nối liên tục với Connection Pool ổn định.

## 4.4. Hướng phát triển trong tương lai

- Tích hợp giao thức LTI (Learning Tools Interoperability): Kết nối trực tiếp vào Canvas LMS và Moodle để tự động đồng bộ dữ liệu điểm danh và bài tập mỗi ngày mà không cần nạp file thủ công.
- Ứng dụng Trợ lý ảo AI sinh ngôn ngữ tự nhiên (LLM - Gemini API): Tự động viết email nhắc nhở học vụ cá nhân hóa gửi trực tiếp đến hộp thư của sinh viên.
- Xây dựng ứng dụng di động (Mobile App): Sử dụng Flutter hoặc React Native để gửi thông báo đẩy (Push Notifications) nhắc nhở hạn nộp bài tập trực tiếp đến điện thoại của sinh viên.

# KẾT LUẬN

Sau quá trình nghiên cứu lý thuyết và phát triển thực nghiệm, đề tài 'Xây dựng hệ thống cảnh báo sớm học vụ và đề xuất lộ trình học tập thích ứng dựa trên Học máy (XGBoost & Random Forest)' đã hoàn thành đầy đủ tất cả các mục tiêu đề ra ban đầu:

- Xây dựng thành công mô hình học máy phân loại nguy cơ học vụ đạt độ chính xác cao (ROC-AUC 93.72%) trên tập dữ liệu chuẩn OULAD.
- Hiện thực hóa thành công phương pháp Explainable AI (SHAP) giúp minh bạch hóa lý do cảnh báo, phá bỏ rào cản 'hộp đen' của trí tuệ nhân tạo trong môi trường sư phạm.
- Sáng tạo và phát triển thành công bộ mô phỏng can thiệp What-If Simulator hai chiều, hỗ trợ giảng viên và cố vấn học tập định lượng chính xác hiệu quả của các biện pháp can thiệp học vụ.
- Phát triển hoàn chỉnh hệ thống phần mềm full-stack tiêu chuẩn công nghiệp với kiến trúc microservices hiện đại, giao diện trực quan và khả năng triển khai linh hoạt trên đám mây.
Đề tài không chỉ mang giá trị học thuật trong lĩnh vực Phân tích học tập (Learning Analytics) mà còn có tính ứng dụng thực tiễn cao, hoàn toàn có khả năng áp dụng vào công tác quản lý và hỗ trợ sinh viên tại Trường Đại học Lạc Hồng, góp phần giảm thiểu tỷ lệ trượt môn và nâng cao chất lượng đào tạo chung của nhà trường.


# TÀI LIỆU THAM KHẢO

[1] Kuzilek, J., Hlosta, M., & Zdrahal, Z. (2017). Open university learning analytics dataset. Scientific Data, 4(1), 1-8.

[2] Chen, T., & Guestrin, C. (2016). XGBoost: A scalable tree boosting system. Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining, 785-794.

[3] Lundberg, S. M., & Lee, S. I. (2017). A unified approach to interpreting model predictions. Advances in Neural Information Processing Systems (NeurIPS 2017), 30.

[4] Breiman, L. (2001). Random forests. Machine learning, 45(1), 5-32.

[5] Microsoft Corporation. (2025). ASP.NET Core Documentation & Architecture Guides. Microsoft Learn.

[6] Meta Open Source. (2024). React 18 Documentation: Building modern interactive user interfaces.

[7] Bộ Giáo dục và Đào tạo. (2021). Quy chế đào tạo trình độ đại học theo hệ thống tín chỉ (Thông tư 08/2021/TT-BGDĐT).
