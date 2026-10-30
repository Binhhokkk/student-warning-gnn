-- ============================================================================
-- SEED DATA DÀNH CHO ƯU TIÊN 2: LỘ TRÌNH HỌC TẬP & HỆ THỐNG THÔNG BÁO
-- ============================================================================
USE [AcademicWarningDb];
SET NOCOUNT ON;

-- 1. Bổ sung Learning Resources phong phú nếu chưa có
IF NOT EXISTS (SELECT 1 FROM LearningResources WHERE CourseId = 2)
BEGIN
    INSERT INTO LearningResources (CourseId, Title, ResourceType, ResourceUrl, Topic, Difficulty)
    VALUES 
    (2, N'Video Bài giảng: Biến ngẫu nhiên rời rạc & Phân phối Poisson', 'Video', 'https://lms.university.edu.vn/resources/mi2020_poisson.mp4', N'Xác suất rời rạc', 2),
    (2, N'Bộ bài tập tự luyện: Công thức Bayes và Định lý xác suất toàn phần', 'Exercise', 'https://lms.university.edu.vn/resources/bayes_practice.pdf', N'Xác suất có điều kiện', 2),
    (2, N'Quiz trắc nghiệm mô phỏng thi giữa kỳ MI2020', 'Quiz', 'https://lms.university.edu.vn/quizzes/mi2020_midterm_mock', N'Đề thi giữa kỳ', 3);
END

-- 2. Dọn dẹp dữ liệu cũ của Plans & Notifications để nạp dữ liệu sạch đẹp
DELETE FROM PlanProgress;
DELETE FROM LearningPlanItems;
DELETE FROM LearningPlans;
DELETE FROM Notifications;

-- 3. Tạo Notifications thực tế cho các sinh viên
DECLARE @UserAnId INT = (SELECT UserId FROM Users WHERE Username = 'sv2026101');
DECLARE @UserBinhId INT = (SELECT UserId FROM Users WHERE Username = 'sv2026102');
DECLARE @UserCuongId INT = (SELECT UserId FROM Users WHERE Username = 'sv2026103');

-- Thông báo cho Nguyễn Văn An (Nguy cơ cao)
IF @UserAnId IS NOT NULL
BEGIN
    INSERT INTO Notifications (UserId, Title, Message, Type, IsRead, CreatedAt)
    VALUES 
    (@UserAnId, 
     N'Cảnh báo rủi ro tăng cao: Cấu trúc dữ liệu & Giải thuật (IT3011)', 
     N'Mô hình AI dự báo nguy cơ trượt học phần tăng lên mức 88.5% sau khi vắng buổi thực hành và điểm Quiz 3 đạt 4.2/10. Hệ thống đã kích hoạt lộ trình phục hồi khẩn cấp 4 tuần.', 
     'Warning', 0, DATEADD(hour, -2, GETUTCDATE())),

    (@UserAnId, 
     N'TS. Trần Đức Minh đã lên lịch hẹn tư vấn học vụ', 
     N'Giảng viên phụ trách đã gửi ghi chú hẹn gặp trực tiếp tại Văn phòng C1-205 vào Thứ Tư (09:00 - 10:30) để hướng dẫn phương pháp cân bằng cây AVL.', 
     'Advisor', 0, DATEADD(hour, -18, GETUTCDATE())),

    (@UserAnId, 
     N'Nhắc nhở hạn nộp: Hoàn thành nộp bù Lab 4 trước Chủ Nhật', 
     N'Hạn chót mở nộp bài bù Lab 4 sẽ đóng vào Chủ Nhật (23:59). Hoàn thành bài nộp để kéo giảm nguy cơ trượt học phần về vùng an toàn.', 
     'TaskReminder', 1, DATEADD(day, -2, GETUTCDATE())),

    (@UserAnId, 
     N'Đồng bộ hoàn tất dữ liệu LMS Tuần 11', 
     N'Toàn bộ điểm chuyên cần, thời gian tương tác và kết quả bài tập tuần 11 đã được đồng bộ vào SQL Server.', 
     'System', 1, DATEADD(day, -4, GETUTCDATE()));
END

-- Thông báo cho Trần Thị Bình (Nguy cơ trung bình)
IF @UserBinhId IS NOT NULL
BEGIN
    INSERT INTO Notifications (UserId, Title, Message, Type, IsRead, CreatedAt)
    VALUES 
    (@UserBinhId, 
     N'Lưu ý tiến độ: Xác suất thống kê & Ứng dụng (MI2020)', 
     N'Chuyên cần đạt 74% và điểm Quiz 5.4/10. AI ước tính rủi ro 62.0%, khuyến nghị gia cố thêm các bài tập về Biến ngẫu nhiên liên tục.', 
     'Warning', 0, DATEADD(hour, -5, GETUTCDATE())),

    (@UserBinhId, 
     N'Nhiệm vụ mới: Bài tập Quiz ôn tập phân phối Bayes đã mở', 
     N'Học liệu và bài tập trắc nghiệm tự luyện đã sẵn sàng trên Canvas LMS. Hoàn thành để cộng 10% điểm quá trình.', 
     'TaskReminder', 0, DATEADD(day, -1, GETUTCDATE())),

    (@UserBinhId, 
     N'Cố vấn học tập xác nhận tiến độ học kỳ', 
     N'TS. Trần Đức Minh đã phản hồi email của bạn: Khen ngợi việc chủ động cải thiện điểm chuyên cần ở môn Toán rời rạc.', 
     'Advisor', 1, DATEADD(day, -3, GETUTCDATE()));
