# MÃ NGUỒN SƠ ĐỒ HỆ THỐNG ACADEMIC SENTINEL (CHẾ ĐỘ ĐƠN SẮC - 1 MÀU ĐEN TRẮNG)

Tài liệu này chứa toàn bộ mã nguồn của 3 sơ đồ hệ thống. Bạn có thể sao chép trực tiếp vào các công cụ vẽ sơ đồ trực tuyến:
- **Draw.io / diagrams.net**: Vào menu **Arrange** -> **Insert** -> **Advanced** -> **Mermaid** (hoặc **PlantUML**).
- **Mermaid Live Editor**: Truy cập [https://mermaid.live](https://mermaid.live) để xem trước và tải ảnh SVG/PNG.
- **Visual Studio Code**: Mở file này và cài extension *Markdown Preview Mermaid Support*.

---

## 1. SƠ ĐỒ 3.1: SƠ ĐỒ HOẠT ĐỘNG CỦA HỆ THỐNG (ACTIVITY DIAGRAM)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#ffffff', 'tertiaryColor': '#ffffff', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TD
    A([Tiếp nhận dữ liệu học tập\nLog LMS CSV / Excel]) --> B{Dữ liệu hợp lệ?\nChuẩn MOD05 & CSDL}
    
    B -- Không --> C[Bóc tách chi tiết dòng lỗi\nXuất báo cáo lỗi .csv]
    C --> Z([Kết thúc])
    
    B -- Có --> D[Nạp bản ghi hợp lệ vào SQL Server\nLearningRecords & DataImportLogs]
    D --> E[Trích xuất 5 đặc trưng học tập cốt lõi\ntotal_clicks, mean_clicks, active_days, avg_score, assessments]
    E --> F[Gọi AI Service FastAPI: XGBoost / Random Forest\nSuy luận xác suất P và TreeSHAP giải thích]
    
    F --> G{Xác suất rủi ro >= 65%?\nMức Nguy Cơ Cao}
    
    G -- Không --> H[Cập nhật vùng An toàn / Trung bình\nGiảng viên giám sát định kỳ]
    H --> Z
    
    G -- Có --> I[Tự động kích hoạt Lộ trình phục hồi 4 tuần\n& Gửi thông báo khẩn cấp đến GV và SV]
    I --> J[Giảng viên mở What-If Simulator mô phỏng can thiệp,\nGhi Sổ tư vấn & Sinh viên tích hoàn thành nhiệm vụ]
    J --> Z
```

---

## 2. SƠ ĐỒ 3.2: DIAGRAM TỔNG THỂ CƠ SỞ DỮ LIỆU (DATABASE ERD)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#ffffff', 'tertiaryColor': '#ffffff'}}}%%
erDiagram
    Users ||--o{ UserRoles : "1:N"
    Roles ||--o{ UserRoles : "1:N"
    Users ||--o| Students : "1:1"
    Users ||--o| Teachers : "1:1"
    Classes ||--o{ Students : "1:N"
    Courses ||--o{ CourseOfferings : "1:N"
    Teachers ||--o{ CourseOfferings : "1:N"
    Students ||--o{ Enrollments : "1:N"
    CourseOfferings ||--o{ Enrollments : "1:N"
    Enrollments ||--o{ LearningRecords : "1:N"
    Enrollments ||--o{ RiskAssessments : "1:N"
    Enrollments ||--o| LearningPlans : "1:1"
    LearningPlans ||--o{ LearningPlanTasks : "1:N"
    Enrollments ||--o{ AdvisingNotes : "1:N"
    Teachers ||--o{ AdvisingNotes : "1:N"
    Users ||--o{ DataImportLogs : "1:N"

    Users {
        int UserId PK
        string Username
        string FullName
        string Email
        string PasswordHash
        bool IsActive
    }
    Roles {
        int RoleId PK
        string RoleName
        string Description
    }
    Students {
        int StudentId PK
        int UserId FK
        int ClassId FK
        string StudentCode
        string Status
    }
    Teachers {
        int TeacherId PK
        int UserId FK
        string Department
        string AcademicDegree
    }
    Courses {
        string CourseId PK
        string CourseCode
        string CourseName
        int Credits
    }
    CourseOfferings {
        int OfferingId PK
        string CourseId FK
        int TeacherId FK
        string Semester
    }
    Enrollments {
        int EnrollmentId PK
        int StudentId FK
        int OfferingId FK
        datetime EnrollmentDate
        string Result
    }
    LearningRecords {
        int RecordId PK
        int EnrollmentId FK
        float AttendanceRate
        float QuizAvg
        float AssignmentCompletion
        int MissingAssignment
        int LMSLoginCount
        int LMSActiveDays
    }
    RiskAssessments {
        int AssessmentId PK
        int EnrollmentId FK
        float RiskScore
        string RiskLevel
        string PredictionLabel
        string AlgorithmUsed
    }
    LearningPlans {
        int PlanId PK
        int EnrollmentId FK
        string PlanTitle
        string RiskLevel
        int TotalEstimatedHours
    }
    LearningPlanTasks {
        int TaskId PK
        int PlanId FK
        int WeekNumber
        string TaskName
        bool IsCompleted
    }
    AdvisingNotes {
        int NoteId PK
        int EnrollmentId FK
        int TeacherId FK
        datetime MeetingDate
        string Content
    }
    DataImportLogs {
        int ImportId PK
        int UploadedBy FK
        string FileName
        int TotalRows
        int ValidRows
        string Status
    }
```

---

## 3. SƠ ĐỒ 3.3: SƠ ĐỒ KIẾN TRÚC TỔNG THỂ HỆ THỐNG (SYSTEM ARCHITECTURE)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#ffffff', 'tertiaryColor': '#ffffff', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TD
    subgraph Client["1. TẦNG GIAO DIỆN (CLIENT - REACT 18 & VITE SPA)"]
        SP[Student Portal: Cổng Sinh viên\nTheo dõi học tập & Lộ trình 4 tuần]
        TP[Teacher Portal: Cổng Giảng viên\nDashboard, Lọc rủi ro & What-If Simulator]
        AP[Admin Portal: Cổng Quản trị\nPhân quyền, Quản lý môn & Nạp dữ liệu LMS]
    end

    subgraph Gateway["GATEWAY & NETWORK (CLOUDFLARE TUNNEL)"]
        CFT[HTTPS Reverse Proxy / JWT Bearer Authentication]
    end

    subgraph Backend["2. TẦNG NGHIỆP VỤ (BACKEND API - ASP.NET CORE .NET 10)"]
        Auth[Auth & Security Service: BCrypt & JWT Generator]
        Controllers[Core Controllers: Student, Teacher, Admin]
        ClosedXML[Data Processing: ClosedXML Engine & MOD05 Validator]
    end

    subgraph AIService["3. TẦNG TRÍ TUỆ NHÂN TẠO (AI SERVICE - FASTAPI PYTHON PORT 8000)"]
        XGB[XGBoost Classifier Model: 85.89% Acc / 93.72% AUC]
        RF[Random Forest Classifier Model: 85.74% Acc / 93.65% AUC]
        SHAP[TreeSHAP Feature Attribution: Explainable AI - XAI]
        WhatIf[Bidirectional What-If Simulator: Mô phỏng can thiệp 2 chiều]
    end

    subgraph Database["4. TẦNG CƠ SỞ DỮ LIỆU (MICROSOFT SQL SERVER 2022)"]
        DB[(AcademicWarningDb: 14 Bảng Thực Thể Chuẩn 3NF)]
    end

    Client <--> Gateway
    Gateway <--> Backend
    Backend <-->|HTTP REST Port 8000| AIService
    Backend <-->|Entity Framework Core 10| Database
```
