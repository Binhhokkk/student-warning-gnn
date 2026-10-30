# HƯỚNG DẪN VẬN HÀNH & KỊCH BẢN DEMO HỆ THỐNG AI CẢNH BÁO SỚM HỌC VỤ

> **Đề tài:** Xây dựng hệ thống AI cảnh báo sớm sinh viên có nguy cơ nợ học phần dựa trên dữ liệu LMS, kết hợp đề xuất lộ trình học tập khả thi.  
> **Kiến trúc Công nghệ Chính Thức:**  
> - 🌐 **Frontend (`frontend/`):** React (Vite, Rich Aesthetics Vanilla CSS, responsive)  
> - ⚙️ **Backend Nghiệp Vụ (`backend/`):** ASP.NET Core Web API (.NET 10, Entity Framework Core)  
> - 🤖 **AI Service (`ai-service/`):** Python + FastAPI (XGBoost, Random Forest, GNN, Explainable AI SHAP)  
> - 🗄️ **Cơ Sở Dữ Liệu (`database/`):** Microsoft SQL Server 2022 Express (`AcademicWarningDb`)  
> - 📚 **Tài liệu Đề tài (`docs/`):** Kế hoạch hoàn thiện và Quy trình phát triển (.docx)  

---

## 1. Cấu Trúc Thư Mục Dự Án

```
d:\student-warning-gnn\
├── frontend/               # 🌐 React Frontend (Vite)
│   ├── src/                # Mã nguồn App.jsx, index.css
│   └── package.json
├── backend/                # ⚙️ ASP.NET Core Web API
│   ├── Controllers/        # AuthController, StudentController, TeacherController, AdminController
│   ├── Data/               # AcademicDbContext.cs (EF Core)
│   ├── Models/             # Entities.cs
│   ├── Services/           # AIServiceClient.cs (HttpClient kết nối AI Service)
│   └── appsettings.json    # ConnectionStrings SQL Server
├── ai-service/             # 🤖 Python AI Service
│   ├── src/                # api.py (FastAPI), explain.py (SHAP), pathway.py
│   ├── models/             # Trọng số XGBoost, Random Forest, GNN
│   ├── data/               # Dữ liệu huấn luyện và mô phỏng
│   └── requirements.txt
├── database/               # 🗄️ Kịch bản CSDL SQL Server (init_sql_server.sql)
├── docs/                   # 📚 Tài liệu đề tài (.docx)
├── run_all.bat             # 🚀 Script 1-click khởi chạy nhanh cho Windows (CMD)
├── run_all.ps1             # 🚀 Script 1-click khởi chạy PowerShell
└── HUONG_DAN_CHAY_VA_DEMO.md
```

---

## 2. Hướng Dẫn Khởi Chạy Toàn Bộ Hệ Thống

### Cách 1: Khởi chạy 1-Click tự động (Khuyên dùng)
- Click đúp vào tệp **`run_all.bat`** ở thư mục gốc hoặc chạy trong PowerShell:
```powershell
.\run_all.ps1
```
Script sẽ tự động mở 3 cửa sổ console khởi chạy 3 dịch vụ tương ứng!

---

### Cách 2: Khởi chạy thủ công từng thành phần

#### Bước 1: Khởi chạy AI Service (Python FastAPI)
```powershell
cd ai-service
..\venv\Scripts\uvicorn src.api:app --host 127.0.0.1 --port 8000 --reload
```
👉 Kiểm tra Swagger UI: **`http://127.0.0.1:8000/docs`**

#### Bước 2: Khởi chạy Backend Nghiệp vụ (ASP.NET Core Web API)
```powershell
cd backend
dotnet run
```
👉 Backend API sẽ lắng nghe tại: **`http://localhost:5000`** (Tự động kết nối SQL Server `AcademicWarningDb` trên `.\SQLEXPRESS`).

#### Bước 3: Khởi chạy Frontend (React + Vite)
```powershell
cd frontend
npm run dev
```
👉 Truy cập giao diện người dùng chính tại: **`http://localhost:5173`**

---

## 3. Danh Sách Tài Khoản Demo (Mật khẩu chung: `123456`)

