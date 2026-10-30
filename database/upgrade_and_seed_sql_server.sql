USE AcademicWarningDb;
GO

-- 1. Tao bang AdvisingLogs neu chua co
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AdvisingLogs')
BEGIN
    CREATE TABLE AdvisingLogs (
        LogId INT IDENTITY(1,1) PRIMARY KEY,
        StudentId NVARCHAR(50) NOT NULL,
        CourseId NVARCHAR(50) DEFAULT 'IT3011',
        LecturerUsername NVARCHAR(50) NOT NULL,
        ContactType NVARCHAR(100) NOT NULL,
        Notes NVARCHAR(MAX) NOT NULL,
        Status NVARCHAR(50) DEFAULT N'Đang hỗ trợ',
        CreatedAt DATETIME DEFAULT GETDATE(),
        FOREIGN KEY (StudentId) REFERENCES Students(StudentId)
    );
END
GO

-- 2. Tao bang LmsImportBatches neu chua co
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'LmsImportBatches')
BEGIN
    CREATE TABLE LmsImportBatches (
        BatchId INT IDENTITY(1,1) PRIMARY KEY,
        FileName NVARCHAR(255) NOT NULL,
        UploadedBy NVARCHAR(50) DEFAULT 'admin',
        TotalRows INT NOT NULL,
        ValidRows INT NOT NULL,
        ErrorRows INT NOT NULL,
        Status NVARCHAR(100) NOT NULL,
        UploadedAt DATETIME DEFAULT GETDATE()
    );
END
GO

-- 3. Sua loi font tieng Viet cho Users
UPDATE Users SET FullName = N'Ban Quản Trị Hệ Thống' WHERE Username = 'admin';
UPDATE Users SET FullName = N'TS. Trần Đức Minh', Email = 'minh.td@university.edu.vn' WHERE Username = 'teacher1';
UPDATE Users SET FullName = N'ThS. Hoàng Thị Lan', Email = 'lan.ht@university.edu.vn' WHERE Username = 'teacher2';
UPDATE Users SET FullName = N'TS. Nguyễn Thanh Sơn', Email = 'son.nt@university.edu.vn' WHERE Username = 'teacher3';
UPDATE Users SET FullName = N'Nguyễn Văn An', Email = 'sv2026101@student.edu.vn' WHERE Username = 'sv2026101';
UPDATE Users SET FullName = N'Trần Thị Bình', Email = 'sv2026102@student.edu.vn' WHERE Username = 'sv2026102';
UPDATE Users SET FullName = N'Lê Hoàng Cường', Email = 'sv2026103@student.edu.vn' WHERE Username = 'sv2026103';
UPDATE Users SET FullName = N'Trần Quốc Thắng', Email = 'sv2026104@student.edu.vn' WHERE Username = 'sv2026104';
UPDATE Users SET FullName = N'Đặng Hải Trang', Email = 'sv2026105@student.edu.vn' WHERE Username = 'sv2026105';
UPDATE Users SET FullName = N'Vũ Hoàng Tâm', Email = 'sv2026106@student.edu.vn' WHERE Username = 'sv2026106';
UPDATE Users SET FullName = N'Đặng Thị Duyên', Email = 'sv2026107@student.edu.vn' WHERE Username = 'sv2026107';
UPDATE Users SET FullName = N'Vũ Văn Tâm', Email = 'sv2026108@student.edu.vn' WHERE Username = 'sv2026108';
UPDATE Users SET FullName = N'Hoàng Quốc Nam', Email = 'sv2026109@student.edu.vn' WHERE Username = 'sv2026109';
UPDATE Users SET FullName = N'Vũ Tuấn Cường', Email = 'sv2026110@student.edu.vn' WHERE Username = 'sv2026110';
GO

-- 4. Sua loi font tieng Viet cho Students
UPDATE Students SET FullName = N'Nguyễn Văn An' WHERE StudentId = 'SV2026101';
UPDATE Students SET FullName = N'Trần Thị Bình' WHERE StudentId = 'SV2026102';
UPDATE Students SET FullName = N'Lê Hoàng Cường' WHERE StudentId = 'SV2026103';
UPDATE Students SET FullName = N'Trần Quốc Thắng' WHERE StudentId = 'SV2026104';
UPDATE Students SET FullName = N'Đặng Hải Trang' WHERE StudentId = 'SV2026105';
UPDATE Students SET FullName = N'Vũ Hoàng Tâm' WHERE StudentId = 'SV2026106';
UPDATE Students SET FullName = N'Đặng Thị Duyên' WHERE StudentId = 'SV2026107';
UPDATE Students SET FullName = N'Vũ Văn Tâm' WHERE StudentId = 'SV2026108';
UPDATE Students SET FullName = N'Hoàng Quốc Nam' WHERE StudentId = 'SV2026109';
UPDATE Students SET FullName = N'Vũ Tuấn Cường' WHERE StudentId = 'SV2026110';
GO

