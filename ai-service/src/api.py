import json
import os
import sys
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from src.explain import explain_prediction
from src.pathway import (
    generate_learning_pathway,
    COURSES_KNOWLEDGE_BASE,
    simulate_intervention,
    calculate_pathway_progress,
    generate_intervention_report_html
)

app = FastAPI(
    title="Hệ thống AI Cảnh báo Sớm Học vụ & Đề xuất Lộ trình Học tập (EWS Service)",
    version="3.5",
    description="Backend AI Service cung cấp API dự đoán nguy cơ học vụ đa thuật toán (XGBoost, Random Forest), giải thích XAI (SHAP), phân tích batch cho cả lớp và đề xuất lộ trình học tập cá nhân hóa."
)

import os as _os
_ALLOWED_ORIGINS = _os.environ.get(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://localhost:3000,http://localhost:5000"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_ALLOWED_ORIGINS if "PRODUCTION" in _os.environ else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

models = {}
benchmark_data = {}

def load_ai_models():
    global models, benchmark_data
    try:
        if os.path.exists("models/xgboost_model.pkl"):
            models["xgboost"] = joblib.load("models/xgboost_model.pkl")
        if os.path.exists("models/rf_model.pkl"):
            models["random_forest"] = joblib.load("models/rf_model.pkl")
        print("✓ Nạp thành công các mô hình AI!")
    except Exception as e:
        print(f"Lỗi nạp mô hình: {e}")

    try:
        if os.path.exists("models/benchmark_metrics.json"):
            with open("models/benchmark_metrics.json", "r", encoding="utf-8") as f:
                benchmark_data = json.load(f)
    except Exception as e:
        print(f"Lỗi nạp benchmark data: {e}")

load_ai_models()

# --- Pydantic Request Models ---
class StudentRiskRequest(BaseModel):
    student_id: Optional[str] = Field(default="SV2026101", description="Mã số sinh viên (MSSV)")
    student_name: Optional[str] = Field(default="Sinh viên", description="Họ và tên sinh viên")
    course_code: str = Field(default="CS201", description="Mã môn học ('CS101', 'CS102', 'CS201')")
    algorithm: str = Field(default="xgboost", description="Thuật toán AI ('xgboost' hoặc 'random_forest')")
    total_clicks: float = Field(..., ge=0.0, description="Tổng lượt click tương tác LMS")
    mean_clicks: float = Field(..., ge=0.0, description="Trung bình lượt click mỗi ngày")
    active_days: float = Field(..., ge=0.0, description="Số ngày hoạt động trên hệ thống")
    avg_score: float = Field(default=0.0, ge=0.0, le=100.0, description="Điểm trung bình các bài kiểm tra")
    assessments_completed: float = Field(default=0.0, ge=0.0, description="Số bài kiểm tra đã nộp")

class BatchPredictionRequest(BaseModel):
    algorithm: str = Field(default="xgboost", description="Thuật toán AI ('xgboost' hoặc 'random_forest')")
    students: List[StudentRiskRequest] = Field(..., min_items=1, description="Danh sách hồ sơ học vụ sinh viên")

class MultiModelPredictionRequest(BaseModel):
    algorithm: str = Field(default="xgboost", description="Thuật toán AI ('xgboost' hoặc 'random_forest')")
    course_code: str = Field(default="CS101", description="Mã môn học ('CS101', 'CS102', 'CS201')")
    total_clicks: float = Field(..., ge=0.0, description="Tổng lượt click tương tác LMS")
    mean_clicks: float = Field(..., ge=0.0, description="Trung bình lượt click mỗi ngày")
    active_days: float = Field(..., ge=0.0, description="Số ngày hoạt động trên hệ thống")
    avg_score: float = Field(default=0.0, ge=0.0, le=100.0, description="Điểm trung bình các bài kiểm tra")
    assessments_completed: float = Field(default=0.0, ge=0.0, description="Số bài kiểm tra đã nộp")

class InterventionSimulationRequest(BaseModel):
    algorithm: str = Field(default="xgboost", description="Thuật toán AI ('xgboost' hoặc 'random_forest')")
    course_code: str = Field(default="CS101", description="Mã môn học")
    original_features: Dict[str, float] = Field(..., description="Chỉ số ban đầu trước can thiệp")
    intervention_goals: Dict[str, float] = Field(..., description="Mục tiêu chỉ số sau can thiệp")

class ProgressTrackRequest(BaseModel):
    weekly_milestones: List[Dict[str, Any]] = Field(..., description="Danh sách các cột mốc tuần")
    completed_task_ids: List[str] = Field(default=[], description="Danh sách task_id hoặc task_text đã hoàn thành")

class DossierExportRequest(BaseModel):
    student_meta: Dict[str, Any] = Field(default={}, description="Thông tin MSSV, họ tên, lớp")
    prediction_result: Dict[str, Any] = Field(..., description="Kết quả phân tích nguy cơ AI")
    pathway_result: Dict[str, Any] = Field(..., description="Lộ trình học tập đề xuất")
    simulation_result: Optional[Dict[str, Any]] = Field(default=None, description="Kết quả mô phỏng What-If (nếu có)")

# --- Endpoints Bước 3 theo Kế hoạch ---

@app.get("/health", tags=["System"])
def health_check():
    """Kiểm tra sức khỏe hệ thống AI Service theo Bước 3"""
    is_ready = len(models) > 0
    # Đọc benchmark để kiểm tra tính khả dụng
    bench_available = len(benchmark_data) > 0
    return {
        "status": "healthy" if is_ready else "degraded",
        "service": "AI Academic Early Warning & Learning Pathway Service",
        "version": "3.5",
        "loaded_models": list(models.keys()),
        "models_count": len(models),
        "benchmark_available": bench_available,
        "supported_courses": list(COURSES_KNOWLEDGE_BASE.keys()),
        "supported_algorithms": ["xgboost", "random_forest"],
        "message": "AI Service sẵn sàng tiếp nhận yêu cầu phân tích nguy cơ học vụ." if is_ready else "⚠️ Không nạp được mô hình AI. Kiểm tra thư mục models/.",
        "timestamp": __import__('datetime').datetime.utcnow().isoformat() + "Z"
    }

@app.get("/", tags=["System"])
def root_status():
    return health_check()

@app.get("/courses", tags=["Academic"])
def get_courses():
    """Danh sách học phần hỗ trợ sinh lộ trình học tập cá nhân hóa"""
    return [
        {"code": code, "name": info["name"], "modules_count": len(info["modules"])}
        for code, info in COURSES_KNOWLEDGE_BASE.items()
    ]

@app.get("/benchmark", tags=["AI Model"])
def get_model_benchmark():
    """Báo cáo so sánh hiệu năng các mô hình (XGBoost, Random Forest)"""
    if benchmark_data:
        return benchmark_data
    raise HTTPException(status_code=404, detail="Chưa có dữ liệu benchmark!")

def _run_single_prediction(data: StudentRiskRequest):
    algo = data.algorithm.lower().replace(" ", "_")
    if algo not in models:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Thuật toán '{data.algorithm}' không khả dụng. Chọn: {list(models.keys())}"
        )

    selected_model = models[algo]

    # Kiểm tra và chuẩn hóa đặc trưng đầu vào
    input_df = pd.DataFrame([{
        'total_clicks': float(data.total_clicks),
        'mean_clicks': float(data.mean_clicks),
        'active_days': float(data.active_days),
        'avg_score': float(data.avg_score),
        'assessments_completed': float(data.assessments_completed)
    }])

    # 1. Dự đoán xác suất rủi ro
    try:
        probs = selected_model.predict_proba(input_df)[0]
        risk_score = float(probs[1])
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Lỗi khi thực thi mô hình AI: {str(e)}"
        )

    # 2. Giải thích XAI (SHAP & Yếu tố ảnh hưởng)
    explanation = explain_prediction(selected_model, algo, input_df, risk_score)

    # 3. Đề xuất Lộ trình học tập cá nhân hóa
    pathway = generate_learning_pathway(
        risk_level=explanation["risk_level"],
        risk_score=risk_score,
        factors=explanation["factors"],
        course_code=data.course_code
    )

    return {
        "student_id": data.student_id,
        "student_name": data.student_name,
        "course_code": data.course_code,
        "algorithm_used": algo.upper(),
        "risk_level": explanation["risk_level"],
        "status": explanation["status"],
        "risk_score": round(risk_score, 4),
        "risk_percentage": f"{risk_score * 100:.2f}%",
        "summary": explanation["summary"],
        "risk_factors": explanation["factors"],
        "learning_pathway": pathway
    }