| Vai trò (Role) | Tên tài khoản | Tên hiển thị | Vai trò & Kịch bản thực tế |
|---|---|---|---|
| **Sinh viên** | `student1` | Nguyễn Văn An (SV2026101) | Demo tình huống sinh viên **Nguy cơ cao (Cảnh báo đỏ 99.39%)** môn Cấu trúc dữ liệu do ít click LMS và bỏ bài tập. |
| **Sinh viên** | `student2` | Trần Thị Bình (SV2026102) | Demo tình huống sinh viên **Nguy cơ trung bình (Vàng)** học không đều. |
| **Sinh viên** | `student3` | Lê Hoàng Cường (SV2026103) | Demo tình huống sinh viên **An toàn (Xanh)** chăm chỉ, làm đủ bài tập. |
| **Giảng viên** | `teacher1` | TS. Trần Đức Minh | Phụ trách môn `CS101` (Nhập môn lập trình) và `CS201` (Cấu trúc dữ liệu). Có quyền lọc nguy cơ, mô phỏng What-If và xuất hồ sơ. |
| **Giảng viên** | `teacher2` | ThS. Hoàng Thị Lan | Phụ trách môn `CS102` (Kỹ thuật lập trình). |
| **Quản trị viên** | `admin` | Ban Quản Trị Hệ Thống | Quản lý người dùng, học phần, xem trạng thái AI và quản lý dữ liệu SQL Server. |

---

## 4. Kịch Bản Trình Bày Demo Chuẩn (Khớp Mục V trong Kế hoạch)

### Kịch bản 1: Luồng Sinh Viên (React Frontend -> ASP.NET Core -> SQL Server)
1. Tại màn hình Đăng nhập React (`http://localhost:5173`), bấm nút nhanh **"🎓 Sinh viên A (Nguy cơ cao)"**.
2. Chọn học phần **`CS201 - Cấu trúc dữ liệu và Giải thuật`**.
3. **Thuyết minh:**
   - Hệ thống hiển thị Thẻ mức nguy cơ: **NGUY CƠ CAO (CẢNH BÁO ĐỎ - 99.39%)**.
   - 4 Cards chỉ số LMS phản ánh nguyên nhân: Clicks chỉ có 18 lượt, active 3 ngày, thiếu 3 bài tập.
   - Thử tích chọn vào ô kiểm **[X] Ôn tập lý thuyết cốt lõi** -> Frontend gọi `POST /api/student/progress` tới ASP.NET Core để cập nhật trực tiếp vào bảng `PlanProgress` trong SQL Server, thanh tiến độ phục hồi tăng lên ngay tức thì.
   - Phần **"Giải thích yếu tố nguy cơ (SHAP)"**: Giới thiệu biểu đồ XAI đo lường mức độ ảnh hưởng của từng chỉ số hành vi.

### Kịch bản 2: Luồng Giảng viên / Cố vấn học tập (Teacher Flow)
1. Đăng xuất và bấm nút **"👨‍🏫 Giảng viên (TS. Đức Minh)"**.
2. Chọn môn **`CS201 - Cấu trúc dữ liệu`**.
3. **Thuyết minh:**
   - Xem thống kê phân bố rủi ro toàn lớp (Donut / Metrics cards: Tổng số SV, % Nguy cơ cao, % Nguy cơ TB, % An toàn).
   - Dùng bộ lọc chọn **"🚨 Nguy cơ cao"** để khoanh vùng ngay các sinh viên cần hỗ trợ.
   - Chọn sinh viên **`SV2026101 - Nguyễn Văn An`** để xem hồ sơ và SHAP.
   - Sử dụng **"Bộ Mô Phỏng Can Thiệp (What-If Simulator)"**:
     + Kéo thanh trượt giả định tăng clicks LMS lên 150 và nộp đủ bài tập.
     + Bấm **"🚀 Chạy Mô Phỏng Hiệu Quả"** -> AI tính toán mức giảm rủi ro và trạng thái phục hồi.

### Kịch bản 3: Luồng Quản trị viên (Admin Flow)
1. Đăng nhập tài khoản **"🛡️ Quản trị (Ban Admin)"**.
2. **Thuyết minh:**
   - Tab **"Người Dùng"**: Bảng danh sách toàn bộ Users và vai trò phân quyền (đọc từ bảng `Users` trong SQL Server).
   - Tab **"Học Phần"**: Danh sách 3 môn học CS101, CS102, CS201 và giảng viên phụ trách.
   - Tab **"Benchmark AI"**: Báo cáo so sánh các mô hình AI XGBoost, Random Forest, GNN.