-- 5. Chen/Cap nhat danh muc Hoc phan chuan (IT3011, MI2020, IT3020, IT3080, IT2030, CS101, CS102, CS201)
IF NOT EXISTS (SELECT * FROM Courses WHERE CourseId = 'IT3011')
BEGIN
    INSERT INTO Courses (CourseId, CourseName, Credits, Department, Semester, LecturerUsername, LecturerName, LecturerEmail)
    VALUES ('IT3011', N'Cấu trúc dữ liệu & Giải thuật', 3, N'Khoa Công nghệ Thông tin', N'HK2 - 2024-2025', 'teacher1', N'TS. Trần Đức Minh', 'minh.td@university.edu.vn');
END
ELSE
BEGIN
    UPDATE Courses SET CourseName = N'Cấu trúc dữ liệu & Giải thuật', Department = N'Khoa Công nghệ Thông tin', LecturerName = N'TS. Trần Đức Minh' WHERE CourseId = 'IT3011';
END

IF NOT EXISTS (SELECT * FROM Courses WHERE CourseId = 'MI2020')
BEGIN
    INSERT INTO Courses (CourseId, CourseName, Credits, Department, Semester, LecturerUsername, LecturerName, LecturerEmail)
    VALUES ('MI2020', N'Xác suất thống kê & Ứng dụng', 3, N'Viện Toán ứng dụng', N'HK2 - 2024-2025', 'teacher2', N'ThS. Hoàng Thị Lan', 'lan.ht@university.edu.vn');
END

IF NOT EXISTS (SELECT * FROM Courses WHERE CourseId = 'IT3020')
BEGIN
    INSERT INTO Courses (CourseId, CourseName, Credits, Department, Semester, LecturerUsername, LecturerName, LecturerEmail)
    VALUES ('IT3020', N'Toán rời rạc & Đồ thị', 3, N'Khoa Công nghệ Thông tin', N'HK2 - 2024-2025', 'teacher1', N'TS. Trần Đức Minh', 'minh.td@university.edu.vn');
END

IF NOT EXISTS (SELECT * FROM Courses WHERE CourseId = 'IT3080')
BEGIN
    INSERT INTO Courses (CourseId, CourseName, Credits, Department, Semester, LecturerUsername, LecturerName, LecturerEmail)
    VALUES ('IT3080', N'Mạng máy tính căn bản', 3, N'Khoa Mạng & Truyền thông', N'HK2 - 2024-2025', 'teacher2', N'ThS. Hoàng Thị Lan', 'lan.ht@university.edu.vn');
END

IF NOT EXISTS (SELECT * FROM Courses WHERE CourseId = 'IT2030')
BEGIN
    INSERT INTO Courses (CourseId, CourseName, Credits, Department, Semester, LecturerUsername, LecturerName, LecturerEmail)
    VALUES ('IT2030', N'Lập trình hướng đối tượng (OOP)', 3, N'Khoa Công nghệ Thông tin', N'HK2 - 2024-2025', 'teacher1', N'TS. Trần Đức Minh', 'minh.td@university.edu.vn');
END

-- Cap nhat cac mon cu CS101, CS102, CS201 cho dung Unicode
UPDATE Courses SET CourseName = N'Nhập môn lập trình', Department = N'Khoa Công nghệ Thông tin', LecturerName = N'TS. Trần Đức Minh' WHERE CourseId = 'CS101';
UPDATE Courses SET CourseName = N'Kỹ thuật lập trình', Department = N'Khoa Công nghệ Thông tin', LecturerName = N'ThS. Hoàng Thị Lan' WHERE CourseId = 'CS102';
UPDATE Courses SET CourseName = N'Cấu trúc dữ liệu và Giải thuật', Department = N'Khoa Công nghệ Thông tin', LecturerName = N'TS. Trần Đức Minh' WHERE CourseId = 'CS201';
GO

