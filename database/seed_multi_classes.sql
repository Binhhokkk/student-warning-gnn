-- =====================================================================================
-- NÂNG CẤP DỮ LIỆU: MỘT HỌC PHẦN CÓ NHIỀU LỚP (VD: 23CT111, 23CT112, 23CT113)
-- =====================================================================================


-- 1. Thêm các lớp mới nếu chưa có
IF NOT EXISTS (SELECT 1 FROM Classes WHERE ClassCode = '23CT111')
BEGIN
    INSERT INTO Classes (ClassCode, ClassName, Cohort) VALUES ('23CT111', N'Lớp 23CT111 - CNTT Khóa 23', 2023);
END

IF NOT EXISTS (SELECT 1 FROM Classes WHERE ClassCode = '23CT112')
BEGIN
    INSERT INTO Classes (ClassCode, ClassName, Cohort) VALUES ('23CT112', N'Lớp 23CT112 - CNTT Khóa 23', 2023);
END

IF NOT EXISTS (SELECT 1 FROM Classes WHERE ClassCode = '23CT113')
BEGIN
    INSERT INTO Classes (ClassCode, ClassName, Cohort) VALUES ('23CT113', N'Lớp 23CT113 - CNTT Khóa 23', 2023);
END

-- Đảm bảo sinh viên mẫu
DECLARE @pwdHash NVARCHAR(255) = N'$2a$12$Nq9v7EbdYs.wVd5o8M6fzeo3vK6vQ5FfD/kE51m10tCg13zFz6lKu'; -- BCrypt hash mẫu

IF NOT EXISTS (SELECT 1 FROM Users WHERE Username = 'sv2023111')
BEGIN
    INSERT INTO Users (Username, PasswordHash, FullName, Email, IsActive) 
    VALUES ('sv2023111', @pwdHash, N'Phạm Minh Tuấn', 'tuan.pm@student.edu.vn', 1);
    DECLARE @u_tuan INT = SCOPE_IDENTITY();
    INSERT INTO UserRoles (UserId, RoleId) VALUES (@u_tuan, 3);
    INSERT INTO Students (UserId, StudentCode, Major, Cohort) VALUES (@u_tuan, 'SV2023111', N'Công nghệ Thông tin', 2023);
END

IF NOT EXISTS (SELECT 1 FROM Users WHERE Username = 'sv2023112')
BEGIN
    INSERT INTO Users (Username, PasswordHash, FullName, Email, IsActive) 
    VALUES ('sv2023112', @pwdHash, N'Vũ Thị Mai', 'mai.vt@student.edu.vn', 1);
    DECLARE @u_mai INT = SCOPE_IDENTITY();
    INSERT INTO UserRoles (UserId, RoleId) VALUES (@u_mai, 3);
    INSERT INTO Students (UserId, StudentCode, Major, Cohort) VALUES (@u_mai, 'SV2023112', N'Khoa học Máy tính', 2023);
END

IF NOT EXISTS (SELECT 1 FROM Users WHERE Username = 'sv2023113')
BEGIN
    INSERT INTO Users (Username, PasswordHash, FullName, Email, IsActive) 
    VALUES ('sv2023113', @pwdHash, N'Lê Quốc Bảo', 'bao.lq@student.edu.vn', 1);
    DECLARE @u_bao INT = SCOPE_IDENTITY();
    INSERT INTO UserRoles (UserId, RoleId) VALUES (@u_bao, 3);
    INSERT INTO Students (UserId, StudentCode, Major, Cohort) VALUES (@u_bao, 'SV2023113', N'Kỹ thuật Phần mềm', 2023);
END

-- 2. Thêm CourseOfferings cho học phần IT3011 (Cấu trúc dữ liệu & Giải thuật) và các môn khác
DECLARE @c_it3011 INT = (SELECT CourseId FROM Courses WHERE CourseCode = 'IT3011');
DECLARE @c_mi2020 INT = (SELECT CourseId FROM Courses WHERE CourseCode = 'MI2020');
DECLARE @c_it2030 INT = (SELECT CourseId FROM Courses WHERE CourseCode = 'IT2030');