@app.post("/predict-risk", tags=["AI Prediction"])
def predict_student_risk(data: StudentRiskRequest):
    """
    POST /predict-risk theo yêu cầu Bước 3 trong Kế hoạch.
    Tiếp nhận dữ liệu sinh viên/học phần, trả về mức nguy cơ, xác suất, yếu tố giải thích và lộ trình.
    """
    return _run_single_prediction(data)

@app.post("/predict-batch", tags=["AI Prediction"])
def predict_batch_risk(data: BatchPredictionRequest):
    """
    POST /predict-batch theo yêu cầu Bước 3 trong Kế hoạch.
    Dự đoán hàng loạt cho cả lớp/học phần, trả về danh sách chi tiết và phân bố tỷ lệ nguy cơ.
    """
    results = []
    high_count, medium_count, low_count = 0, 0, 0

    for st_req in data.students:
        st_req.algorithm = data.algorithm
        res = _run_single_prediction(st_req)
        level = res["risk_level"]
        if level == "Cao":
            high_count += 1
        elif level == "Trung bình":
            medium_count += 1
        else:
            low_count += 1
        results.append(res)

    total = len(results)
    return {
        "total_students": total,
        "algorithm_used": data.algorithm.upper(),
        "distribution": {
            "high_risk": {
                "count": high_count,
                "percentage": round((high_count / total) * 100, 1) if total > 0 else 0
            },
            "medium_risk": {
                "count": medium_count,
                "percentage": round((medium_count / total) * 100, 1) if total > 0 else 0
            },
            "low_risk": {
                "count": low_count,
                "percentage": round((low_count / total) * 100, 1) if total > 0 else 0
            }
        },
        "predictions": results
    }