-- 6. Chen Enrollments cho SV2026101 vao cac mon IT3011, MI2020, IT3020, IT3080, IT2030
IF NOT EXISTS (SELECT * FROM Enrollments WHERE StudentId = 'SV2026101' AND CourseId = 'IT3011')
    INSERT INTO Enrollments (EnrollmentId, StudentId, CourseId, Semester, EnrolledDate) VALUES ('ENR_SV2026101_IT3011', 'SV2026101', 'IT3011', 'HK2 - 2024-2025', '2026-09-01');

IF NOT EXISTS (SELECT * FROM Enrollments WHERE StudentId = 'SV2026101' AND CourseId = 'MI2020')
    INSERT INTO Enrollments (EnrollmentId, StudentId, CourseId, Semester, EnrolledDate) VALUES ('ENR_SV2026101_MI2020', 'SV2026101', 'MI2020', 'HK2 - 2024-2025', '2026-09-01');

IF NOT EXISTS (SELECT * FROM Enrollments WHERE StudentId = 'SV2026101' AND CourseId = 'IT3020')
    INSERT INTO Enrollments (EnrollmentId, StudentId, CourseId, Semester, EnrolledDate) VALUES ('ENR_SV2026101_IT3020', 'SV2026101', 'IT3020', 'HK2 - 2024-2025', '2026-09-01');

IF NOT EXISTS (SELECT * FROM Enrollments WHERE StudentId = 'SV2026101' AND CourseId = 'IT3080')
    INSERT INTO Enrollments (EnrollmentId, StudentId, CourseId, Semester, EnrolledDate) VALUES ('ENR_SV2026101_IT3080', 'SV2026101', 'IT3080', 'HK2 - 2024-2025', '2026-09-01');

IF NOT EXISTS (SELECT * FROM Enrollments WHERE StudentId = 'SV2026101' AND CourseId = 'IT2030')
    INSERT INTO Enrollments (EnrollmentId, StudentId, CourseId, Semester, EnrolledDate) VALUES ('ENR_SV2026101_IT2030', 'SV2026101', 'IT2030', 'HK2 - 2024-2025', '2026-09-01');
GO

-- 7. Chen/Cap nhat LearningRecords thuc te cho SV2026101
IF NOT EXISTS (SELECT * FROM LearningRecords WHERE StudentId = 'SV2026101' AND CourseId = 'IT3011')
BEGIN
    INSERT INTO LearningRecords (RecordId, StudentId, CourseId, TotalClicks, MeanClicks, ActiveDays, AvgScore, AssessmentsCompleted, AttendanceRate, AssignmentMissing, QuizScore, UpdatedAt, IsSimulated)
    VALUES ('REC_SV2026101_IT3011', 'SV2026101', 'IT3011', 182, 14.5, 12, 35.0, 2, 75.0, 1, 4.2, 'Tuần 11', 0);
END
ELSE
BEGIN
    UPDATE LearningRecords SET TotalClicks = 182, AttendanceRate = 75.0, QuizScore = 4.2, AssignmentMissing = 1, AvgScore = 35.0 WHERE StudentId = 'SV2026101' AND CourseId = 'IT3011';
END

IF NOT EXISTS (SELECT * FROM LearningRecords WHERE StudentId = 'SV2026101' AND CourseId = 'MI2020')
BEGIN
    INSERT INTO LearningRecords (RecordId, StudentId, CourseId, TotalClicks, MeanClicks, ActiveDays, AvgScore, AssessmentsCompleted, AttendanceRate, AssignmentMissing, QuizScore, UpdatedAt, IsSimulated)
    VALUES ('REC_SV2026101_MI2020', 'SV2026101', 'MI2020', 210, 18.2, 18, 55.0, 3, 85.0, 0, 5.8, 'Tuần 11', 0);
END

IF NOT EXISTS (SELECT * FROM LearningRecords WHERE StudentId = 'SV2026101' AND CourseId = 'IT3020')
BEGIN
    INSERT INTO LearningRecords (RecordId, StudentId, CourseId, TotalClicks, MeanClicks, ActiveDays, AvgScore, AssessmentsCompleted, AttendanceRate, AssignmentMissing, QuizScore, UpdatedAt, IsSimulated)
    VALUES ('REC_SV2026101_IT3020', 'SV2026101', 'IT3020', 250, 22.0, 20, 60.0, 3, 88.0, 0, 6.5, 'Tuần 11', 0);
END

