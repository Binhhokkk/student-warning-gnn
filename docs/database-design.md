# 🗄️ THIẾT KẾ CƠ SỞ DỮ LIỆU CHUẨN HOÁ (ACADEMIC WARNING DB - V2)
## Hệ Thống AI Cảnh Báo Sớm Học Vụ & Đề Xuất Lộ Trình Học Tập Cá Nhân Hóa

---

## 1. Tổng Quan Kiến Trúc Cơ Sở Dữ Liệu

- **Hệ quản trị CSDL:** Microsoft SQL Server 2022 / Express Edition.
- **Tên Database:** `AcademicWarningDb`.
- **Chuẩn hóa:** Đạt chuẩn **3NF (Third Normal Form)**, loại bỏ triệt để dữ liệu trùng lặp, đảm bảo toàn vẹn tham chiếu thông qua hệ thống khóa ngoại (Foreign Keys) và ràng buộc duy nhất (Unique Constraints).
- **Bộ mã ký tự:** Hỗ trợ Unicode Tiếng Việt có dấu đầy đủ (`NVARCHAR`, Collation `Vietnamese_CI_AS`).
- **Tổng số thực thể:** **20 bảng dữ liệu** chia thành **6 nhóm nghiệp vụ (Nhóm A — Nhóm F)**.

---

## 2. Sơ Đồ Quan Hệ Thực Thể (ERD - 20 Bảng Dữ Liệu)

```mermaid
erDiagram
    %% Nhóm A: Quản lý tài khoản
    Users ||--o{ UserRoles : "has"
    Roles ||--o{ UserRoles : "assigned to"
    Users ||--o| Students : "profile of"
    Users ||--o| Teachers : "profile of"
    Users ||--o{ Notifications : "receives"
    Users ||--o{ DataImportLogs : "uploads"

    %% Nhóm B: Quản lý môn học & đăng ký
    Courses ||--o{ CourseOfferings : "opened as"
    Classes ||--o{ CourseOfferings : "class attends"
    Teachers ||--o{ CourseOfferings : "instructs"
    CourseOfferings ||--o{ Enrollments : "has enrollments"
    Students ||--o{ Enrollments : "registers"

    %% Nhóm C & D: Dữ liệu AI, Đánh giá nguy cơ
    Enrollments ||--o{ LearningRecords : "snapshots"
    Enrollments ||--o{ RiskAssessments : "evaluated"
    LearningRecords ||--o{ RiskAssessments : "input for"
    ModelVersions ||--o{ RiskAssessments : "predicted by"
    RiskAssessments ||--o{ RiskFactors : "explained by (SHAP)"

    %% Nhóm E: Lộ trình học tập & kho học liệu
    Courses ||--o{ LearningResources : "knowledge base"
    Enrollments ||--o{ LearningPlans : "assigned"
    RiskAssessments ||--o{ LearningPlans : "derived from"
    LearningPlans ||--o{ LearningPlanItems : "consists of"
    LearningResources ||--o{ LearningPlanItems : "referenced in"
    LearningPlanItems ||--o{ PlanProgress : "progress log"

    %% Nhóm F: Hỗ trợ & tư vấn
    Students ||--o{ SupportRecords : "advised"
    Teachers ||--o{ SupportRecords : "advises"
    CourseOfferings ||--o{ SupportRecords : "subject of"
```

---

## 3. Danh Mục Chi Tiết 20 Bảng Theo 6 Nhóm Nghiệp Vụ

### 📁 Nhóm A — Quản lý tài khoản
1. **`Users`**: Tài khoản người dùng hệ thống (Admin, Giảng viên, Sinh viên). Lưu trữ `UserId`, `Username`, `PasswordHash` (SHA-256), `FullName`, `Email`, `IsActive`, `CreatedAt`.
2. **`Roles`**: Danh mục vai trò (`RoleId`, `RoleName`: Admin, Teacher, Student).
3. **`UserRoles`**: Khóa chính kết hợp `(UserId, RoleId)` gán vai trò linh hoạt cho người dùng.
4. **`Students`**: Thông tin sinh viên (`StudentId` INT PK, `UserId` INT FK, `StudentCode` VARCHAR(20) UNIQUE, `Major`, `Cohort`).
5. **`Teachers`**: Thông tin giảng viên (`TeacherId` INT PK, `UserId` INT FK, `TeacherCode` VARCHAR(20) UNIQUE, `Department`).

