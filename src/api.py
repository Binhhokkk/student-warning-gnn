import json
import os
import sys
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from src.explain import explain_prediction
from src.pathway import generate_learning_pathway, COURSES_KNOWLEDGE_BASE

app = FastAPI(
    title="Hệ thống AI Cảnh báo Sớm Học vụ & Đề xuất Lộ trình Học tập (EWS)",
    version="3.0",
    description="Backend API hỗ trợ dự báo nguy cơ học vụ đa thuật toán (XGBoost, Random Forest, GNN) kèm giải thích XAI (SHAP) và đề xuất lộ trình học tập cá nhân hóa."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

models = {}
benchmark_data = {}

try:
    if os.path.exists("models/xgboost_model.pkl"):
        models["xgboost"] = joblib.load("models/xgboost_model.pkl")
    if os.path.exists("models/rf_model.pkl"):
        models["random_forest"] = joblib.load("models/rf_model.pkl")
    print("Nạp thành công các mô hình AI!")
except Exception as e:
    print(f"Lỗi nạp mô hình: {e}")

try:
    if os.path.exists("models/benchmark_metrics.json"):
        with open("models/benchmark_metrics.json", "r", encoding="utf-8") as f:
            benchmark_data = json.load(f)
except Exception as e:
    print(f"Lỗi nạp benchmark data: {e}")

class MultiModelPredictionRequest(BaseModel):
    algorithm: str = Field(default="xgboost", description="Thuật toán AI ('xgboost' hoặc 'random_forest')")
    course_code: str = Field(default="CS101", description="Mã môn học ('CS101', 'CS102', 'CS201')")
    total_clicks: float = Field(..., ge=0.0, description="Tổng lượt click tương tác LMS")
    mean_clicks: float = Field(..., ge=0.0, description="Trung bình lượt click mỗi ngày")
    active_days: float = Field(..., ge=0.0, description="Số ngày hoạt động trên hệ thống")
    avg_score: float = Field(default=0.0, ge=0.0, le=100.0, description="Điểm trung bình các bài kiểm tra")
    assessments_completed: float = Field(default=0.0, ge=0.0, description="Số bài kiểm tra đã nộp")

@app.get("/")
def health_check():
    return {
        "status": "online",
        "service": "AI Academic Early Warning & Learning Pathway System",
        "version": "3.0",
        "loaded_models": list(models.keys())
    }

@app.get("/courses")
def get_courses():
    """Danh sách học phần hỗ trợ sinh lộ trình học tập cá nhân hóa"""
    return [
        {"code": code, "name": info["name"], "modules_count": len(info["modules"])}
        for code, info in COURSES_KNOWLEDGE_BASE.items()
    ]

@app.get("/benchmark")
def get_model_benchmark():
    """Báo cáo so sánh hiệu năng các mô hình (XGBoost, Random Forest, GNN)"""
    if benchmark_data:
        return benchmark_data
    raise HTTPException(status_code=404, detail="Chưa có dữ liệu benchmark!")

@app.post("/predict")
def predict_warning(data: MultiModelPredictionRequest):
    algo = data.algorithm.lower().replace(" ", "_")
    if algo not in models:
        raise HTTPException(
            status_code=400,
            detail=f"Thuật toán '{data.algorithm}' không khả dụng. Chọn: {list(models.keys())}"
        )

    selected_model = models[algo]

    input_df = pd.DataFrame([{
        'total_clicks': data.total_clicks,
        'mean_clicks': data.mean_clicks,
        'active_days': data.active_days,
        'avg_score': data.avg_score,
        'assessments_completed': data.assessments_completed
    }])

    # 1. Dự đoán xác suất nguy cơ từ mô hình
    probs = selected_model.predict_proba(input_df)[0]
    risk_score = float(probs[1])

    # 2. Giải thích XAI (SHAP & Yếu tố ảnh hưởng) - Giai đoạn 5
    explanation = explain_prediction(selected_model, algo, input_df, risk_score)

    # 3. Đề xuất Lộ trình học tập cá nhân hóa - Giai đoạn 6
    pathway = generate_learning_pathway(
        risk_level=explanation["risk_level"],
        risk_score=risk_score,
        factors=explanation["factors"],
        course_code=data.course_code
    )

    return {
        "algorithm_used": algo.upper(),
        "risk_level": explanation["risk_level"],
        "status": explanation["status"],
        "risk_score": round(risk_score, 4),
        "risk_percentage": f"{risk_score * 100:.2f}%",
        "summary": explanation["summary"],
        "risk_factors": explanation["factors"],
        "learning_pathway": pathway
    }