IF NOT EXISTS (SELECT * FROM LearningRecords WHERE StudentId = 'SV2026101' AND CourseId = 'IT3080')
BEGIN
    INSERT INTO LearningRecords (RecordId, StudentId, CourseId, TotalClicks, MeanClicks, ActiveDays, AvgScore, AssessmentsCompleted, AttendanceRate, AssignmentMissing, QuizScore, UpdatedAt, IsSimulated)
    VALUES ('REC_SV2026101_IT3080', 'SV2026101', 'IT3080', 380, 32.0, 35, 75.0, 4, 95.0, 0, 8.0, 'Tuần 11', 0);
END

IF NOT EXISTS (SELECT * FROM LearningRecords WHERE StudentId = 'SV2026101' AND CourseId = 'IT2030')
BEGIN
    INSERT INTO LearningRecords (RecordId, StudentId, CourseId, TotalClicks, MeanClicks, ActiveDays, AvgScore, AssessmentsCompleted, AttendanceRate, AssignmentMissing, QuizScore, UpdatedAt, IsSimulated)
    VALUES ('REC_SV2026101_IT2030', 'SV2026101', 'IT2030', 420, 35.0, 40, 82.0, 4, 100.0, 0, 8.5, 'Tuần 11', 0);
END
GO

-- 8. Chen du lieu mau vao bang AdvisingLogs
IF NOT EXISTS (SELECT * FROM AdvisingLogs)
BEGIN
    INSERT INTO AdvisingLogs (StudentId, CourseId, LecturerUsername, ContactType, Notes, Status, CreatedAt)
    VALUES 
    ('SV2026101', 'IT3011', 'teacher1', N'Gặp trực tiếp', N'Em chia sẻ bị ốm vào tuần 8-9 nên chưa theo kịp phần cân bằng cây AVL. Đã đồng ý cho em nộp bù Lab 4 trước thứ 5 và xếp lịch phụ đạo cùng TA.', N'Đang hỗ trợ', DATEADD(day, -5, GETDATE())),
    ('SV2026102', 'IT3011', 'teacher1', N'Email nhắc nhở', N'Đã gửi cảnh báo trễ deadline Assignment 3. Sinh viên cam kết nộp bù trước thứ 5.', N'Đã phản hồi', DATEADD(day, -7, GETDATE())),
    ('SV2026104', 'IT3011', 'teacher1', N'Giới thiệu TA', N'Giới thiệu tham gia nhóm kèm thuật toán đệ quy tối thứ Bảy hàng tuần.', N'Đã hoàn thành', DATEADD(day, -12, GETDATE()));
END
GO

-- 9. Chen du lieu mau vao bang LmsImportBatches
IF NOT EXISTS (SELECT * FROM LmsImportBatches)
BEGIN
    INSERT INTO LmsImportBatches (FileName, UploadedBy, TotalRows, ValidRows, ErrorRows, Status, UploadedAt)
    VALUES
    (N'lms_clicks_week11.csv', 'admin', 1250, 1248, 2, N'Thành công', DATEADD(day, -1, GETDATE())),
    (N'midterm_scores_it3011.csv', 'admin', 68, 68, 0, N'Thành công', DATEADD(day, -8, GETDATE())),
    (N'attendance_october.xlsx', 'admin', 800, 795, 5, N'Có cảnh báo nhẹ', DATEADD(day, -15, GETDATE()));
END
GO

-- 10. Chen du lieu mau cho LearningPlans neu dang trong
IF NOT EXISTS (SELECT * FROM LearningPlans WHERE StudentId = 'SV2026101')
BEGIN
    INSERT INTO LearningPlans (PlanId, StudentId, CourseId, RiskLevel, Title, Summary, UrgentActionsJson, WeeklyMilestonesJson)
    VALUES (
        'PLAN_SV2026101_IT3011',
        'SV2026101',
        'IT3011',
        N'Cao',
        N'Lộ trình phục hồi học tập môn Cấu trúc dữ liệu & Giải thuật',
        N'Tập trung nộp bù Lab 4, ôn luyện cây AVL và tham gia phụ đạo cùng TA để kéo rủi ro rớt môn từ 78% về < 30%.',
        N'["Hoàn thành nộp Lab 4 trước Chủ Nhật", "Tham gia buổi phụ đạo Zoom tối thứ 7"]',
        N'["Tuần 11: Cây nhị phân và AVL", "Tuần 12: Đồ thị và duyệt DFS/BFS", "Tuần 13: Dijkstra & Ôn thi giữa kỳ"]'
    );
END
GO

PRINT 'UPGRADE AND SEED DATABASE COMPLETED SUCCESSFULLY!';
GO