DECLARE @cls_111 INT = (SELECT ClassId FROM Classes WHERE ClassCode = '23CT111');
DECLARE @cls_112 INT = (SELECT ClassId FROM Classes WHERE ClassCode = '23CT112');
DECLARE @cls_113 INT = (SELECT ClassId FROM Classes WHERE ClassCode = '23CT113');

DECLARE @gv_minh INT = (SELECT TeacherId FROM Teachers WHERE TeacherCode = 'GV001');

-- IT3011 mở cho 23CT111
IF NOT EXISTS (SELECT 1 FROM CourseOfferings WHERE CourseId = @c_it3011 AND ClassId = @cls_111)
BEGIN
    INSERT INTO CourseOfferings (CourseId, ClassId, TeacherId, Semester, AcademicYear)
    VALUES (@c_it3011, @cls_111, @gv_minh, N'Học kỳ 2', '2024-2025');
END

-- IT3011 mở cho 23CT112
IF NOT EXISTS (SELECT 1 FROM CourseOfferings WHERE CourseId = @c_it3011 AND ClassId = @cls_112)
BEGIN
    INSERT INTO CourseOfferings (CourseId, ClassId, TeacherId, Semester, AcademicYear)
    VALUES (@c_it3011, @cls_112, @gv_minh, N'Học kỳ 2', '2024-2025');
END

-- IT3011 mở cho 23CT113
IF NOT EXISTS (SELECT 1 FROM CourseOfferings WHERE CourseId = @c_it3011 AND ClassId = @cls_113)
BEGIN
    INSERT INTO CourseOfferings (CourseId, ClassId, TeacherId, Semester, AcademicYear)
    VALUES (@c_it3011, @cls_113, @gv_minh, N'Học kỳ 2', '2024-2025');
END

-- MI2020 mở cho 23CT111 & 23CT112
IF NOT EXISTS (SELECT 1 FROM CourseOfferings WHERE CourseId = @c_mi2020 AND ClassId = @cls_111)
BEGIN
    INSERT INTO CourseOfferings (CourseId, ClassId, TeacherId, Semester, AcademicYear)
    VALUES (@c_mi2020, @cls_111, @gv_minh, N'Học kỳ 2', '2024-2025');
END

-- 3. Gán sinh viên vào các lớp học phần tương ứng
DECLARE @off_it3011_111 INT = (SELECT OfferingId FROM CourseOfferings WHERE CourseId = @c_it3011 AND ClassId = @cls_111);
DECLARE @off_it3011_112 INT = (SELECT OfferingId FROM CourseOfferings WHERE CourseId = @c_it3011 AND ClassId = @cls_112);
DECLARE @off_it3011_113 INT = (SELECT OfferingId FROM CourseOfferings WHERE CourseId = @c_it3011 AND ClassId = @cls_113);

DECLARE @st_an INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2026101');
DECLARE @st_binh INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2026102');
DECLARE @st_cuong INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2026103');
DECLARE @st_tuan INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2023111');
DECLARE @st_mai INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2023112');
DECLARE @st_bao INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2023113');

-- Lớp 23CT111: An & Tuấn
IF NOT EXISTS (SELECT 1 FROM Enrollments WHERE StudentId = @st_tuan AND OfferingId = @off_it3011_111)
BEGIN
    INSERT INTO Enrollments (StudentId, OfferingId, EnrollmentDate) VALUES (@st_tuan, @off_it3011_111, '2025-01-15');
    DECLARE @e_tuan INT = SCOPE_IDENTITY();
    INSERT INTO LearningRecords (EnrollmentId, AttendanceRate, AbsenceCount, LateCount, ClassActivity, QuizAvg, AssignmentCompletion, LateSubmissionRate, MissingAssignment, LMSLoginCount, LMSActiveDays, InactiveDays, ResourceViewCount, VideoWatchTime, PracticeScore, MidtermScore, CurrentScore, RecordedAt)
    VALUES (@e_tuan, 70.0, 3, 1, 50.0, 5.0, 60.0, 0.2, 2, 28, 12, 10, 40, 150.0, 5.0, 4.5, 4.8, GETUTCDATE());
END

