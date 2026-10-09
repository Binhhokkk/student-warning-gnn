import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI(title="Academic Early Warning API", version="2.1")

models = {}
try:
    models["xgboost"] = joblib.load("models/xgboost_model.pkl")
    models["random_forest"] = joblib.load("models/rf_model.pkl")
    print("✅ Đã nạp thành công 2 mô hình đã cải tiến!")
except Exception as e:
    print(f"⚠️ Lỗi nạp mô hình: {e}")

class MultiModelPredictionRequest(BaseModel):
    algorithm: str = "xgboost"
    total_clicks: float
    mean_clicks: float
    active_days: float
    avg_score: float = 0.0
    assessments_completed: float = 0.0

@app.post("/predict")
def predict_warning(data: MultiModelPredictionRequest):
    algo = data.algorithm.lower()
    if algo not in models:
        raise HTTPException(status_code=400, detail="Thuật toán không hợp lệ")

    selected_model = models[algo]

    input_df = pd.DataFrame([{
        'total_clicks': data.total_clicks,
        'mean_clicks': data.mean_clicks,
        'active_days': data.active_days,
        'avg_score': data.avg_score,
        'assessments_completed': data.assessments_completed
    }])

    probs = selected_model.predict_proba(input_df)[0]
    risk_score = float(probs[1])

    # Hạ ngưỡng phát hiện cảnh báo xuống 0.35 (35%) để bắt nhạy các sinh viên nguy cơ
    prediction = 1 if risk_score >= 0.35 else 0
    status = "CẢNH BÁO HỌC VỤ" if prediction == 1 else "AN TOÀN"

    return {
        "algorithm_used": algo.upper(),
        "status": status,
        "risk_score": round(risk_score, 4),
        "prediction_label": prediction,
        "recommendation": "Cần liên hệ hỗ trợ cố vấn học tập ngay!" if prediction == 1 else "Duy trì tiến độ học tập tốt."
    }