-- Seed realistic student courses and academic records
USE AcademicWarningDb;

-- 1. Xóa theo đúng thứ tự phụ thuộc khóa ngoại
DELETE FROM PlanProgress;
DELETE FROM LearningPlanItems;
DELETE FROM LearningPlans;
DELETE FROM RiskFactors;
DELETE FROM RiskAssessments;
DELETE FROM LearningRecords;
DELETE FROM Enrollments;

-- Lấy ID của các sinh viên
DECLARE @s1 INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2026101');
DECLARE @s2 INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2026102');
DECLARE @s3 INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2026103');
DECLARE @s4 INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2026104');
DECLARE @s5 INT = (SELECT StudentId FROM Students WHERE StudentCode = 'SV2026105');

-- Sinh viên 1: Nguyễn Văn An (Nguy cơ cao)
INSERT INTO Enrollments (StudentId, OfferingId, EnrollmentDate) VALUES
(@s1, 1, '2025-01-15'), -- IT3011: Cấu trúc dữ liệu
(@s1, 2, '2025-01-15'), -- MI2020: Xác suất thống kê
(@s1, 3, '2025-01-15'), -- IT3020: Toán rời rạc
(@s1, 4, '2025-01-15'); -- IT3080: Mạng máy tính

-- Sinh viên 2: Trần Thị Bình (Nguy cơ trung bình, cần cảnh báo MI2020)
INSERT INTO Enrollments (StudentId, OfferingId, EnrollmentDate) VALUES
(@s2, 1, '2025-01-15'), -- IT3011: Cấu trúc dữ liệu
(@s2, 2, '2025-01-15'), -- MI2020: Xác suất thống kê
(@s2, 3, '2025-01-15'), -- IT3020: Toán rời rạc
(@s2, 5, '2025-01-15'); -- IT2030: OOP

-- Sinh viên 3: Lê Hoàng Cường (An toàn, xuất sắc)
INSERT INTO Enrollments (StudentId, OfferingId, EnrollmentDate) VALUES
(@s3, 1, '2025-01-15'), -- IT3011
(@s3, 2, '2025-01-15'), -- MI2020
(@s3, 3, '2025-01-15'), -- IT3020
(@s3, 4, '2025-01-15'), -- IT3080
(@s3, 5, '2025-01-15'); -- IT2030

-- Sinh viên 4 & 5
INSERT INTO Enrollments (StudentId, OfferingId, EnrollmentDate) VALUES
(@s4, 1, '2025-01-15'),
(@s4, 2, '2025-01-15'),
(@s5, 1, '2025-01-15'),
(@s5, 4, '2025-01-15');

-- 2. Thêm LearningRecords cho từng sinh viên
-- S1: Nguyễn Văn An (IT3011 nguy cơ 88%, IT3020 nguy cơ 65%, MI2020 nguy cơ 42%, IT3080 18%)
DECLARE @e_s1_it3011 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s1 AND OfferingId = 1);
DECLARE @e_s1_mi2020 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s1 AND OfferingId = 2);
DECLARE @e_s1_it3020 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s1 AND OfferingId = 3);
DECLARE @e_s1_it3080 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s1 AND OfferingId = 4);

INSERT INTO LearningRecords (EnrollmentId, AttendanceRate, AbsenceCount, LateCount, ClassActivity, QuizAvg, AssignmentCompletion, LateSubmissionRate, MissingAssignment, LMSLoginCount, LMSActiveDays, InactiveDays, ResourceViewCount, VideoWatchTime, PracticeScore, MidtermScore, CurrentScore, RecordedAt)
VALUES 
(@e_s1_it3011, 65.0, 3, 2, 45.0, 4.2, 50.0, 0.4, 3, 22, 9, 14, 35, 120.0, 4.0, 3.5, 3.8, DATEADD(hour, -2, GETUTCDATE())),
(@e_s1_it3020, 72.0, 2, 1, 55.0, 5.0, 65.0, 0.25, 2, 35, 14, 8, 48, 180.0, 5.2, 4.8, 5.0, DATEADD(hour, -5, GETUTCDATE())),
(@e_s1_mi2020, 80.0, 1, 1, 70.0, 6.2, 75.0, 0.15, 1, 48, 20, 4, 62, 240.0, 6.0, 5.8, 6.0, DATEADD(day, -1, GETUTCDATE())),
(@e_s1_it3080, 92.0, 0, 1, 85.0, 7.8, 90.0, 0.05, 0, 65, 26, 2, 85, 320.0, 7.5, 7.5, 7.6, DATEADD(day, -2, GETUTCDATE()));