---

### 📁 Nhóm B — Quản lý môn học và đăng ký học
6. **`Courses`**: Danh mục học phần/môn học (`CourseId` INT PK, `CourseCode` VARCHAR(20) UNIQUE, `CourseName`, `Credits`, `Description`).
7. **`Classes`**: Lớp học niên chế/hành chính (`ClassId` INT PK, `ClassCode` VARCHAR(30) UNIQUE, `ClassName`, `Cohort`).
8. **`CourseOfferings`**: Đợt mở lớp học phần theo kỳ (`OfferingId` INT PK, `CourseId`, `ClassId`, `TeacherId`, `Semester`, `AcademicYear`).
9. **`Enrollments`**: Sinh viên đăng ký học phần (`EnrollmentId` INT PK, `StudentId`, `OfferingId`, `EnrollmentDate`, `FinalScore`, `Result`).

---

### 📁 Nhóm C — Dữ liệu đầu vào mô hình AI
10. **`LearningRecords`**: Dữ liệu học tập theo từng mốc snapshot thời gian (`RecordId` BIGINT PK, `EnrollmentId`, `RecordedAt`, `AttendanceRate`, `AbsenceCount`, `LateCount`, `ClassActivity`, `QuizAvg`, `AssignmentCompletion`, `LateSubmissionRate`, `MissingAssignment`, `LMSLoginCount`, `LMSActiveDays`, `InactiveDays`, `ResourceViewCount`, `VideoWatchTime`, `PracticeScore`, `MidtermScore`, `CurrentScore`, `ProgrammingScore`, `LearningProgress`, `ScoreTrend`, `ActivityTrend`).

---

### 📁 Nhóm D — Lưu kết quả dự đoán và cảnh báo (MLOps & XAI)
11. **`ModelVersions`**: Quản lý phiên bản mô hình AI (`ModelVersionId` INT PK, `ModelName`, `Version`, `ModelPath`, `CreatedAt`, `IsActive`).
12. **`RiskAssessments`**: Kết quả dự đoán nguy cơ (`AssessmentId` BIGINT PK, `EnrollmentId`, `RecordId`, `ModelVersionId`, `RiskProbability`, `RiskLevel`, `AssessedAt`, `PredictionLabel`).
13. **`RiskFactors`**: Nguyên nhân cảnh báo & giá trị đóng góp giải thích SHAP (`RiskFactorId` BIGINT PK, `AssessmentId`, `FeatureName`, `FeatureValue`, `Explanation`, `ContributionScore`).

---

### 📁 Nhóm E — Lộ trình học tập cá nhân hóa
14. **`LearningResources`**: Kho học liệu số theo môn (`ResourceId` INT PK, `CourseId`, `Title`, `ResourceType`: Video/Reading/Quiz/Lab, `ResourceUrl`, `Topic`, `Difficulty`).
15. **`LearningPlans`**: Lộ trình học can thiệp tổng thể (`PlanId` BIGINT PK, `EnrollmentId`, `AssessmentId`, `PlanName`, `StartDate`, `EndDate`, `Status`).
16. **`LearningPlanItems`**: Nhiệm vụ cụ thể theo tuần (`PlanItemId` BIGINT PK, `PlanId`, `ResourceId`, `Title`, `Description`, `DueDate`, `Priority`, `Status`).
17. **`PlanProgress`**: Nhật ký tiến độ làm bài của sinh viên (`ProgressId` BIGINT PK, `PlanItemId`, `UpdatedAt`, `Status`, `Note`).

---

### 📁 Nhóm F — Hỗ trợ và Quản trị
18. **`Notifications`**: Thông báo cảnh báo gửi người dùng (`NotificationId` BIGINT PK, `UserId`, `Title`, `Message`, `Type`, `IsRead`, `CreatedAt`).
19. **`DataImportLogs`**: Lịch sử nạp file CSV/Excel từ LMS (`ImportId` INT PK, `FileName`, `UploadedBy`, `TotalRows`, `ValidRows`, `ErrorRows`, `Status`, `ErrorMessage`, `ImportedAt`).
20. **`SupportRecords`**: Sổ tay tư vấn và hỗ trợ của Giảng viên (`SupportId` BIGINT PK, `StudentId`, `TeacherId`, `OfferingId`, `SupportDate`, `ContactType`, `Content`, `ActionPlan`, `Status`).