# Endpoint tương thích ngược
@app.post("/predict", tags=["AI Prediction"])
def predict_warning_legacy(data: MultiModelPredictionRequest):
    req = StudentRiskRequest(
        student_id="SV-QUERY",
        course_code=data.course_code,
        algorithm=data.algorithm,
        total_clicks=data.total_clicks,
        mean_clicks=data.mean_clicks,
        active_days=data.active_days,
        avg_score=data.avg_score,
        assessments_completed=data.assessments_completed
    )
    return _run_single_prediction(req)

@app.post("/simulate-intervention", tags=["Pathway & Intervention"])
def simulate_learning_intervention(data: InterventionSimulationRequest):
    """Mô phỏng hiệu quả can thiệp học vụ: Giảm rủi ro Before vs After"""
    algo = data.algorithm.lower().replace(" ", "_")
    if algo not in models:
        raise HTTPException(
            status_code=400,
            detail=f"Thuật toán '{data.algorithm}' không khả dụng. Chọn: {list(models.keys())}"
        )
    return simulate_intervention(
        original_features=data.original_features,
        intervention_goals=data.intervention_goals,
        model=models[algo],
        algo_name=algo,
        course_code=data.course_code
    )

@app.post("/track-progress", tags=["Pathway & Intervention"])
def track_student_progress(data: ProgressTrackRequest):
    """Theo dõi tiến độ hoàn thành các nhiệm vụ tuần trong Lộ trình học tập"""
    return calculate_pathway_progress(
        weekly_milestones=data.weekly_milestones,
        completed_task_ids=data.completed_task_ids
    )

@app.post("/export-dossier", tags=["Pathway & Intervention"])
def export_dossier(data: DossierExportRequest):
    """Xuất tài liệu Hồ sơ Can thiệp Học vụ (HTML Dossier)"""
    html_content = generate_intervention_report_html(
        student_meta=data.student_meta,
        prediction_res=data.prediction_result,
        pathway_res=data.pathway_result,
        simulation_res=data.simulation_result
    )
    return {
        "mssv": data.student_meta.get("mssv", "SV-N/A"),
        "html_content": html_content
    }

@app.post("/export-dossier/html", tags=["Pathway & Intervention"])
def export_dossier_html_view(data: DossierExportRequest):
    """Trả về file HTML trực tiếp để xem trước hoặc in ấn"""
    html_content = generate_intervention_report_html(
        student_meta=data.student_meta,
        prediction_res=data.prediction_result,
        pathway_res=data.pathway_result,
        simulation_res=data.simulation_result
    )
    return Response(content=html_content, media_type="text/html; charset=utf-8")