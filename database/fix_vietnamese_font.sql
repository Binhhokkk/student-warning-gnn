USE AcademicWarningDb;
GO

-- 1. Users
UPDATE Users SET FullName = N'Ban Quản Trị Hệ Thống' WHERE Username = 'admin';
UPDATE Users SET FullName = N'TS. Trần Đức Minh' WHERE Username = 'teacher1';
UPDATE Users SET FullName = N'ThS. Hoàng Thị Lan' WHERE Username = 'teacher2';
UPDATE Users SET FullName = N'TS. Nguyễn Thanh Sơn' WHERE Username = 'teacher3';
UPDATE Users SET FullName = N'Nguyễn Văn An' WHERE Username = 'sv2026101';
UPDATE Users SET FullName = N'Trần Thị Bình' WHERE Username = 'sv2026102';
UPDATE Users SET FullName = N'Lê Hoàng Cường' WHERE Username = 'sv2026103';
UPDATE Users SET FullName = N'Trần Quốc Thắng' WHERE Username = 'sv2026104';
UPDATE Users SET FullName = N'Đặng Hải Trang' WHERE Username = 'sv2026105';
GO

-- 2. Teachers
UPDATE Teachers SET Department = N'Khoa Công nghệ Thông tin' WHERE TeacherCode = 'GV001';
UPDATE Teachers SET Department = N'Viện Toán ứng dụng' WHERE TeacherCode = 'GV002';
UPDATE Teachers SET Department = N'Khoa Mạng & Truyền thông' WHERE TeacherCode = 'GV003';
GO

-- 3. Students
UPDATE Students SET Major = N'Kỹ thuật Phần mềm' WHERE StudentCode IN ('SV2026101', 'SV2026104');
UPDATE Students SET Major = N'Khoa học Máy tính' WHERE StudentCode = 'SV2026102';
UPDATE Students SET Major = N'Hệ thống Thông tin' WHERE StudentCode = 'SV2026103';
UPDATE Students SET Major = N'An toàn Thông tin' WHERE StudentCode = 'SV2026105';
GO

-- 4. Classes
UPDATE Classes SET ClassName = N'Lớp Công nghệ Thông tin K18A' WHERE ClassCode = 'CNTT-K18A';
UPDATE Classes SET ClassName = N'Lớp Công nghệ Thông tin K18B' WHERE ClassCode = 'CNTT-K18B';
UPDATE Classes SET ClassName = N'Lớp Khoa học Máy tính K18A' WHERE ClassCode = 'KHMT-K18A';
GO

-- 5. Courses
UPDATE Courses SET CourseName = N'Cấu trúc dữ liệu & Giải thuật', Description = N'Môn học trang bị kiến thức về mảng, danh sách liên kết, cây, đồ thị và các thuật toán sắp xếp, tìm kiếm.' WHERE CourseCode = 'IT3011';
UPDATE Courses SET CourseName = N'Xác suất thống kê & Ứng dụng', Description = N'Lý thuyết xác suất, biến ngẫu nhiên, ước lượng và kiểm định giả thuyết.' WHERE CourseCode = 'MI2020';
UPDATE Courses SET CourseName = N'Toán rời rạc & Đồ thị', Description = N'Logic mệnh đề, tập hợp, đại số Boole, lý thuyết đồ thị và ứng dụng.' WHERE CourseCode = 'IT3020';
UPDATE Courses SET CourseName = N'Mạng máy tính căn bản', Description = N'Kiến trúc mạng máy tính, mô hình OSI/TCP-IP, định tuyến và an ninh mạng.' WHERE CourseCode = 'IT3080';
UPDATE Courses SET CourseName = N'Lập trình hướng đối tượng (OOP)', Description = N'Nguyên lý hướng đối tượng Encapsulation, Inheritance, Polymorphism, Abstraction trên Java/C++.' WHERE CourseCode = 'IT2030';
UPDATE Courses SET CourseName = N'Nhập môn Khoa học Máy tính', Description = N'Cơ sở dữ liệu, biểu diễn thông tin và thuật toán sơ cấp.' WHERE CourseCode = 'CS101';
UPDATE Courses SET CourseName = N'Kỹ thuật Lập trình Nâng cao', Description = N'Quản lý bộ nhớ con trỏ, cấu trúc file, lập trình đệ quy.' WHERE CourseCode = 'CS102';
UPDATE Courses SET CourseName = N'Thiết kế & Phân tích Giải thuật', Description = N'Chia để trị, quy hoạch động, giải thuật tham lam và NP-Complete.' WHERE CourseCode = 'CS201';
GO

