# Hướng Dẫn Deploy Hệ Thống EduTrack AI Lên Web Từ GitHub

Tài liệu này hướng dẫn chi tiết cách đưa mã nguồn từ máy tính lên **GitHub** và thiết lập để hệ thống chạy trực tiếp trên Internet.

---

## KIẾN TRÚC TRIỂN KHAI

Hệ thống gồm 3 phần độc lập được kết nối với nhau:
1. **Frontend (Giao diện người dùng):** Deploy lên **Vercel** (Miễn phí, tự động cấp HTTPS, tốc độ cao).
2. **Backend API (.NET 10) & AI Service (Python):** Deploy lên **Render.com** (hoặc Railway / VPS).
3. **Database:** Microsoft SQL Server.

---

## BƯỚC 1: ĐƯA TOÀN BỘ CODE LÊN GITHUB

Mở terminal trong thư mục dự án và chạy các lệnh sau:

```bash
# 1. Thêm toàn bộ tệp vào git
git add .

# 2. Tạo commit ghi nhận các cập nhật mới nhất
git commit -m "feat: complete student warning system, add deployment configs"

# 3. Đẩy lên nhánh main trên GitHub
git push origin main
```

> **Kho lưu trữ của bạn:** `https://github.com/Binhhokkk/student-warning-gnn`

---

## BƯỚC 2: DEPLOY FRONTEND LÊN VERCEL (CHỈ MẤT 1 PHÚT)

1. Truy cập **[vercel.com](https://vercel.com/)** và đăng nhập bằng tài khoản GitHub của bạn.
2. Chọn **"Add New..."** ➔ **"Project"**.
3. Tìm và chọn repository `student-warning-gnn` ➔ Nhấn **"Import"**.
4. Cấu hình cài đặt dự án (Project Settings):
   - **Framework Preset:** Chọn `Vite`.
   - **Root Directory:** Nhấn Edit ➔ Chọn thư mục `frontend` ➔ Nhấn Continue.
   - **Build Command:** `npm run build` (mặc định).
   - **Output Directory:** `dist` (mặc định).
   - **Environment Variables (Biến môi trường):**
     - Key: `VITE_API_BASE_URL`
     - Value: URL Backend của bạn (Ví dụ: `https://edutrack-api.onrender.com/api` hoặc link backend đang chạy).
5. Nhấn **"Deploy"**. Sau khoảng 30 giây, Vercel sẽ cung cấp cho bạn một tên miền miễn phí (dạng `https://student-warning-gnn.vercel.app`) có sẵn chứng chỉ SSL (HTTPS).

---

## BƯỚC 3: DEPLOY BACKEND & AI SERVICE LÊN RENDER.COM

1. Đăng ký/Đăng nhập tại **[render.com](https://render.com/)** bằng GitHub.
2. **Deploy AI Service (Python FastAPI):**
   - Chọn **"New +"** ➔ **"Web Service"**.
   - Chọn repository `Binhhokkk/student-warning-gnn`.
   - **Root Directory:** `ai-service`.
   - **Runtime:** `Docker` (hoặc `Python 3`).
   - Render sẽ tự động phát hiện `ai-service/Dockerfile` và build.
   - Nhấn **"Create Web Service"**. Khi xong, bạn sẽ có link (ví dụ: `https://edutrack-ai.onrender.com`).

3. **Deploy Backend API (.NET 10):**
   - Chọn **"New +"** ➔ **"Web Service"**.
   - Chọn repository `Binhhokkk/student-warning-gnn`.
   - **Root Directory:** `backend`.
   - **Runtime:** `Docker` (Render sẽ sử dụng `backend/Dockerfile`).
   - Cấu hình Environment Variables:
     - `ASPNETCORE_ENVIRONMENT` = `Production`
     - `AIService__BaseUrl` = Link AI Service ở trên (ví dụ: `https://edutrack-ai.onrender.com`)
     - `ConnectionStrings__DefaultConnection` = Chuỗi kết nối SQL Server của bạn.
   - Nhấn **"Create Web Service"**.

---

## BƯỚC 4: KẾT NỐI VÀ KIỂM TRA

1. Sao chép URL của Backend API vừa tạo (ví dụ: `https://edutrack-api.onrender.com`).
2. Vào lại trang quản trị dự án trên **Vercel** ➔ Chọn **Settings** ➔ **Environment Variables**:
   - Cập nhật biến `VITE_API_BASE_URL` = `https://edutrack-api.onrender.com/api`
3. Nhấn **Redeploy** trên Vercel để áp dụng URL mới.
4. Truy cập tên miền Vercel và trải nghiệm hệ thống hoạt động hoàn toàn trên Web!
