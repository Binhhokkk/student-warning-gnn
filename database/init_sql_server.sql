USE AcademicWarningDb;
GO

-- 1. Bảng Roles
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Roles')
BEGIN
    CREATE TABLE Roles (
        RoleId INT IDENTITY(1,1) PRIMARY KEY,
        RoleName NVARCHAR(50) UNIQUE NOT NULL,
        Description NVARCHAR(255)
    );
END
GO

-- 2. Bảng Users
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users')
BEGIN
    CREATE TABLE Users (
        UserId INT IDENTITY(1,1) PRIMARY KEY,
        Username NVARCHAR(50) UNIQUE NOT NULL,
        PasswordHash NVARCHAR(255) NOT NULL,
        FullName NVARCHAR(100) NOT NULL,
        Email NVARCHAR(100),
        Role NVARCHAR(50) NOT NULL,
        CreatedAt DATETIME DEFAULT GETDATE()
    );
END
GO

-- 3. Bảng Students
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Students')
BEGIN
    CREATE TABLE Students (
        StudentId NVARCHAR(50) PRIMARY KEY,
        UserId INT UNIQUE,
        FullName NVARCHAR(100) NOT NULL,
        ClassName NVARCHAR(50) NOT NULL,
        Email NVARCHAR(100),
        Archetype NVARCHAR(50),
        Notes NVARCHAR(500),
        FOREIGN KEY (UserId) REFERENCES Users(UserId)
    );
END
GO

-- 4. Bảng Courses
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Courses')
BEGIN
    CREATE TABLE Courses (
        CourseId NVARCHAR(50) PRIMARY KEY,
        CourseName NVARCHAR(150) NOT NULL,
        Credits INT DEFAULT 3,
        Department NVARCHAR(100),
        Semester NVARCHAR(50),
        LecturerUsername NVARCHAR(50),
        LecturerName NVARCHAR(100),
        LecturerEmail NVARCHAR(100)
    );
END
GO

-- 5. Bảng Enrollments
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Enrollments')
BEGIN
    CREATE TABLE Enrollments (
        EnrollmentId NVARCHAR(100) PRIMARY KEY,
        StudentId NVARCHAR(50) NOT NULL,
        CourseId NVARCHAR(50) NOT NULL,
        Semester NVARCHAR(50),
        EnrolledDate NVARCHAR(50),
        FOREIGN KEY (StudentId) REFERENCES Students(StudentId),
        FOREIGN KEY (CourseId) REFERENCES Courses(CourseId)
    );
END
GO

-- 6. Bảng LearningRecords
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'LearningRecords')
BEGIN
    CREATE TABLE LearningRecords (
        RecordId NVARCHAR(100) PRIMARY KEY,
        StudentId NVARCHAR(50) NOT NULL,
        CourseId NVARCHAR(50) NOT NULL,
        TotalClicks FLOAT DEFAULT 0,
        MeanClicks FLOAT DEFAULT 0,
        ActiveDays FLOAT DEFAULT 0,
        AvgScore FLOAT DEFAULT 0,
        AssessmentsCompleted FLOAT DEFAULT 0,
        AttendanceRate FLOAT DEFAULT 100,
        AssignmentMissing INT DEFAULT 0,
        QuizScore FLOAT DEFAULT 0,
        UpdatedAt NVARCHAR(50),
        IsSimulated BIT DEFAULT 1,
        FOREIGN KEY (StudentId) REFERENCES Students(StudentId),
        FOREIGN KEY (CourseId) REFERENCES Courses(CourseId)
    );
END
GO

-- 7. Bảng RiskAssessments
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'RiskAssessments')
BEGIN
    CREATE TABLE RiskAssessments (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        StudentId NVARCHAR(50) NOT NULL,
        CourseId NVARCHAR(50) NOT NULL,
        Algorithm NVARCHAR(50) NOT NULL,
        RiskLevel NVARCHAR(50) NOT NULL,
        RiskScore FLOAT NOT NULL,
        RiskPercentage NVARCHAR(20) NOT NULL,
        Status NVARCHAR(100),
        Summary NVARCHAR(MAX),
        FactorsJson NVARCHAR(MAX),
        AssessedAt DATETIME DEFAULT GETDATE(),
        FOREIGN KEY (StudentId) REFERENCES Students(StudentId),
        FOREIGN KEY (CourseId) REFERENCES Courses(CourseId)
    );
END
GO

-- 8. Bảng LearningPlans
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'LearningPlans')
BEGIN
    CREATE TABLE LearningPlans (
        PlanId NVARCHAR(100) PRIMARY KEY,
        StudentId NVARCHAR(50) NOT NULL,
        CourseId NVARCHAR(50) NOT NULL,
        RiskLevel NVARCHAR(50) NOT NULL,
        Title NVARCHAR(255) NOT NULL,
        Summary NVARCHAR(MAX),
        UrgentActionsJson NVARCHAR(MAX),
        WeeklyMilestonesJson NVARCHAR(MAX),
        CreatedAt DATETIME DEFAULT GETDATE(),
        FOREIGN KEY (StudentId) REFERENCES Students(StudentId),
        FOREIGN KEY (CourseId) REFERENCES Courses(CourseId)
    );
END
GO

-- 9. Bảng LearningPlanItems
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'LearningPlanItems')
BEGIN
    CREATE TABLE LearningPlanItems (
        ItemId INT IDENTITY(1,1) PRIMARY KEY,
        PlanId NVARCHAR(100) NOT NULL,
        WeekNumber INT NOT NULL,
        Theme NVARCHAR(255),
        FocusModule NVARCHAR(255),
        TargetHours INT,
        TasksJson NVARCHAR(MAX),
        ResourcesJson NVARCHAR(MAX),
        FOREIGN KEY (PlanId) REFERENCES LearningPlans(PlanId)
    );
END
GO

-- 10. Bảng PlanProgress
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PlanProgress')
BEGIN
    CREATE TABLE PlanProgress (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        StudentId NVARCHAR(50) NOT NULL,
        CourseId NVARCHAR(50) NOT NULL,
        TaskId NVARCHAR(50) NOT NULL,
        IsCompleted BIT DEFAULT 1,
        CompletedAt DATETIME DEFAULT GETDATE(),
        CONSTRAINT UQ_Student_Course_Task UNIQUE(StudentId, CourseId, TaskId),
        FOREIGN KEY (StudentId) REFERENCES Students(StudentId),
        FOREIGN KEY (CourseId) REFERENCES Courses(CourseId)
    );
END
GO

PRINT 'SQL Server schema created successfully!';
GO