-- 6. CourseOfferings
UPDATE CourseOfferings SET Semester = N'Học kỳ 2';
GO

-- 7. ModelVersions
UPDATE ModelVersions SET ModelName = N'XGBoost Early Warning Classifier' WHERE Version = 'v1.2';
UPDATE ModelVersions SET ModelName = N'Random Forest Baseline' WHERE Version = 'v1.0' AND ModelPath LIKE '%rf%';
UPDATE ModelVersions SET ModelName = N'Graph Neural Network (GNN) Risk Predictor' WHERE Version = 'v1.0' AND ModelPath LIKE '%gnn%';
GO

-- 8. RiskFactors
UPDATE RiskFactors SET Explanation = N'14 ngày liên tiếp không có bất kỳ tương tác hoặc đăng nhập nào trên hệ thống LMS.' WHERE FeatureName = 'InactiveDays';
UPDATE RiskFactors SET Explanation = N'Chưa hoàn thành và nộp 3 bài tập lập trình quan trọng đúng hạn.' WHERE FeatureName = 'MissingAssignment';
UPDATE RiskFactors SET Explanation = N'Tỷ lệ chuyên cần trên lớp thực tế dưới 70% (vắng 4 buổi).' WHERE FeatureName = 'AttendanceRate';
UPDATE RiskFactors SET Explanation = N'Điểm trung bình các bài kiểm tra trắc nghiệm kiến thức dưới trung bình (4.2/10).' WHERE FeatureName = 'QuizAvg';
GO

-- 9. LearningResources
UPDATE LearningResources SET Title = N'Video Ôn tập Con trỏ & Quản lý Bộ nhớ C++', Topic = N'Cơ sở dữ liệu & C++' WHERE ResourceType = 'Video';
UPDATE LearningResources SET Title = N'Tài liệu & Slide: Cấu trúc Dữ liệu Cây Nhị phân Tìm kiếm (BST)', Topic = N'Cây nhị phân' WHERE ResourceType = 'Reading';
UPDATE LearningResources SET Title = N'Bộ bài tập Code Lab: Cài đặt Danh sách Liên kết Đôi', Topic = N'Danh sách liên kết' WHERE ResourceType = 'Lab';
UPDATE LearningResources SET Title = N'Quiz luyện tập nhanh: Độ phức tạp thuật toán O(n)', Topic = N'Độ phức tạp thuật toán' WHERE ResourceType = 'Quiz';
GO

-- 10. LearningPlans
UPDATE LearningPlans SET PlanName = N'Lộ trình Cải thiện Học tập Cấp tốc - IT3011 (4 Tuần)';
GO

-- 11. LearningPlanItems
UPDATE LearningPlanItems SET Title = N'Xem video ôn tập Con trỏ và thực hành lại bài Lab 02', Description = N'Dành tối thiểu 90 phút xem và gõ lại mã nguồn mẫu con trỏ để bù lỗ hổng kiến thức.' WHERE PlanItemId = 1;
UPDATE LearningPlanItems SET Title = N'Hoàn thành và nộp bù bài tập Danh sách liên kết', Description = N'Viết đầy đủ các hàm chèn đầu, chèn cuối, xóa nút và chạy test thành công.' WHERE PlanItemId = 2;
UPDATE LearningPlanItems SET Title = N'Làm bài kiểm tra Quiz củng cố Độ phức tạp', Description = N'Đạt điểm tối thiểu 7.0/10 trong bài test ngắn 15 câu.' WHERE PlanItemId = 3;
UPDATE LearningPlanItems SET Title = N'Đọc slide và vẽ cây BST trên giấy', Description = N'Nắm vững quy tắc duyệt tiền thứ tự, trung thứ tự và hậu thứ tự.' WHERE PlanItemId = 4;
GO

