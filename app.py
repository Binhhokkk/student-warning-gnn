import streamlit as st
import requests
import pandas as pd
import plotly.express as px

st.set_page_config(page_title="Hệ thống AI Cảnh báo Học vụ Multi-Model", page_icon="🎓", layout="wide")

API_URL = "http://127.0.0.1:8000/predict"

st.title("🎓 Hệ thống AI Cảnh báo Học vụ (Multi-Algorithm)")
st.markdown("---")

# Sidebar
st.sidebar.header("⚙️ Cấu hình Tra cứu")

selected_algo = st.sidebar.selectbox(
    "Chọn Thuật toán AI:",
    ["XGBoost", "Random Forest"]
)

st.sidebar.markdown("---")
st.sidebar.subheader("📊 Chỉ số Tương tác LMS & Điểm số")

total_clicks = st.sidebar.number_input("Tổng lượt Click (total_clicks):", min_value=0.0, value=15.0)
mean_clicks = st.sidebar.number_input("Trung bình Click/ngày (mean_clicks):", min_value=0.0, value=2.0)
active_days = st.sidebar.number_input("Số ngày hoạt động (active_days):", min_value=0.0, value=3.0)
avg_score = st.sidebar.slider("Điểm trung bình các bài test (avg_score):", 0.0, 100.0, 45.0)
assessments_completed = st.sidebar.number_input("Số bài kiểm tra đã nộp (assessments_completed):", min_value=0.0, value=1.0)

btn_predict = st.sidebar.button("🚀 Dự báo ngay", use_container_width=True)

col1, col2 = st.columns([1, 2])

if btn_predict:
    algo_key = "xgboost" if selected_algo == "XGBoost" else "random_forest"
    payload = {
        "algorithm": algo_key,
        "total_clicks": float(total_clicks),
        "mean_clicks": float(mean_clicks),
        "active_days": float(active_days),
        "avg_score": float(avg_score),
        "assessments_completed": float(assessments_completed)
    }
    
    try:
        res = requests.post(API_URL, json=payload)
        if res.status_code == 200:
            result = res.json()
            
            with col1:
                st.subheader(f"📌 Kết quả ({result['algorithm_used']})")
                risk_score = result["risk_score"]
                status = result["status"]
                
                if status == "CẢNH BÁO HỌC VỤ":
                    st.error(f"⚠️ Trạng thái: **{status}**")
                else:
                    st.success(f"✅ Trạng thái: **{status}**")
                    
                st.metric(label="Mức độ Nguy cơ (Risk Score)", value=f"{risk_score * 100:.2f}%")
                st.info(f"💡 **Khuyến nghị:** {result['recommendation']}")

            with col2:
                st.subheader("📊 Biểu đồ Mức độ Cảnh báo")
                df_chart = pd.DataFrame({
                    "Trạng thái": ["An toàn", "Nguy cơ Cảnh báo"],
                    "Xác suất": [1 - risk_score, risk_score]
                })
                fig = px.bar(
                    df_chart, x="Trạng thái", y="Xác suất", color="Trạng thái",
                    color_discrete_map={"An toàn": "#2ecc71", "Nguy cơ Cảnh báo": "#e74c3c"},
                    range_y=[0, 1], text_auto='.2%'
                )
                st.plotly_chart(fig, use_container_width=True)
        else:
            st.error(f"Lỗi kết nối API: {res.text}")
    except Exception as e:
        st.error(f"Không thể kết nối đến FastAPI Server! Đảm bảo uvicorn đang chạy.\nLỗi: {e}")