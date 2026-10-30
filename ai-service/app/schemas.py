from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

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