-- 12. PlanProgress
UPDATE PlanProgress SET Note = N'Sinh viên đã xem 60% video và đang gõ code ví dụ con trỏ.';
GO

-- 13. Notifications
UPDATE Notifications SET 
    Title = N'Cảnh báo sớm: Nguy cơ học tập môn Cấu trúc dữ liệu & Giải thuật', 
    Message = N'Hệ thống AI phát hiện bạn đang có 3 bài tập quá hạn và tỷ lệ chuyên cần 65%. Vui lòng xem lộ trình hỗ trợ được đề xuất ngay.' 
WHERE Type = 'Warning';

UPDATE Notifications SET 
    Title = N'Nhắc nhở nhiệm vụ học tập tuần này', 
    Message = N'Bạn có 1 nhiệm vụ khẩn cấp cần hoàn thành trước ngày mai: Ôn tập Con trỏ & Quản lý Bộ nhớ C++.' 
WHERE Type = 'TaskReminder';
GO

-- 14. SupportRecords
UPDATE SupportRecords SET 
    ContactType = N'Gặp trực tiếp',
    Content = N'Giảng viên đã gặp sinh viên sau giờ học để hỏi thăm nguyên nhân vắng học. Sinh viên chia sẻ bị ốm vào tuần 3 và gặp khó khăn khi học phần con trỏ C++.',
    ActionPlan = N'Giảng viên giao bài tập bổ trợ có hướng dẫn viên lab kèm cặp, gia hạn nộp bài tập số 2 thêm 3 ngày.',
    Status = N'Đang theo dõi';
GO

-- 15. Priority 2 Plans & Tasks (Fix all UTF-8 characters)
UPDATE LearningPlans 
SET PlanName = N'Lộ trình Cứu vãn Học vụ Khẩn cấp - Môn: Cấu trúc dữ liệu & Giải thuật' 
WHERE PlanId = 2;

UPDATE LearningPlanItems 
SET Title = N'Hoàn thành nộp Lab 4: Cài đặt Cây AVL & Cân bằng xoay',
    Description = N'Cài đặt cấu trúc Node, các phép quay đơn và quay kép. Nộp file mã nguồn và báo cáo qua Canvas LMS.'
WHERE PlanItemId = 5;

UPDATE LearningPlanItems 
SET Title = N'Luyện tập Quiz mô phỏng: Cấu trúc Đồ thị (Graph DFS/BFS)',
    Description = N'Vượt qua bài trắc nghiệm thuật toán duyệt đồ thị và phân tích ma trận kề với điểm số >= 7.0/10.'
WHERE PlanItemId = 6;

UPDATE LearningPlanItems 
SET Title = N'Đọc tài liệu ôn tập: Chương 5 - Thuật toán Cây khung Dijkstra & Prim',
    Description = N'Đọc slide bài giảng, phân tích cơ chế hàng đợi ưu tiên Priority Queue áp dụng cho đồ thị có trọng số.'
WHERE PlanItemId = 7;

UPDATE LearningPlanItems 
SET Title = N'Tham gia buổi phụ đạo thuật toán cùng Trợ giảng (Zoom)',
    Description = N'Tham gia lớp phụ đạo tối thứ Bảy (19:30) để giải đáp thắc mắc con trỏ C++ và cấu trúc liên kết.'
WHERE PlanItemId = 8;

UPDATE LearningResources 
SET Title = N'Video Bài giảng: Biến ngẫu nhiên rời rạc & Phân phối Poisson', 
    Topic = N'Xác suất rời rạc' 
