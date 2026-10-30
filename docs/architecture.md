# 🏛️ KIẾN TRÚC TỔNG THỂ HỆ THỐNG AI CẢNH BÁO SỚM HỌC VỤ
## (AI Academic Early Warning & Personalized Learning Pathway System)

---

## 1. Tổng Quan Kiến Trúc Đa Tầng (Multi-Tier Architecture)

Hệ thống được thiết kế theo mô hình **Phân tán Microservice & Clean Architecture**, phân tách độc lập giữa Giao diện người dùng (Frontend), Nghiệp vụ quản lý (Backend Web API) và Bộ não phân tích dữ liệu (AI Inference Service):

```mermaid
flowchart TB
    subgraph CLIENT_TIER ["1. TẦNG GIAO DIỆN (CLIENT TIER - React 19)"]
        UI["🖥️ React SPA (Vite + Modern Responsive CSS)"]
        AUTH_PAGE["Trang Đăng Nhập & Phân Quyền"]
        STUDENT_PAGE["Dashboard Sinh Viên & Tiến Độ"]
        TEACHER_PAGE["Dashboard Giảng Viên & What-If"]
        ADMIN_PAGE["Dashboard Quản Trị Hệ Thống"]
        UI --> AUTH_PAGE & STUDENT_PAGE & TEACHER_PAGE & ADMIN_PAGE
    end

    subgraph BACKEND_TIER ["2. TẦNG NGHIỆP VỤ (BACKEND API - ASP.NET Core 10)"]
        API["⚙️ ASP.NET Core Web API (Port 5000)"]
        C_AUTH["AuthController (JWT & Identity)"]
        C_STUDENT["StudentController (Learning Records)"]
        C_TEACHER["TeacherController (Classes & Intervention)"]
        C_ADMIN["AdminController (Users & Courses)"]
        AI_CLIENT["AIServiceClient (HttpClient HTTP/2)"]
        API --> C_AUTH & C_STUDENT & C_TEACHER & C_ADMIN
        C_TEACHER & C_STUDENT --> AI_CLIENT
    end

    subgraph AI_TIER ["3. TẦNG TRÍ TUỆ NHÂN TẠO (AI SERVICE - Python FastAPI)"]
        FASTAPI["🤖 FastAPI AI Engine (Port 8000)"]
        MODELS["Mô hình: XGBoost (86.5%) • Random Forest (86.1%) • GNN GATConv (71.2%)"]
        SHAP["Explainable AI Engine (TreeSHAP C++ Booster)"]
        PATHWAY["Rule-based Pathway Engine & What-If Simulator"]
        FASTAPI --> MODELS & SHAP & PATHWAY
    end

    subgraph DATA_TIER ["4. TẦNG DỮ LIỆU & LƯU TRỮ (DATA TIER - SQL Server 2022)"]
        SQL[("🗄️ Microsoft SQL Server 2022 Express\nDatabase: AcademicWarningDb")]
        T_USERS["Users, Roles, Students, Courses, Enrollments"]
        T_RECORDS["LearningRecords (LMS Clicks, Active Days, Scores)"]
        T_ASSESS["RiskAssessments, LearningPlans, PlanProgress"]
        SQL --> T_USERS & T_RECORDS & T_ASSESS
    end

    CLIENT_TIER <-->|HTTPS / JSON REST API| BACKEND_TIER
    BACKEND_TIER <-->|ADO.NET / EF Core 10| DATA_TIER
    AI_CLIENT <-->|Internal REST API| AI_TIER
```

---

## 2. Đặc Tả Chi Tiết Từng Thành Phần

### 2.1. Frontend (`frontend/`) - React SPA
- **Framework:** React 19 kết hợp Vite tối ưu tốc độ đóng gói (HMR < 50ms).
- **Styling:** Rich Aesthetics Vanilla CSS (Không phụ thuộc Tailwind/Bootstrap), hỗ trợ Dark/Light, hiệu ứng chuyển màu sống động, Responsive chuẩn thiết bị di động & máy tính.
- **Quản lý trạng thái:** React Hooks (`useState`, `useEffect`, `useCallback`) và Session Storage lưu trữ JWT token.
- **Phân hệ người dùng:**
  - **Sinh viên:** Tra cứu nguy cơ cá nhân, xem biểu đồ giải thích SHAP, checklist lộ trình tuần, cập nhật tiến độ học tập thực tế.
  - **Giảng viên / Cố vấn:** Lọc phân loại danh sách sinh viên theo màu (Đỏ, Vàng, Xanh), mô phỏng What-If trước/sau can thiệp, xuất hồ sơ can thiệp học vụ chuẩn in ấn A4.
  - **Quản trị viên:** Quản lý tài khoản, danh mục môn học, hồ sơ tương tác LMS và kiểm tra sức khỏe hệ thống.

---

