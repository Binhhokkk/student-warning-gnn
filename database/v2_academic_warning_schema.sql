-- =====================================================================================
-- DATABASE INITIALIZATION & MIGRATION SCRIPT: AcademicWarningDb (V2 FULL SCHEMA)
-- Quản lý tài khoản, Quản lý môn học, Dữ liệu AI, Kết quả dự đoán, Lộ trình học tập & Hỗ trợ
-- =====================================================================================

USE master;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'AcademicWarningDb')
BEGIN
    CREATE DATABASE AcademicWarningDb COLLATE Vietnamese_CI_AS;
    PRINT N'Created database AcademicWarningDb successfully.';
END
GO

USE AcademicWarningDb;
GO

-- =====================================================================================
-- 0. XÓA CÁC RÀNG BUỘC KHÓA NGOẠI VÀ BẢNG CŨ THEO THỨ TỰ (NẾU CẦN REBUILD)
-- =====================================================================================
DECLARE @sql NVARCHAR(MAX) = N'';
SELECT @sql += N'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(parent_object_id)) + '.' + QUOTENAME(OBJECT_NAME(parent_object_id)) + 
               N' DROP CONSTRAINT ' + QUOTENAME(name) + N';' + CHAR(13)
FROM sys.foreign_keys;
EXEC sp_executesql @sql;

-- Drop bảng theo thứ tự
DROP TABLE IF EXISTS SupportRecords;
DROP TABLE IF EXISTS AdvisingLogs;
DROP TABLE IF EXISTS DataImportLogs;
DROP TABLE IF EXISTS LmsImportBatches;
DROP TABLE IF EXISTS Notifications;
DROP TABLE IF EXISTS PlanProgress;
DROP TABLE IF EXISTS LearningPlanItems;
DROP TABLE IF EXISTS LearningPlans;
DROP TABLE IF EXISTS LearningResources;
DROP TABLE IF EXISTS RiskFactors;
DROP TABLE IF EXISTS RiskAssessments;
DROP TABLE IF EXISTS ModelVersions;
DROP TABLE IF EXISTS LearningRecords;
DROP TABLE IF EXISTS Enrollments;
DROP TABLE IF EXISTS CourseOfferings;
DROP TABLE IF EXISTS Classes;
DROP TABLE IF EXISTS Courses;
DROP TABLE IF EXISTS Teachers;
DROP TABLE IF EXISTS Students;
DROP TABLE IF EXISTS UserRoles;
DROP TABLE IF EXISTS Roles;
DROP TABLE IF EXISTS Users;
GO

-- =====================================================================================
-- NHÓM A — QUẢN LÝ TÀI KHOẢN (ACCOUNT MANAGEMENT)
-- =====================================================================================