-- S2: Trần Thị Bình (MI2020 nguy cơ 62%, IT3011 nguy cơ 35%, IT3020 18%, IT2030 22%)
DECLARE @e_s2_it3011 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s2 AND OfferingId = 1);
DECLARE @e_s2_mi2020 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s2 AND OfferingId = 2);
DECLARE @e_s2_it3020 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s2 AND OfferingId = 3);
DECLARE @e_s2_it2030 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s2 AND OfferingId = 5);

INSERT INTO LearningRecords (EnrollmentId, AttendanceRate, AbsenceCount, LateCount, ClassActivity, QuizAvg, AssignmentCompletion, LateSubmissionRate, MissingAssignment, LMSLoginCount, LMSActiveDays, InactiveDays, ResourceViewCount, VideoWatchTime, PracticeScore, MidtermScore, CurrentScore, RecordedAt)
VALUES 
(@e_s2_mi2020, 74.0, 2, 2, 60.0, 5.4, 60.0, 0.3, 2, 36, 15, 7, 50, 190.0, 5.5, 5.2, 5.3, DATEADD(hour, -3, GETUTCDATE())),
(@e_s2_it3011, 86.0, 1, 0, 80.0, 7.2, 85.0, 0.1, 1, 58, 25, 3, 76, 280.0, 7.0, 6.8, 7.0, DATEADD(hour, -6, GETUTCDATE())),
(@e_s2_it3020, 94.0, 0, 1, 90.0, 8.4, 95.0, 0.0, 0, 80, 32, 1, 95, 360.0, 8.2, 8.0, 8.2, DATEADD(day, -1, GETUTCDATE())),
(@e_s2_it2030, 88.0, 1, 0, 82.0, 7.6, 88.0, 0.05, 0, 70, 28, 2, 82, 310.0, 7.5, 7.4, 7.5, DATEADD(day, -2, GETUTCDATE()));

-- S3: Lê Hoàng Cường (Tất cả an toàn: IT3011 4%, MI2020 5%, IT3020 3%, IT3080 6%, IT2030 2%)
DECLARE @e_s3_it3011 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s3 AND OfferingId = 1);
DECLARE @e_s3_mi2020 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s3 AND OfferingId = 2);
DECLARE @e_s3_it3020 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s3 AND OfferingId = 3);
DECLARE @e_s3_it3080 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s3 AND OfferingId = 4);
DECLARE @e_s3_it2030 INT = (SELECT EnrollmentId FROM Enrollments WHERE StudentId = @s3 AND OfferingId = 5);

INSERT INTO LearningRecords (EnrollmentId, AttendanceRate, AbsenceCount, LateCount, ClassActivity, QuizAvg, AssignmentCompletion, LateSubmissionRate, MissingAssignment, LMSLoginCount, LMSActiveDays, InactiveDays, ResourceViewCount, VideoWatchTime, PracticeScore, MidtermScore, CurrentScore, RecordedAt)
VALUES 
(@e_s3_it3011, 98.0, 0, 0, 98.0, 9.4, 100.0, 0.0, 0, 120, 45, 0, 140, 500.0, 9.5, 9.2, 9.3, DATEADD(hour, -1, GETUTCDATE())),
(@e_s3_mi2020, 96.0, 0, 0, 95.0, 9.0, 100.0, 0.0, 0, 105, 42, 0, 125, 460.0, 9.0, 8.8, 8.9, DATEADD(hour, -4, GETUTCDATE())),
(@e_s3_it3020, 100.0, 0, 0, 100.0, 9.8, 100.0, 0.0, 0, 130, 48, 0, 155, 540.0, 9.8, 9.6, 9.7, DATEADD(day, -1, GETUTCDATE())),
(@e_s3_it3080, 95.0, 0, 1, 92.0, 8.9, 95.0, 0.0, 0, 98, 40, 1, 115, 430.0, 8.8, 8.5, 8.7, DATEADD(day, -2, GETUTCDATE())),
(@e_s3_it2030, 99.0, 0, 0, 98.0, 9.6, 100.0, 0.0, 0, 125, 46, 0, 145, 510.0, 9.6, 9.5, 9.6, DATEADD(day, -3, GETUTCDATE()));