-- Lớp 23CT112: Bình & Mai
IF NOT EXISTS (SELECT 1 FROM Enrollments WHERE StudentId = @st_binh AND OfferingId = @off_it3011_112)
BEGIN
    INSERT INTO Enrollments (StudentId, OfferingId, EnrollmentDate) VALUES (@st_binh, @off_it3011_112, '2025-01-15');
    DECLARE @e_binh_112 INT = SCOPE_IDENTITY();
    INSERT INTO LearningRecords (EnrollmentId, AttendanceRate, AbsenceCount, LateCount, ClassActivity, QuizAvg, AssignmentCompletion, LateSubmissionRate, MissingAssignment, LMSLoginCount, LMSActiveDays, InactiveDays, ResourceViewCount, VideoWatchTime, PracticeScore, MidtermScore, CurrentScore, RecordedAt)
    VALUES (@e_binh_112, 85.0, 1, 0, 75.0, 7.0, 80.0, 0.1, 1, 50, 22, 4, 70, 250.0, 6.8, 6.5, 6.7, GETUTCDATE());
END

IF NOT EXISTS (SELECT 1 FROM Enrollments WHERE StudentId = @st_mai AND OfferingId = @off_it3011_112)
BEGIN
    INSERT INTO Enrollments (StudentId, OfferingId, EnrollmentDate) VALUES (@st_mai, @off_it3011_112, '2025-01-15');
    DECLARE @e_mai INT = SCOPE_IDENTITY();
    INSERT INTO LearningRecords (EnrollmentId, AttendanceRate, AbsenceCount, LateCount, ClassActivity, QuizAvg, AssignmentCompletion, LateSubmissionRate, MissingAssignment, LMSLoginCount, LMSActiveDays, InactiveDays, ResourceViewCount, VideoWatchTime, PracticeScore, MidtermScore, CurrentScore, RecordedAt)
    VALUES (@e_mai, 60.0, 4, 2, 40.0, 3.8, 45.0, 0.4, 3, 15, 7, 18, 20, 80.0, 4.0, 3.2, 3.5, GETUTCDATE());
END

-- Lớp 23CT113: Cường & Bảo
IF NOT EXISTS (SELECT 1 FROM Enrollments WHERE StudentId = @st_cuong AND OfferingId = @off_it3011_113)
BEGIN
    INSERT INTO Enrollments (StudentId, OfferingId, EnrollmentDate) VALUES (@st_cuong, @off_it3011_113, '2025-01-15');
    DECLARE @e_cuong_113 INT = SCOPE_IDENTITY();
    INSERT INTO LearningRecords (EnrollmentId, AttendanceRate, AbsenceCount, LateCount, ClassActivity, QuizAvg, AssignmentCompletion, LateSubmissionRate, MissingAssignment, LMSLoginCount, LMSActiveDays, InactiveDays, ResourceViewCount, VideoWatchTime, PracticeScore, MidtermScore, CurrentScore, RecordedAt)
    VALUES (@e_cuong_113, 95.0, 0, 0, 90.0, 8.8, 95.0, 0.0, 0, 85, 30, 1, 110, 400.0, 8.5, 8.8, 8.7, GETUTCDATE());
END

IF NOT EXISTS (SELECT 1 FROM Enrollments WHERE StudentId = @st_bao AND OfferingId = @off_it3011_113)
BEGIN
    INSERT INTO Enrollments (StudentId, OfferingId, EnrollmentDate) VALUES (@st_bao, @off_it3011_113, '2025-01-15');
    DECLARE @e_bao INT = SCOPE_IDENTITY();
    INSERT INTO LearningRecords (EnrollmentId, AttendanceRate, AbsenceCount, LateCount, ClassActivity, QuizAvg, AssignmentCompletion, LateSubmissionRate, MissingAssignment, LMSLoginCount, LMSActiveDays, InactiveDays, ResourceViewCount, VideoWatchTime, PracticeScore, MidtermScore, CurrentScore, RecordedAt)
    VALUES (@e_bao, 92.0, 1, 0, 85.0, 8.0, 90.0, 0.05, 0, 75, 28, 2, 95, 350.0, 8.0, 7.8, 7.9, GETUTCDATE());
END

