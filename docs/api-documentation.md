# 📖 TÀI LIỆU GIAO TIẾP API (API DOCUMENTATION)
## Hệ Thống AI Cảnh Báo Sớm Học Vụ & Đề Xuất Lộ Trình

---

## 1. Danh Mục Dịch Vụ API

| Dịch vụ | Công nghệ | Cổng mặc định | Swagger / Docs |
|---|---|:---:|---|
| **Backend Nghiệp Vụ API** | ASP.NET Core 10 Web API | `http://localhost:5000` | `http://localhost:5000/openapi/v1.json` |
| **AI Inference Service** | Python FastAPI + Uvicorn | `http://127.0.0.1:8000` | `http://127.0.0.1:8000/docs` (Swagger UI tương tác) |

---

## 2. Chi Tiết API Backend Nghiệp Vụ (ASP.NET Core Web API)

### 2.1. Phân Hệ Xác Thực (Authentication)

#### `POST /api/auth/login`
* **Mô tả:** Đăng nhập hệ thống và cấp phát mã phiên truy cập.
* **Header:** `Content-Type: application/json`
* **Request Body:**
  ```json
  {
    "username": "student1",
    "password": "123456"
  }
  ```
  *(Ghi chú: Hỗ trợ alias thuận tiện demo: `student1`, `student2`, `student3`, `teacher1`, `teacher2`, `admin`)*
* **Response (HTTP 200 OK):**
  ```json
  {
    "status": "success",
    "user": {
      "id": 4,
      "username": "sv2026101",
      "fullName": "Nguyễn Văn An",
      "email": "sv2026101@student.edu.vn",
      "role": "student",
      "studentId": "SV2026101",
      "className": "CNTT-K18A"
    },
    "token": "jwt_aspnetcore_sv2026101_student_63896229..."
  }
  ```

---

### 2.2. Phân Hệ Sinh Viên (Student Module)

#### `GET /api/student/dashboard/{studentId}?courseId=CS201`
* **Mô tả:** Lấy thông tin cá nhân, chỉ số học vụ LMS, kết quả dự báo AI và tiến độ lộ trình học tập của sinh viên.
* **Tham số URL:** `studentId` (string, ví dụ `SV2026101`), `courseId` (query string, mặc định `CS201`).
* **Response (HTTP 200 OK):**
  ```json
  {
    "student": {
      "studentId": "SV2026101",
      "fullName": "Nguyễn Văn An",
      "className": "CNTT-K18A",
      "email": "sv2026101@student.edu.vn"
    },
    "selectedCourse": {
      "courseId": "CS201",
      "courseName": "Cấu trúc dữ liệu & Giải thuật"
    },
    "learningRecord": {
      "totalClicks": 18.0,
      "meanClicks": 1.5,
      "activeDays": 3.0,
      "avgScore": 32.0,
      "assessmentsCompleted": 1.0,
      "attendanceRate": 60.0,
      "assignmentMissing": 3
    },
    "aiAssessment": {
      "riskLevel": "Cao",
      "riskScore": 0.9939,
      "riskPercentage": "99.39%",
      "status": "NGUY CƠ CAO (CẢNH BÁO ĐỎ)",
      "summary": "Sinh viên có nguy cơ trượt môn rất cao do thiếu bài kiểm tra và tương tác LMS rời rạc.",
      "riskFactors": [
        {
          "feature": "assessments_completed",
          "label": "Số lượng bài kiểm tra đã nộp",
          "value": 1.0,
          "shapValue": 0.452,
          "impact": "TĂNG NGUY CƠ"
        }
      ],
      "learningPathway": {
        "planTitle": "Lộ trình Phục hồi Học vụ Khẩn cấp (4 Tuần)",
        "totalEstimatedHours": 31,
        "immediateActions24h": [
          "Liên hệ ngay giảng viên/trợ giảng xin làm bù các bài quiz thiếu cột điểm.",
          "Tải toàn bộ slide và bài tập mẫu của Module 1 & 2."
        ],
        "weeklyMilestones": []
      }
    },
    "completedTasks": ["w1_t0"],
    "progressPercentage": 14.3
  }
  ```

#### `POST /api/student/progress`
* **Mô tả:** Cập nhật trạng thái hoàn thành một nhiệm vụ trong lộ trình tuần vào SQL Server.
* **Request Body:**
  ```json
  {
    "studentId": "SV2026101",
    "courseId": "CS201",
    "taskId": "w1_t0",
    "isCompleted": true
  }
  ```
