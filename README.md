# 🎓 Hệ thống AI Cảnh báo Sớm Học vụ & Đề xuất Lộ trình Học tập (Academic Early Warning System - EWS)

> **Đề tài:** Ứng dụng Mô hình Học máy Đa thuật toán (GNN, XGBoost, Random Forest) và Explainable AI (SHAP) kết hợp Đề xuất Lộ trình Học tập Cá nhân hóa dựa trên dữ liệu LMS (OULAD).

---

## 📌 Tổng quan Hệ thống

Hệ thống được thiết kế để hỗ trợ **Cố vấn học tập (Academic Advisors)** và **Giảng viên** trong việc:
1. **Phát hiện sớm nguy cơ học vụ** (bỏ học hoặc trượt môn) thông qua các hành vi tương tác trên hệ thống quản lý học tập (LMS) và điểm số kiểm tra định kỳ.
2. **Minh bạch hóa lý do cảnh báo (Explainable AI - XAI):** Ứng dụng **SHAP** để giải thích cụ thể yếu tố nào làm tăng/giảm nguy cơ của từng sinh viên.
3. **Sinh Lộ trình học tập cá nhân hóa (Personalized Learning Pathway):** Tự động xây dựng kế hoạch hành động khẩn cấp (24h) và lộ trình can thiệp 3–4 tuần kèm bài tập cứu vãn, tài liệu ôn tập và quiz tương ứng với các học phần (*Nhập môn lập trình, Kỹ thuật lập trình, Cấu trúc dữ liệu & Giải thuật*).

---

## 🚀 Kiến trúc Kỹ thuật

| Thành phần | Công nghệ | Mô tả chức năng |
| :--- | :--- | :--- |
| **Data Core** | Pandas, NumPy, OULAD Dataset | Tiền xử lý, chuẩn hóa Z-score, trích xuất đặc trưng LMS & điểm số |
| **Graph Neural Network** | PyTorch, PyTorch Geometric (GATConv) | Khai thác mối quan hệ tương tác mạng lưới sinh viên cùng khóa học |
| **Ensemble Models** | XGBoost, scikit-learn Random Forest | Huấn luyện với cân bằng trọng số nhãn (`scale_pos_weight`, `class_weight`) |
| **Explainable AI (XAI)** | SHAP (TreeSHAP) | Phân tích mức đóng góp (SHAP contribution) của từng đặc trưng |
| **Pathway Engine** | Python Rule-based Knowledge Base | Sinh lộ trình học tập, checklist nhiệm vụ tuần và học liệu cứu vãn |
| **Intervention Simulator** | What-If Simulation Engine | Mô phỏng hiệu quả can thiệp học vụ: tính toán mức độ suy giảm rủi ro Before vs After |
| **Progress Tracker** | Dynamic Milestone Tracking | Theo dõi % hoàn thành nhiệm vụ và sinh phản hồi thích ứng từ Cố vấn |
| **Dossier Generator** | HTML Print-Ready Engine | Xuất hồ sơ cảnh báo và cam kết can thiệp học vụ chuẩn A4 kèm chữ ký xác nhận |
| **Backend AI API** | FastAPI, Uvicorn, Pydantic | RESTful API: `/predict`, `/simulate-intervention`, `/track-progress`, `/export-dossier` |
| **Dashboard UI** | Streamlit, Plotly Graph Objects | Dashboard 5 Tab: Dự báo XAI, Lộ trình & Tiến độ, What-If Simulator, Đồ thị GNN, Tra cứu hàng loạt |


---

## 📊 Kết quả Thực nghiệm So sánh Mô hình (Benchmark)

Đánh giá khách quan trên tập kiểm thử kiểm chứng **6,519 sinh viên**:

| Mô hình | Thuật toán | Accuracy | Precision | Recall | F1-Score | ROC-AUC |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **XGBoost Classifier** | Gradient Boosting | **86.50%** | **93.60%** | **79.90%** | **86.21%** | **94.27%** |
| **Random Forest** | Bagging Ensemble | 86.13% | 93.08% | 79.66% | 85.85% | 94.13% |
| **GNN (GATConv)** | Graph Attention Network | 63.69% | 63.60% | 71.20% | 67.18% | 69.80% |

> *Ghi chú:* GNN đạt Recall 71.20% chỉ với 3 đặc trưng tương tác LMS thuần túy và đồ thị lớp học. XGBoost và Random Forest đạt hiệu năng vượt trội khi kết hợp cả tương tác LMS lẫn kết quả các bài kiểm tra định kỳ.

---

## 🛠️ Hướng dẫn Cài đặt & Khởi chạy

### 1. Kích hoạt Môi trường Ảo & Cài đặt Thư viện
```bash
# Kích hoạt venv trên Windows PowerShell
.\venv\Scripts\Activate.ps1

# Cài đặt phụ thuộc (nếu thiết lập mới)
pip install -r requirements.txt
```

### 2. Khởi chạy Backend FastAPI AI Service
```bash
uvicorn src.api:app --reload --port 8000
```
- API Docs tương tác (Swagger UI): `http://127.0.0.1:8000/docs`

### 3. Khởi chạy Giao diện Dashboard (Streamlit)
```bash
streamlit run app.py
```
- Truy cập Dashboard tại: `http://localhost:8501`