END

-- Thông báo cho Lê Hoàng Cường (An toàn / Xuất sắc)
IF @UserCuongId IS NOT NULL
BEGIN
    INSERT INTO Notifications (UserId, Title, Message, Type, IsRead, CreatedAt)
    VALUES 
    (@UserCuongId, 
     N'Chúc mừng kết quả học tập Tuần 11!', 
     N'Bạn duy trì 100% chuyên cần và điểm Quiz trung bình 9.5/10. Tất cả các học phần đều ở vùng an toàn tuyệt đối (< 10% rủi ro).', 
     'System', 0, DATEADD(hour, -6, GETUTCDATE())),

    (@UserCuongId, 
     N'Đăng ký đề tài Báo cáo dự án Mạng máy tính (IT3080)', 
     N'Nhóm học tập cần nộp danh sách phân chia đề tài mô phỏng mạng Cisco trước Thứ Hai tuần tới.', 
     'TaskReminder', 0, DATEADD(day, -2, GETUTCDATE()));
END

-- 4. Tạo LearningPlans & LearningPlanItems thực tế cho Nguyễn Văn An
DECLARE @EnrollmentAnIT3011 INT = (
    SELECT TOP 1 e.EnrollmentId 
    FROM Enrollments e
    JOIN Students s ON e.StudentId = s.StudentId
    JOIN CourseOfferings co ON e.OfferingId = co.OfferingId
    JOIN Courses c ON co.CourseId = c.CourseId
    WHERE s.StudentCode = 'SV2026101' AND c.CourseCode = 'IT3011'
);

DECLARE @AssessmentAnIT3011 BIGINT = (
    SELECT TOP 1 a.AssessmentId
    FROM RiskAssessments a
    WHERE a.EnrollmentId = @EnrollmentAnIT3011
    ORDER BY a.AssessedAt DESC
);

IF @EnrollmentAnIT3011 IS NOT NULL
BEGIN
    INSERT INTO LearningPlans (EnrollmentId, AssessmentId, PlanName, StartDate, EndDate, Status)
    VALUES (@EnrollmentAnIT3011, ISNULL(@AssessmentAnIT3011, 1), N'Lộ trình Cứu vãn Học vụ Khẩn cấp - Môn: Cấu trúc dữ liệu & Giải thuật', CAST(GETUTCDATE() AS DATE), CAST(DATEADD(day, 28, GETUTCDATE()) AS DATE), 'Active');

    DECLARE @NewPlanId BIGINT = SCOPE_IDENTITY();

    -- Tạo các nhiệm vụ cụ thể gắn với học liệu
    INSERT INTO LearningPlanItems (PlanId, ResourceId, Title, Description, DueDate, Priority, Status)
    VALUES 
    (@NewPlanId, 1, 
     N'Hoàn thành nộp Lab 4: Cài đặt Cây AVL & Cân bằng xoay', 
     N'Cài đặt cấu trúc Node, các phép quay đơn và quay kép. Nộp file mã nguồn và báo cáo qua Canvas LMS.', 
     CAST(DATEADD(day, 2, GETUTCDATE()) AS DATE), 3, 'Pending'),

    (@NewPlanId, 4, 
     N'Luyện tập Quiz mô phỏng: Cấu trúc Đồ thị (Graph DFS/BFS)', 
     N'Vượt qua bài trắc nghiệm thuật toán duyệt đồ thị và phân tích ma trận kề với điểm số >= 7.0/10.', 
     CAST(DATEADD(day, 5, GETUTCDATE()) AS DATE), 2, 'Completed'),

    (@NewPlanId, 2, 
     N'Đọc tài liệu ôn tập: Chương 5 - Thuật toán Cây khung Dijkstra & Prim', 
     N'Đọc slide bài giảng, phân tích cơ chế hàng đợi ưu tiên Priority Queue áp dụng cho đồ thị có trọng số.', 
     CAST(DATEADD(day, 7, GETUTCDATE()) AS DATE), 1, 'Pending'),

    (@NewPlanId, 3, 
     N'Tham gia buổi phụ đạo thuật toán cùng Trợ giảng (Zoom)', 
     N'Tham gia lớp phụ đạo tối thứ Bảy (19:30) để giải đáp thắc mắc con trỏ C++ và cấu trúc liên kết.', 
     CAST(DATEADD(day, 9, GETUTCDATE()) AS DATE), 2, 'Pending');

    -- Đánh dấu nhiệm vụ 2 đã hoàn thành trong PlanProgress
    DECLARE @Item2Id BIGINT = (SELECT TOP 1 PlanItemId FROM LearningPlanItems WHERE PlanId = @NewPlanId AND Priority = 2 AND Status = 'Completed');
    IF @Item2Id IS NOT NULL
    BEGIN
        INSERT INTO PlanProgress (PlanItemId, UpdatedAt, Status, Note)
        VALUES (@Item2Id, GETUTCDATE(), 'Completed', N'Sinh viên đạt 8.5/10 trong bài Quiz luyện tập');
    END
END

PRINT N'✓ Khởi tạo thành công dữ liệu Thông báo và Lộ trình học tập cho Ưu tiên 2!';