* **Response (HTTP 200 OK):**
  ```json
  {
    "status": "success",
    "message": "Đã cập nhật tiến độ học vụ thành công!",
    "taskId": "w1_t0",
    "isCompleted": true
  }
  ```

---

### 2.3. Phân Hệ Giảng Viên (Teacher Module)

#### `GET /api/teacher/classes/{courseId}`
* **Mô tả:** Lấy danh sách toàn bộ sinh viên trong lớp học phần, tính toán tự động mức độ nguy cơ bằng AI.
* **Tham số URL:** `courseId` (ví dụ `CS201`).
* **Response (HTTP 200 OK):**
  ```json
  {
    "course": { "courseId": "CS201", "courseName": "Cấu trúc dữ liệu & Giải thuật" },
    "totalStudents": 15,
    "highRiskCount": 5,
    "mediumRiskCount": 4,
    "safeCount": 6,
    "students": [
      {
        "studentId": "SV2026101",
        "fullName": "Nguyễn Văn An",
        "className": "CNTT-K18A",
        "totalClicks": 18.0,
        "activeDays": 3.0,
        "avgScore": 32.0,
        "assessmentsCompleted": 1.0,
        "riskLevel": "Cao",
        "riskPercentage": "99.39%",
        "statusBadge": "high"
      }
    ]
  }
  ```

#### `POST /api/teacher/simulate`
* **Mô tả:** Mô phỏng can thiệp học vụ What-If: Đánh giá độ suy giảm rủi ro khi sinh viên đạt mục tiêu.
* **Request Body:**
  ```json
  {
    "algorithm": "xgboost",
    "course_code": "CS201",
    "original_features": {
      "total_clicks": 18.0,
      "mean_clicks": 1.5,
      "active_days": 3.0,
      "avg_score": 32.0,
      "assessments_completed": 1.0
    },
    "intervention_goals": {
      "total_clicks": 180.0,
      "mean_clicks": 7.5,
      "active_days": 24.0,
      "avg_score": 68.0,
      "assessments_completed": 4.0
    }
  }
  ```
* **Response (HTTP 200 OK):**
  ```json
  {
    "before": { "risk_percentage": "99.39%", "status": "NGUY CƠ CAO (CẢNH BÁO ĐỎ)" },
    "after": { "risk_percentage": "14.20%", "status": "AN TOÀN (TIẾN ĐỘ TỐT)" },
    "risk_reduction_percent": 85.19,
    "recovery_status": "HOÀN TOÀN AN TOÀN",
    "status_message": "Mục tiêu can thiệp giúp sinh viên thoát hoàn toàn khỏi vùng nguy cơ!",
    "metric_changes": []
  }
  ```

---

## 3. Chi Tiết API AI Service (Python FastAPI)

### 3.1. `POST /predict-risk`
* **Mô tả:** Nhận hồ sơ dữ liệu sinh viên, chạy suy luận qua mô hình XGBoost/Random Forest, tính toán TreeSHAP và sinh lộ trình cá nhân hóa.
* **Endpoint URL:** `http://127.0.0.1:8000/predict-risk`
* **Request Body:**
  ```json
  {
    "student_id": "SV2026101",
    "student_name": "Nguyễn Văn An",
    "course_code": "CS201",
    "algorithm": "xgboost",
    "total_clicks": 18.0,
    "mean_clicks": 1.5,
    "active_days": 3.0,
    "avg_score": 32.0,
    "assessments_completed": 1.0
  }
  ```

### 3.2. `POST /predict-batch`
* **Mô tả:** Dự báo nguy cơ hàng loạt cho danh sách sinh viên cả lớp/khóa học.

### 3.3. `POST /simulate-intervention`
* **Mô tả:** Chạy mô phỏng can thiệp What-If (Before vs After).

### 3.4. `POST /export-dossier/html`
* **Mô tả:** Xuất hồ sơ can thiệp học vụ hoàn chỉnh dạng HTML sẵn sàng in ấn A4 kèm chữ ký xác nhận của Cố vấn & Sinh viên.

### 3.5. `GET /benchmark`
* **Mô tả:** Trả về kết quả đánh giá thực nghiệm so sánh 3 mô hình (XGBoost, Random Forest, GNN) trên 6,519 sinh viên kiểm chứng.