### 2.2. Backend API (`backend/`) - ASP.NET Core Web API
- **Nền tảng:** .NET 10 LTS Web API, kiến trúc Controller-Service-Repository.
- **ORM:** Entity Framework Core 10 kết nối SQL Server qua chuỗi kết nối bảo mật (`appsettings.json`).
- **Bảo mật:** Băm mật khẩu chuẩn mã hóa **SHA-256**, xác thực Token, phân quyền qua vai trò (`student`, `teacher`, `admin`), hỗ trợ CORS Policy an toàn.
- **Giao tiếp liên dịch vụ:** `AIServiceClient` sử dụng `IHttpClientFactory` với cơ chế retry và fallback offline, đảm bảo hệ thống nghiệp vụ luôn hoạt động ổn định.

---

### 2.3. AI Service (`ai-service/`) - Python FastAPI
- **Web Framework:** FastAPI với ASGI Server `uvicorn`, cung cấp Swagger UI tài liệu trực quan (`/docs`).
- **Thư viện AI/ML:** Scikit-learn, XGBoost, PyTorch, PyTorch Geometric, SHAP, NumPy, Pandas.
- **Quy trình suy luận (Inference Pipeline):**
  1. **Tiền xử lý:** Nhận 5 chỉ số LMS (`total_clicks`, `mean_clicks`, `active_days`, `avg_score`, `assessments_completed`), kiểm tra giá trị cận và xử lý rò rỉ dữ liệu.
  2. **Dự báo nguy cơ:** Đưa qua mô hình XGBoost (được tối ưu trọng số `scale_pos_weight`) tính toán xác suất $P_{risk} \in [0.0, 1.0]$.
  3. **Giải thích XAI:** Ứng dụng **TreeSHAP** phân rã mức độ ảnh hưởng của từng chỉ số vào kết quả dự báo.
  4. **Sinh lộ trình học tập:** Ánh xạ lỗ hổng học vụ vào kho kiến thức của môn học tương ứng (`CS101`, `CS102`, `CS201`) để xây dựng kế hoạch khẩn cấp 24h và kế hoạch can thiệp 3–4 tuần.
  5. **Mô phỏng What-If:** Đánh giá hiệu quả giảm thiểu nguy cơ khi sinh viên hoàn thành mục tiêu học tập.

---

### 2.4. Cơ Sở Dữ Liệu (`database/`) - Microsoft SQL Server
- **RDBMS:** Microsoft SQL Server 2022 Express.
- **Chuẩn hóa:** Chuẩn hóa 3NF (Third Normal Form), toàn vẹn dữ liệu qua khóa ngoại (Foreign Keys) và ràng buộc duy nhất (Unique Constraints).
- **10 Bảng quan hệ chính:** `Roles`, `Users`, `Students`, `Courses`, `Enrollments`, `LearningRecords`, `RiskAssessments`, `LearningPlans`, `LearningPlanItems`, `PlanProgress`.

---

## 3. Các Luồng Dữ Liệu Cốt Lõi (Core Data Flows)

### 3.1. Luồng Cảnh Báo Sớm & Đề Xuất Lộ Trình (Student Risk Assessment Flow)
```mermaid
sequenceDiagram
    autonumber
    actor User as Giảng viên / Sinh viên
    participant FE as React Frontend (:5173)
    participant BE as ASP.NET Core API (:5000)
    participant DB as SQL Server (AcademicWarningDb)
    participant AI as Python AI Service (:8000)

    User->>FE: Yêu cầu phân tích học phần CS201
    FE->>BE: GET /api/student/dashboard/SV2026101?courseId=CS201
    BE->>DB: Truy vấn dữ liệu tương tác LMS (LearningRecords)
    DB-->>BE: Trả về: clicks=18, days=3, score=32, completed=1
    BE->>AI: POST /predict-risk (payload chỉ số học vụ)
    Note over AI: 1. XGBoost predict_proba<br/>2. TreeSHAP attribution<br/>3. Rule-based Pathway Engine
    AI-->>BE: Kết quả: Nguy cơ Cao (99.39%), SHAP factors, Lộ trình 4 tuần
    BE->>DB: Ghi nhận lịch sử (RiskAssessments, LearningPlans)
    BE-->>FE: Trả về JSON tổng hợp (User, LMS metrics, AI results, Progress)
    FE-->>User: Hiển thị Thẻ đỏ 99.39%, Biểu đồ SHAP & Checklist tuần
```

### 3.2. Luồng Cập Nhật Tiến Độ Học Vụ (Student Progress Tracking Flow)
```mermaid
sequenceDiagram
    autonumber
    actor SV as Sinh viên
    participant FE as React Frontend (:5173)
    participant BE as ASP.NET Core API (:5000)
    participant DB as SQL Server

    SV->>FE: Tích chọn checkbox: [X] Hoàn thành Lab 1
    FE->>BE: POST /api/student/progress {studentId, courseId, taskId: "w1_t0", isCompleted: true}
    BE->>DB: MERGE / UPDATE bảng PlanProgress
    DB-->>BE: Xác nhận thành công
    BE-->>FE: HTTP 200 OK
    FE-->>SV: Cập nhật thanh tiến độ % phục hồi học vụ theo thời gian thực
```