-- 3. Tạo RiskAssessments tương ứng
DECLARE @mvId INT = (SELECT TOP 1 ModelVersionId FROM ModelVersions WHERE IsActive = 1);
IF @mvId IS NULL SET @mvId = 1;

-- S1
INSERT INTO RiskAssessments (EnrollmentId, RecordId, ModelVersionId, RiskProbability, RiskLevel, AssessedAt, PredictionLabel)
VALUES
(@e_s1_it3011, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s1_it3011), @mvId, 0.885, N'Cao', DATEADD(hour, -2, GETUTCDATE()), N'NGUY CƠ CAO (CẢNH BÁO ĐỎ)'),
(@e_s1_it3020, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s1_it3020), @mvId, 0.650, N'Trung bình', DATEADD(hour, -5, GETUTCDATE()), N'NGUY CƠ TRUNG BÌNH (CẦN LƯU Ý)'),
(@e_s1_mi2020, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s1_mi2020), @mvId, 0.420, N'Trung bình', DATEADD(day, -1, GETUTCDATE()), N'THEO DÕI ĐỊNH KỲ'),
(@e_s1_it3080, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s1_it3080), @mvId, 0.180, N'Thấp', DATEADD(day, -2, GETUTCDATE()), N'AN TOÀN (TIẾN ĐỘ TỐT)');

-- S2
INSERT INTO RiskAssessments (EnrollmentId, RecordId, ModelVersionId, RiskProbability, RiskLevel, AssessedAt, PredictionLabel)
VALUES
(@e_s2_mi2020, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s2_mi2020), @mvId, 0.620, N'Trung bình', DATEADD(hour, -3, GETUTCDATE()), N'NGUY CƠ TRUNG BÌNH (CẦN LƯU Ý)'),
(@e_s2_it3011, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s2_it3011), @mvId, 0.350, N'Thấp', DATEADD(hour, -6, GETUTCDATE()), N'AN TOÀN (THEO DÕI)'),
(@e_s2_it3020, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s2_it3020), @mvId, 0.180, N'Thấp', DATEADD(day, -1, GETUTCDATE()), N'AN TOÀN (TIẾN ĐỘ TỐT)'),
(@e_s2_it2030, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s2_it2030), @mvId, 0.220, N'Thấp', DATEADD(day, -2, GETUTCDATE()), N'AN TOÀN (TIẾN ĐỘ TỐT)');

-- S3
INSERT INTO RiskAssessments (EnrollmentId, RecordId, ModelVersionId, RiskProbability, RiskLevel, AssessedAt, PredictionLabel)
VALUES
(@e_s3_it3011, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s3_it3011), @mvId, 0.045, N'Thấp', DATEADD(hour, -1, GETUTCDATE()), N'XUẤT SẮC (TIẾN ĐỘ TỐT)'),
(@e_s3_mi2020, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s3_mi2020), @mvId, 0.050, N'Thấp', DATEADD(hour, -4, GETUTCDATE()), N'XUẤT SẮC (TIẾN ĐỘ TỐT)'),
(@e_s3_it3020, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s3_it3020), @mvId, 0.035, N'Thấp', DATEADD(day, -1, GETUTCDATE()), N'XUẤT SẮC (TIẾN ĐỘ TỐT)'),
(@e_s3_it3080, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s3_it3080), @mvId, 0.060, N'Thấp', DATEADD(day, -2, GETUTCDATE()), N'XUẤT SẮC (TIẾN ĐỘ TỐT)'),
(@e_s3_it2030, (SELECT RecordId FROM LearningRecords WHERE EnrollmentId = @e_s3_it2030), @mvId, 0.025, N'Thấp', DATEADD(day, -3, GETUTCDATE()), N'XUẤT SẮC (TIẾN ĐỘ TỐT)');