-- 1. Bảng Users (Tài khoản người dùng)
CREATE TABLE Users (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    Username NVARCHAR(50) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    FullName NVARCHAR(100) NOT NULL,
    Email NVARCHAR(100) NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 2. Bảng Roles (Vai trò)
CREATE TABLE Roles (
    RoleId INT PRIMARY KEY,
    RoleName NVARCHAR(30) NOT NULL UNIQUE
);
GO

-- 3. Bảng UserRoles (Gán vai trò - Quan hệ N-N)
CREATE TABLE UserRoles (
    UserId INT NOT NULL,
    RoleId INT NOT NULL,
    PRIMARY KEY (UserId, RoleId),
    CONSTRAINT FK_UserRoles_Users FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE CASCADE,
    CONSTRAINT FK_UserRoles_Roles FOREIGN KEY (RoleId) REFERENCES Roles(RoleId) ON DELETE CASCADE
);
GO

-- 4. Bảng Students (Thông tin sinh viên)
CREATE TABLE Students (
    StudentId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL UNIQUE,
    StudentCode VARCHAR(20) NOT NULL UNIQUE,
    Major NVARCHAR(100) NOT NULL,
    Cohort INT NOT NULL,
    CONSTRAINT FK_Students_Users FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE CASCADE
);
GO

-- 5. Bảng Teachers (Thông tin giảng viên)
CREATE TABLE Teachers (
    TeacherId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL UNIQUE,
    TeacherCode VARCHAR(20) NOT NULL UNIQUE,
    Department NVARCHAR(100) NOT NULL,
    CONSTRAINT FK_Teachers_Users FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE CASCADE
);
GO

-- =====================================================================================
-- NHÓM B — QUẢN LÝ MÔN HỌC VÀ ĐĂNG KÝ HỌC (COURSES & ENROLLMENTS)
-- =====================================================================================

-- 6. Bảng Courses (Danh sách môn học)
CREATE TABLE Courses (
    CourseId INT IDENTITY(1,1) PRIMARY KEY,
    CourseCode VARCHAR(20) NOT NULL UNIQUE,
    CourseName NVARCHAR(150) NOT NULL,
    Credits INT NOT NULL DEFAULT 3,
    Description NVARCHAR(MAX) NULL
);
GO

-- 7. Bảng Classes (Lớp học hành chính / niên khóa)
CREATE TABLE Classes (
    ClassId INT IDENTITY(1,1) PRIMARY KEY,
    ClassCode VARCHAR(30) NOT NULL UNIQUE,
    ClassName NVARCHAR(100) NOT NULL,
    Cohort INT NOT NULL
);
GO

-- 8. Bảng CourseOfferings (Đợt mở môn học theo kỳ/lớp)
CREATE TABLE CourseOfferings (
    OfferingId INT IDENTITY(1,1) PRIMARY KEY,
    CourseId INT NOT NULL,
    ClassId INT NOT NULL,
    TeacherId INT NOT NULL,
    Semester NVARCHAR(20) NOT NULL,
    AcademicYear VARCHAR(9) NOT NULL,
    CONSTRAINT FK_CourseOfferings_Courses FOREIGN KEY (CourseId) REFERENCES Courses(CourseId),
    CONSTRAINT FK_CourseOfferings_Classes FOREIGN KEY (ClassId) REFERENCES Classes(ClassId),
    CONSTRAINT FK_CourseOfferings_Teachers FOREIGN KEY (TeacherId) REFERENCES Teachers(TeacherId)
);
GO

-- 9. Bảng Enrollments (Sinh viên đăng ký học phần)
CREATE TABLE Enrollments (
    EnrollmentId INT IDENTITY(1,1) PRIMARY KEY,
    StudentId INT NOT NULL,
    OfferingId INT NOT NULL,
    EnrollmentDate DATE NOT NULL DEFAULT CAST(SYSUTCDATETIME() AS DATE),
    FinalScore DECIMAL(5,2) NULL,
    Result VARCHAR(20) NULL, -- 'Pass', 'Fail', 'InProgress'
    CONSTRAINT FK_Enrollments_Students FOREIGN KEY (StudentId) REFERENCES Students(StudentId),
    CONSTRAINT FK_Enrollments_Offerings FOREIGN KEY (OfferingId) REFERENCES CourseOfferings(OfferingId),
    CONSTRAINT UQ_Student_Offering UNIQUE(StudentId, OfferingId)
);
GO

-- =====================================================================================
-- NHÓM C — DỮ LIỆU ĐẦU VÀO MÔ HÌNH AI (LEARNING RECORDS / LMS FEATURES)
-- =====================================================================================

-- 10. Bảng LearningRecords (Dữ liệu học tập theo từng lần ghi nhận / snapshot)
CREATE TABLE LearningRecords (
    RecordId BIGINT IDENTITY(1,1) PRIMARY KEY,
    EnrollmentId INT NOT NULL,
    RecordedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    AttendanceRate FLOAT NOT NULL DEFAULT 100.0,
    AbsenceCount INT NOT NULL DEFAULT 0,
    LateCount INT NOT NULL DEFAULT 0,
    ClassActivity FLOAT NOT NULL DEFAULT 0.0,
    QuizAvg FLOAT NOT NULL DEFAULT 0.0,
    AssignmentCompletion FLOAT NOT NULL DEFAULT 100.0,
    LateSubmissionRate FLOAT NOT NULL DEFAULT 0.0,
    MissingAssignment INT NOT NULL DEFAULT 0,
    LMSLoginCount INT NOT NULL DEFAULT 0,
    LMSActiveDays INT NOT NULL DEFAULT 0,
    InactiveDays INT NOT NULL DEFAULT 0,
    ResourceViewCount INT NOT NULL DEFAULT 0,
    VideoWatchTime FLOAT NOT NULL DEFAULT 0.0,
    PracticeScore FLOAT NOT NULL DEFAULT 0.0,
    MidtermScore FLOAT NULL,
    CurrentScore FLOAT NULL,
    ProgrammingScore FLOAT NULL,
    LearningProgress FLOAT NOT NULL DEFAULT 0.0,
    ScoreTrend FLOAT NULL,
    ActivityTrend FLOAT NULL,
    CONSTRAINT FK_LearningRecords_Enrollments FOREIGN KEY (EnrollmentId) REFERENCES Enrollments(EnrollmentId) ON DELETE CASCADE
);
GO

-- Index tăng tốc truy vấn mốc snapshot học tập
CREATE INDEX IX_LearningRecords_Enrollment_RecordedAt ON LearningRecords(EnrollmentId, RecordedAt DESC);
GO

-- =====================================================================================
-- NHÓM D — LƯU KẾT QUẢ DỰ ĐOÁN VÀ CẢNH BÁO (MLOPS & PREDICTIONS)
-- =====================================================================================

-- 11. Bảng ModelVersions (Phiên bản mô hình AI)
CREATE TABLE ModelVersions (
    ModelVersionId INT IDENTITY(1,1) PRIMARY KEY,
    ModelName NVARCHAR(100) NOT NULL,
    Version VARCHAR(30) NOT NULL,
    ModelPath NVARCHAR(255) NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    IsActive BIT NOT NULL DEFAULT 1
);
GO

-- 12. Bảng RiskAssessments (Kết quả dự đoán nguy cơ)
CREATE TABLE RiskAssessments (
    AssessmentId BIGINT IDENTITY(1,1) PRIMARY KEY,
    EnrollmentId INT NOT NULL,
    RecordId BIGINT NOT NULL,
    ModelVersionId INT NOT NULL,
    RiskProbability FLOAT NOT NULL, -- Xác suất dự đoán trượt/nguy cơ (0.0 -> 1.0)
    RiskLevel VARCHAR(20) NOT NULL, -- 'Low', 'Medium', 'High'
    AssessedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    PredictionLabel VARCHAR(20) NULL,
    CONSTRAINT FK_RiskAssessments_Enrollments FOREIGN KEY (EnrollmentId) REFERENCES Enrollments(EnrollmentId),
    CONSTRAINT FK_RiskAssessments_Records FOREIGN KEY (RecordId) REFERENCES LearningRecords(RecordId),
    CONSTRAINT FK_RiskAssessments_ModelVersions FOREIGN KEY (ModelVersionId) REFERENCES ModelVersions(ModelVersionId)
);
GO

-- 13. Bảng RiskFactors (Nguyên nhân cảnh báo & Giải thích XAI / SHAP values)
CREATE TABLE RiskFactors (
    RiskFactorId BIGINT IDENTITY(1,1) PRIMARY KEY,
    AssessmentId BIGINT NOT NULL,
    FeatureName NVARCHAR(100) NOT NULL,
    FeatureValue FLOAT NULL,
    Explanation NVARCHAR(500) NOT NULL,
    ContributionScore FLOAT NULL, -- Mức độ đóng góp SHAP (dương: tăng rủi ro, âm: giảm rủi ro)
    CONSTRAINT FK_RiskFactors_Assessments FOREIGN KEY (AssessmentId) REFERENCES RiskAssessments(AssessmentId) ON DELETE CASCADE
);
GO

CREATE INDEX IX_RiskFactors_AssessmentId ON RiskFactors(AssessmentId);
GO

-- =====================================================================================
-- NHÓM E — LỘ TRÌNH HỌC TẬP CÁ NHÂN HÓA (LEARNING PATHWAY)
-- =====================================================================================

-- 14. Bảng LearningResources (Kho tài liệu và học liệu số)
CREATE TABLE LearningResources (
    ResourceId INT IDENTITY(1,1) PRIMARY KEY,
    CourseId INT NOT NULL,
    Title NVARCHAR(200) NOT NULL,
    ResourceType NVARCHAR(30) NOT NULL, -- 'Video', 'Reading', 'Quiz', 'Exercise', 'Lab'
    ResourceUrl NVARCHAR(500) NOT NULL,
    Topic NVARCHAR(100) NOT NULL,
    Difficulty INT NOT NULL DEFAULT 1, -- 1: Cơ bản, 2: Trung bình, 3: Nâng cao
    CONSTRAINT FK_LearningResources_Courses FOREIGN KEY (CourseId) REFERENCES Courses(CourseId)
);
GO

-- 15. Bảng LearningPlans (Lộ trình học can thiệp)
CREATE TABLE LearningPlans (
    PlanId BIGINT IDENTITY(1,1) PRIMARY KEY,
    EnrollmentId INT NOT NULL,
    AssessmentId BIGINT NOT NULL,
    PlanName NVARCHAR(200) NOT NULL,
    StartDate DATE NOT NULL DEFAULT CAST(SYSUTCDATETIME() AS DATE),
    EndDate DATE NOT NULL,
    Status VARCHAR(20) NOT NULL DEFAULT 'Active', -- 'Active', 'Completed', 'Cancelled'
    CONSTRAINT FK_LearningPlans_Enrollments FOREIGN KEY (EnrollmentId) REFERENCES Enrollments(EnrollmentId),
    CONSTRAINT FK_LearningPlans_Assessments FOREIGN KEY (AssessmentId) REFERENCES RiskAssessments(AssessmentId)
);
GO

-- 16. Bảng LearningPlanItems (Từng nhiệm vụ học tập cụ thể trong lộ trình)
CREATE TABLE LearningPlanItems (
    PlanItemId BIGINT IDENTITY(1,1) PRIMARY KEY,
    PlanId BIGINT NOT NULL,
    ResourceId INT NULL,
    Title NVARCHAR(200) NOT NULL,
    Description NVARCHAR(500) NOT NULL,
    DueDate DATE NOT NULL,
    Priority INT NOT NULL DEFAULT 1, -- 1: Bình thường, 2: Quan trọng, 3: Khẩn cấp (24-48h)
    Status VARCHAR(20) NOT NULL DEFAULT 'Pending', -- 'Pending', 'InProgress', 'Completed'
    CONSTRAINT FK_LearningPlanItems_Plans FOREIGN KEY (PlanId) REFERENCES LearningPlans(PlanId) ON DELETE CASCADE,
    CONSTRAINT FK_LearningPlanItems_Resources FOREIGN KEY (ResourceId) REFERENCES LearningResources(ResourceId)
);
GO

-- 17. Bảng PlanProgress (Nhật ký tiến độ thực hiện của sinh viên)
CREATE TABLE PlanProgress (
    ProgressId BIGINT IDENTITY(1,1) PRIMARY KEY,
    PlanItemId BIGINT NOT NULL,
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    Status VARCHAR(20) NOT NULL DEFAULT 'Completed',
    Note NVARCHAR(500) NULL,
    CONSTRAINT FK_PlanProgress_PlanItems FOREIGN KEY (PlanItemId) REFERENCES LearningPlanItems(PlanItemId) ON DELETE CASCADE
);
GO

-- =====================================================================================
-- NHÓM F — HỖ TRỢ VÀ QUẢN TRỊ (NOTIFICATIONS, AUDIT & ADVISING)
-- =====================================================================================

-- 18. Bảng Notifications (Thông báo cảnh báo gửi người dùng)
CREATE TABLE Notifications (
    NotificationId BIGINT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL,
    Title NVARCHAR(200) NOT NULL,
    Message NVARCHAR(1000) NOT NULL,
    Type VARCHAR(30) NOT NULL DEFAULT 'Warning', -- 'Warning', 'TaskReminder', 'System'
    IsRead BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Notifications_Users FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE CASCADE
);
GO

CREATE INDEX IX_Notifications_UserId ON Notifications(UserId, IsRead, CreatedAt DESC);
GO

-- 19. Bảng DataImportLogs (Lịch sử nhập file CSV/Excel từ LMS)
CREATE TABLE DataImportLogs (
    ImportId INT IDENTITY(1,1) PRIMARY KEY,
    FileName NVARCHAR(255) NOT NULL,
    UploadedBy INT NOT NULL,
    TotalRows INT NOT NULL,
    ValidRows INT NOT NULL,
    ErrorRows INT NOT NULL,
    Status VARCHAR(30) NOT NULL DEFAULT 'Success', -- 'Success', 'Failed', 'Partial'
    ErrorMessage NVARCHAR(MAX) NULL,
    ImportedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_DataImportLogs_Users FOREIGN KEY (UploadedBy) REFERENCES Users(UserId)
);
GO

-- 20. Bảng SupportRecords (Sổ tay tư vấn & hỗ trợ của Giảng viên)
CREATE TABLE SupportRecords (
    SupportId BIGINT IDENTITY(1,1) PRIMARY KEY,
    StudentId INT NOT NULL,
    TeacherId INT NOT NULL,
    OfferingId INT NULL,
    SupportDate DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    ContactType NVARCHAR(50) NOT NULL, -- 'Gặp trực tiếp', 'Email', 'Họp trực tuyến Teams/Zoom'
    Content NVARCHAR(1000) NOT NULL,
    ActionPlan NVARCHAR(1000) NULL,
    Status NVARCHAR(50) NOT NULL DEFAULT N'Đang theo dõi', -- 'Đang theo dõi', 'Đã cải thiện', 'Đã đóng'
    CONSTRAINT FK_SupportRecords_Students FOREIGN KEY (StudentId) REFERENCES Students(StudentId),
    CONSTRAINT FK_SupportRecords_Teachers FOREIGN KEY (TeacherId) REFERENCES Teachers(TeacherId),
    CONSTRAINT FK_SupportRecords_Offerings FOREIGN KEY (OfferingId) REFERENCES CourseOfferings(OfferingId)
);
GO

-- =====================================================================================
-- SEED DATA CHUẨN ĐỂ TEST ĐẦY ĐỦ 20 BẢNG
-- Mật khẩu mẫu: 123456 (SHA-256: 8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92)
-- =====================================================================================

-- 1. Roles
INSERT INTO Roles (RoleId, RoleName) VALUES 
(1, N'Admin'),
(2, N'Teacher'),
(3, N'Student');
GO

-- 2. Users
INSERT INTO Users (Username, PasswordHash, FullName, Email, IsActive) VALUES 
(N'admin', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ban Quản Trị Hệ Thống', N'admin@university.edu.vn', 1),
(N'teacher1', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'TS. Trần Đức Minh', N'minh.td@university.edu.vn', 1),
(N'teacher2', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'ThS. Hoàng Thị Lan', N'lan.ht@university.edu.vn', 1),
(N'teacher3', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'TS. Nguyễn Thanh Sơn', N'son.nt@university.edu.vn', 1),
(N'sv2026101', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Nguyễn Văn An', N'sv2026101@student.edu.vn', 1),
(N'sv2026102', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Trần Thị Bình', N'sv2026102@student.edu.vn', 1),
(N'sv2026103', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Lê Hoàng Cường', N'sv2026103@student.edu.vn', 1),
(N'sv2026104', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Trần Quốc Thắng', N'sv2026104@student.edu.vn', 1),
(N'sv2026105', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Đặng Hải Trang', N'sv2026105@student.edu.vn', 1);
GO

-- 3. UserRoles
INSERT INTO UserRoles (UserId, RoleId) VALUES 
(1, 1), -- admin -> Admin
(2, 2), -- teacher1 -> Teacher
(3, 2), -- teacher2 -> Teacher
(4, 2), -- teacher3 -> Teacher
(5, 3), -- sv2026101 -> Student
(6, 3), -- sv2026102 -> Student
(7, 3), -- sv2026103 -> Student
(8, 3), -- sv2026104 -> Student
(9, 3); -- sv2026105 -> Student
GO

-- 4. Teachers
INSERT INTO Teachers (UserId, TeacherCode, Department) VALUES 
(2, 'GV001', N'Khoa Công nghệ Thông tin'),
(3, 'GV002', N'Viện Toán ứng dụng'),
(4, 'GV003', N'Khoa Mạng & Truyền thông');
GO

-- 5. Students
INSERT INTO Students (UserId, StudentCode, Major, Cohort) VALUES 
(5, 'SV2026101', N'Kỹ thuật Phần mềm', 2026),
(6, 'SV2026102', N'Khoa học Máy tính', 2026),
(7, 'SV2026103', N'Hệ thống Thông tin', 2026),
(8, 'SV2026104', N'Kỹ thuật Phần mềm', 2026),
(9, 'SV2026105', N'An toàn Thông tin', 2026);
GO

-- 6. Courses
INSERT INTO Courses (CourseCode, CourseName, Credits, Description) VALUES 
('IT3011', N'Cấu trúc dữ liệu & Giải thuật', 3, N'Môn học trang bị kiến thức về mảng, danh sách liên kết, cây, đồ thị và các thuật toán sắp xếp, tìm kiếm.'),
('MI2020', N'Xác suất thống kê & Ứng dụng', 3, N'Lý thuyết xác suất, biến ngẫu nhiên, ước lượng và kiểm định giả thuyết.'),
('IT3020', N'Toán rời rạc & Đồ thị', 3, N'Logic mệnh đề, tập hợp, đại số Boole, lý thuyết đồ thị và ứng dụng.'),
('IT3080', N'Mạng máy tính căn bản', 3, N'Kiến trúc mạng máy tính, mô hình OSI/TCP-IP, định tuyến và an ninh mạng.'),
('IT2030', N'Lập trình hướng đối tượng (OOP)', 3, N'Nguyên lý hướng đối tượng Encapsulation, Inheritance, Polymorphism, Abstraction trên Java/C++.'),
('CS101', N'Nhập môn Khoa học Máy tính', 3, N'Cơ sở dữ liệu, biểu diễn thông tin và thuật toán sơ cấp.'),
('CS102', N'Kỹ thuật Lập trình Nâng cao', 3, N'Quản lý bộ nhớ con trỏ, cấu trúc file, lập trình đệ quy.'),
('CS201', N'Thiết kế & Phân tích Giải thuật', 3, N'Chia để trị, quy hoạch động, giải thuật tham lam và NP-Complete.');
GO

-- 7. Classes
INSERT INTO Classes (ClassCode, ClassName, Cohort) VALUES 
('CNTT-K18A', N'Lớp Công nghệ Thông tin K18A', 2026),
('CNTT-K18B', N'Lớp Công nghệ Thông tin K18B', 2026),
('KHMT-K18A', N'Lớp Khoa học Máy tính K18A', 2026);
GO

-- 8. CourseOfferings
INSERT INTO CourseOfferings (CourseId, ClassId, TeacherId, Semester, AcademicYear) VALUES 
(1, 1, 1, N'Học kỳ 2', '2024-2025'), -- IT3011 cho CNTT-K18A do TS. Trần Đức Minh
(2, 1, 2, N'Học kỳ 2', '2024-2025'), -- MI2020 cho CNTT-K18A do ThS. Hoàng Thị Lan
(3, 1, 1, N'Học kỳ 2', '2024-2025'), -- IT3020 cho CNTT-K18A do TS. Trần Đức Minh
(4, 2, 3, N'Học kỳ 2', '2024-2025'), -- IT3080 cho CNTT-K18B do TS. Nguyễn Thanh Sơn
(5, 1, 1, N'Học kỳ 2', '2024-2025'); -- IT2030 cho CNTT-K18A do TS. Trần Đức Minh
GO

-- 9. Enrollments
INSERT INTO Enrollments (StudentId, OfferingId, EnrollmentDate, FinalScore, Result) VALUES 
(1, 1, '2026-01-15', NULL, 'InProgress'), -- An học IT3011
(1, 2, '2026-01-15', NULL, 'InProgress'), -- An học MI2020
(2, 1, '2026-01-15', NULL, 'InProgress'), -- Bình học IT3011
(3, 1, '2026-01-15', NULL, 'InProgress'), -- Cường học IT3011
(4, 1, '2026-01-15', NULL, 'InProgress'), -- Thắng học IT3011
(5, 1, '2026-01-15', NULL, 'InProgress'); -- Trang học IT3011
GO

-- 10. LearningRecords (Dữ liệu học tập snapshot)
INSERT INTO LearningRecords (
    EnrollmentId, RecordedAt, AttendanceRate, AbsenceCount, LateCount, ClassActivity, QuizAvg, 
    AssignmentCompletion, LateSubmissionRate, MissingAssignment, LMSLoginCount, LMSActiveDays, 
    InactiveDays, ResourceViewCount, VideoWatchTime, PracticeScore, MidtermScore, CurrentScore, 
    ProgrammingScore, LearningProgress, ScoreTrend, ActivityTrend
) VALUES 
(1, SYSUTCDATETIME(), 65.0, 4, 3, 2.5, 4.2, 50.0, 30.0, 3, 18, 9, 14, 25, 4.5, 5.0, 4.0, 4.5, 3.5, 45.0, -1.2, -2.5), -- An nguy cơ cao
(2, SYSUTCDATETIME(), 80.0, 2, 1, 3.5, 6.5, 80.0, 10.0, 1, 35, 18, 5, 60, 12.0, 7.0, 6.5, 6.8, 7.0, 75.0, 0.5, 0.2), -- An học MI2020 an toàn hơn
(3, SYSUTCDATETIME(), 72.0, 3, 2, 3.0, 5.5, 60.0, 25.0, 2, 22, 12, 10, 38, 7.2, 6.0, 5.2, 5.5, 5.0, 58.0, -0.8, -1.1), -- Bình nguy cơ trung bình
(4, SYSUTCDATETIME(), 98.0, 0, 0, 5.0, 9.2, 100.0, 0.0, 0, 85, 42, 1, 160, 38.5, 9.5, 9.0, 9.2, 9.5, 95.0, 1.5, 2.0); -- Cường rất an toàn
GO

-- 11. ModelVersions
INSERT INTO ModelVersions (ModelName, Version, ModelPath, IsActive) VALUES 
(N'XGBoost Early Warning Classifier', 'v1.2', N'models/xgboost_model.pkl', 1),
(N'Random Forest Baseline', 'v1.0', N'models/rf_model.pkl', 0),
(N'Graph Neural Network (GNN) Risk Predictor', 'v1.0', N'models/gnn_model.pt', 0);
GO

-- 12. RiskAssessments
INSERT INTO RiskAssessments (
    EnrollmentId, RecordId, ModelVersionId, RiskProbability, RiskLevel, AssessedAt, PredictionLabel
) VALUES 
(1, 1, 1, 0.885, 'High', SYSUTCDATETIME(), 'Warning_High'),
(2, 2, 1, 0.280, 'Low', SYSUTCDATETIME(), 'Safe'),
(3, 3, 1, 0.580, 'Medium', SYSUTCDATETIME(), 'Warning_Med'),
(4, 4, 1, 0.045, 'Low', SYSUTCDATETIME(), 'Safe');
GO

-- 13. RiskFactors (SHAP Explainability)
INSERT INTO RiskFactors (AssessmentId, FeatureName, FeatureValue, Explanation, ContributionScore) VALUES 
(1, 'InactiveDays', 14.0, N'14 ngày liên tiếp không có bất kỳ tương tác hoặc đăng nhập nào trên hệ thống LMS.', 0.35),
(1, 'MissingAssignment', 3.0, N'Chưa hoàn thành và nộp 3 bài tập lập trình quan trọng đúng hạn.', 0.28),
(1, 'AttendanceRate', 65.0, N'Tỷ lệ chuyên cần trên lớp thực tế dưới 70% (vắng 4 buổi).', 0.20),
(1, 'QuizAvg', 4.2, N'Điểm trung bình các bài kiểm tra trắc nghiệm kiến thức dưới trung bình (4.2/10).', 0.15);
GO

-- 14. LearningResources
INSERT INTO LearningResources (CourseId, Title, ResourceType, ResourceUrl, Topic, Difficulty) VALUES 
(1, N'Video Ôn tập Con trỏ & Quản lý Bộ nhớ C++', N'Video', N'https://lms.university.edu.vn/resources/cpp-pointers', N'Cơ sở dữ liệu & C++', 1),
(1, N'Tài liệu & Slide: Cấu trúc Dữ liệu Cây Nhị phân Tìm kiếm (BST)', N'Reading', N'https://lms.university.edu.vn/resources/bst-guide', N'Cây nhị phân', 2),
(1, N'Bộ bài tập Code Lab: Cài đặt Danh sách Liên kết Đôi', N'Lab', N'https://lms.university.edu.vn/labs/doubly-linkedlist', N'Danh sách liên kết', 2),
(1, N'Quiz luyện tập nhanh: Độ phức tạp thuật toán O(n)', N'Quiz', N'https://lms.university.edu.vn/quiz/big-o', N'Độ phức tạp thuật toán', 1);
GO

-- 15. LearningPlans
INSERT INTO LearningPlans (EnrollmentId, AssessmentId, PlanName, StartDate, EndDate, Status) VALUES 
(1, 1, N'Lộ trình Cải thiện Học tập Cấp tốc - IT3011 (4 Tuần)', CAST(SYSUTCDATETIME() AS DATE), DATEADD(day, 28, CAST(SYSUTCDATETIME() AS DATE)), 'Active');
GO

-- 16. LearningPlanItems
INSERT INTO LearningPlanItems (PlanId, ResourceId, Title, Description, DueDate, Priority, Status) VALUES 
(1, 1, N'Xem video ôn tập Con trỏ và thực hành lại bài Lab 02', N'Dành tối thiểu 90 phút xem và gõ lại mã nguồn mẫu con trỏ để bù lỗ hổng kiến thức.', DATEADD(day, 2, CAST(SYSUTCDATETIME() AS DATE)), 3, 'Pending'),
(1, 3, N'Hoàn thành và nộp bù bài tập Danh sách liên kết', N'Viết đầy đủ các hàm chèn đầu, chèn cuối, xóa nút và chạy test thành công.', DATEADD(day, 5, CAST(SYSUTCDATETIME() AS DATE)), 3, 'Pending'),
(1, 4, N'Làm bài kiểm tra Quiz củng cố Độ phức tạp', N'Đạt điểm tối thiểu 7.0/10 trong bài test ngắn 15 câu.', DATEADD(day, 7, CAST(SYSUTCDATETIME() AS DATE)), 2, 'Pending'),
(1, 2, N'Đọc slide và vẽ cây BST trên giấy', N'Nắm vững quy tắc duyệt tiền thứ tự, trung thứ tự và hậu thứ tự.', DATEADD(day, 12, CAST(SYSUTCDATETIME() AS DATE)), 1, 'Pending');
GO

-- 17. PlanProgress
INSERT INTO PlanProgress (PlanItemId, UpdatedAt, Status, Note) VALUES 
(1, SYSUTCDATETIME(), 'InProgress', N'Sinh viên đã xem 60% video và đang gõ code ví dụ con trỏ.');
GO

-- 18. Notifications
INSERT INTO Notifications (UserId, Title, Message, Type, IsRead) VALUES 
(5, N'Cảnh báo sớm: Nguy cơ học tập môn Cấu trúc dữ liệu & Giải thuật', N'Hệ thống AI phát hiện bạn đang có 3 bài tập quá hạn và tỷ lệ chuyên cần 65%. Vui lòng xem lộ trình hỗ trợ được đề xuất ngay.', 'Warning', 0),
(5, N'Nhắc nhở nhiệm vụ học tập tuần này', N'Bạn có 1 nhiệm vụ khẩn cấp cần hoàn thành trước ngày mai: Ôn tập Con trỏ & Quản lý Bộ nhớ C++.', 'TaskReminder', 0);
GO

-- 19. DataImportLogs
INSERT INTO DataImportLogs (FileName, UploadedBy, TotalRows, ValidRows, ErrorRows, Status) VALUES 
(N'lms_export_week08_cntt_k18.csv', 1, 120, 120, 0, 'Success');
GO

-- 20. SupportRecords
INSERT INTO SupportRecords (StudentId, TeacherId, OfferingId, SupportDate, ContactType, Content, ActionPlan, Status) VALUES 
(1, 1, 1, SYSUTCDATETIME(), N'Gặp trực tiếp', N'Giảng viên đã gặp sinh viên sau giờ học để hỏi thăm nguyên nhân vắng học. Sinh viên chia sẻ bị ốm vào tuần 3 và gặp khó khăn khi học phần con trỏ C++.', N'Giảng viên giao bài tập bổ trợ có hướng dẫn viên lab kèm cặp, gia hạn nộp bài tập số 2 thêm 3 ngày.', N'Đang theo dõi');
GO

PRINT N'=====================================================================================';
PRINT N'ĐÃ TẠO VÀ NẠP DỮ LIỆU THÀNH CÔNG TRỌN BỘ 20 BẢNG CHO HỆ THỐNG ACADEMIC WARNING DB!';
PRINT N'=====================================================================================';