WHERE ResourceId = 5;

UPDATE LearningResources 
SET Title = N'Bộ bài tập tự luyện: Công thức Bayes và Định lý xác suất toàn phần', 
    Topic = N'Xác suất có điều kiện' 
WHERE ResourceId = 6;

UPDATE LearningResources 
SET Title = N'Quiz trắc nghiệm mô phỏng thi giữa kỳ MI2020', 
    Topic = N'Đề thi giữa kỳ' 
WHERE ResourceId = 7;

UPDATE Notifications 
SET Title = N'Cảnh báo rủi ro tăng cao: Cấu trúc dữ liệu & Giải thuật (IT3011)',
    Message = N'Mô hình AI dự báo nguy cơ trượt học phần tăng lên mức 88.5% sau khi vắng buổi thực hành và điểm Quiz 3 đạt 4.2/10. Hệ thống đã kích hoạt lộ trình phục hồi khẩn cấp 4 tuần.'
WHERE NotificationId = 3;

UPDATE Notifications 
SET Title = N'TS. Trần Đức Minh đã lên lịch hẹn tư vấn học vụ',
    Message = N'Giảng viên phụ trách đã gửi ghi chú hẹn gặp trực tiếp tại Văn phòng C1-205 vào Thứ Tư (09:00 - 10:30) để hướng dẫn phương pháp cân bằng cây AVL.'
WHERE NotificationId = 4;

UPDATE Notifications 
SET Title = N'Nhắc nhở hạn nộp: Hoàn thành nộp bù Lab 4 trước Chủ Nhật',
    Message = N'Hạn chót mở nộp bài bù Lab 4 sẽ đóng vào Chủ Nhật (23:59). Hoàn thành bài nộp để kéo giảm nguy cơ trượt học phần về vùng an toàn.'
WHERE NotificationId = 5;

UPDATE Notifications 
SET Title = N'Đồng bộ hoàn tất dữ liệu LMS Tuần 11',
    Message = N'Toàn bộ điểm chuyên cần, thời gian tương tác và kết quả bài tập tuần 11 đã được đồng bộ vào SQL Server.'
WHERE NotificationId = 6;

UPDATE Notifications 
SET Title = N'Lưu ý tiến độ: Xác suất thống kê & Ứng dụng (MI2020)',
    Message = N'Chuyên cần đạt 74% và điểm Quiz 5.4/10. AI ước tính rủi ro 62.0%, khuyến nghị gia cố thêm các bài tập về Biến ngẫu nhiên liên tục.'
WHERE NotificationId = 7;

UPDATE Notifications 
SET Title = N'Nhiệm vụ mới: Bài tập Quiz ôn tập phân phối Bayes đã mở',
    Message = N'Học liệu và bài tập trắc nghiệm tự luyện đã sẵn sàng trên Canvas LMS. Hoàn thành để cộng 10% điểm quá trình.'
WHERE NotificationId = 8;

UPDATE Notifications 
SET Title = N'Cố vấn học tập xác nhận tiến độ học kỳ',
    Message = N'TS. Trần Đức Minh đã phản hồi email của bạn: Khen ngợi việc chủ động cải thiện điểm chuyên cần ở môn Toán rời rạc.'
WHERE NotificationId = 9;

UPDATE Notifications 
SET Title = N'Chúc mừng kết quả học tập Tuần 11!',
    Message = N'Bạn duy trì 100% chuyên cần và điểm Quiz trung bình 9.5/10. Tất cả các học phần đều ở vùng an toàn tuyệt đối (< 10% rủi ro).'
WHERE NotificationId = 10;

UPDATE Notifications 
SET Title = N'Đăng ký đề tài Báo cáo dự án Mạng máy tính (IT3080)',
    Message = N'Nhóm học tập cần nộp danh sách phân chia đề tài mô phỏng mạng Cisco trước Thứ Hai tuần tới.'
WHERE NotificationId = 11;
GO
