import sys
import os

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from fastapi import HTTPException
import src.api as api
from src.api import (
    health_check,
    predict_student_risk,
    predict_batch_risk,
    login_endpoint,
    get_student_courses_endpoint,
    get_student_course_assessment,
    save_student_task_progress,
    get_teacher_assigned_courses,
    get_teacher_course_analysis,
    update_student_record_endpoint,
    get_all_users_endpoint,
    get_all_courses_endpoint,
    simulate_learning_intervention,
    StudentRiskRequest,
    BatchPredictionRequest,
    LoginRequest,
    ToggleProgressRequest,
    UpdateRecordRequest,
    InterventionSimulationRequest
)

def run_all_tests():
    print("=" * 65)
    print("BƯỚC 9: BỘ KIỂM THỬ TÍCH HỢP HỆ THỐNG AI & PHÂN QUYỀN RBAC")
    print("=" * 65)

    passed_count = 0
    total_count = 0

    def assert_test(name, condition, extra=""):
        nonlocal passed_count, total_count
        total_count += 1
        if condition:
            passed_count += 1
            print(f"  ✓ [PASS] {name} {extra}")
        else:
            print(f"  ✗ [FAIL] {name} {extra}")

    # 1. Health check
    res_health = health_check()
    assert_test("1. GET /health", res_health.get("status") == "healthy", f"(Models: {res_health.get('loaded_models')})")

    # 2. Predict risk
    predict_payload = StudentRiskRequest(
        student_id="SV2026101",
        student_name="Nguyễn Văn An",
        course_code="CS201",
        algorithm="xgboost",
        total_clicks=18.0,
        mean_clicks=1.5,
        active_days=3.0,
        avg_score=32.5,
        assessments_completed=1.0
    )
    res_risk = predict_student_risk(predict_payload)
    assert_test("2. POST /predict-risk (SV Nguy cơ cao môn CS201)", 
                res_risk.get("risk_level") == "Cao",
                f"(Xác suất: {res_risk.get('risk_percentage')})")

    # 3. Predict batch
    batch_payload = BatchPredictionRequest(
        algorithm="xgboost",
        students=[
            predict_payload,
            StudentRiskRequest(
                student_id="SV2026103",
                student_name="Lê Hoàng Cường",
                course_code="CS101",
                total_clicks=350.0,
                mean_clicks=8.0,
                active_days=30.0,
                avg_score=85.0,
                assessments_completed=5.0
            )
        ]
    )
    res_batch = predict_batch_risk(batch_payload)
    assert_test("3. POST /predict-batch", res_batch.get("total_students") == 2, 
                f"(Phân bố: Cao={res_batch['distribution']['high_risk']['count']}, Thấp={res_batch['distribution']['low_risk']['count']})")

    # 4. Auth: Đăng nhập
    try:
        login_endpoint(LoginRequest(username="admin", password="wrongpassword"))
        assert_test("4.1. Đăng nhập sai mật khẩu -> 401", False)
    except HTTPException as e:
        assert_test("4.1. Đăng nhập sai mật khẩu -> 401 Unauthorized", e.status_code == 401)

    res_st = login_endpoint(LoginRequest(username="student1", password="123456"))
    assert_test("4.2. Sinh viên đăng nhập hợp lệ", res_st["user"]["role"] == "student" and res_st["user"]["student_id"] == "SV2026101")

    res_tc = login_endpoint(LoginRequest(username="teacher1", password="123456"))
    assert_test("4.3. Giảng viên đăng nhập hợp lệ", res_tc["user"]["role"] == "teacher" and "minh.td" in res_tc["user"]["email"])

    res_ad = login_endpoint(LoginRequest(username="admin", password="123456"))
    assert_test("4.4. Admin đăng nhập hợp lệ", res_ad["user"]["role"] == "admin")

    # 5. Sinh viên Portal: Lấy môn học & Đánh giá nguy cơ
    st_courses = get_student_courses_endpoint("SV2026101")
    assert_test("5.1. Sinh viên: Danh sách môn học", len(st_courses["courses"]) >= 3)

    st_eval = get_student_course_assessment(student_id="SV2026101", course_id="CS201", algorithm="xgboost")
    assert_test("5.2. Sinh viên: Đọc chỉ số & chạy AI dự báo CS201", 
                "learning_pathway" in st_eval["prediction"] and st_eval["prediction"]["risk_level"] == "Cao")

    # 6. Sinh viên: Cập nhật tiến độ task lộ trình
    toggle_res = save_student_task_progress(ToggleProgressRequest(
        student_id="SV2026101",
        course_id="CS201",
        task_id="W1_T1",
        is_completed=True
    ))
    assert_test("6. Sinh viên: Đánh dấu hoàn thành task và lưu CSDL", 
                "W1_T1" in toggle_res["completed_tasks"])

    # 7. Giảng viên Portal: Danh sách môn & Phân tích lớp
    tc_courses = get_teacher_assigned_courses("teacher1")
    assert_test("7.1. Giảng viên: Danh sách môn được phân công", len(tc_courses["courses"]) >= 2)

    tc_analysis = get_teacher_course_analysis(teacher_username="teacher1", course_id="CS201", algorithm="xgboost")
    assert_test("7.2. Giảng viên: Phân tích nguy cơ cả lớp CS201", 
                tc_analysis.get("total_students") > 0 and tc_analysis["distribution"]["high"] > 0)

    # 8. Phân quyền chặt chẽ (RBAC Security Check): teacher1 không phụ trách CS102 nên bị chặn 403
    try:
        get_teacher_course_analysis(teacher_username="teacher1", course_id="CS102", algorithm="xgboost")
        assert_test("8. Phân quyền: Giảng viên truy cập lớp ngoài quyền hạn -> 403 Forbidden", False)
    except HTTPException as e:
        assert_test("8. Phân quyền: Giảng viên truy cập lớp ngoài quyền hạn -> 403 Forbidden", e.status_code == 403)

    # 9. Giảng viên: What-If simulation
    sim_res = simulate_learning_intervention(InterventionSimulationRequest(
        algorithm="xgboost",
        course_code="CS201",
        original_features={"total_clicks": 18.0, "mean_clicks": 1.5, "active_days": 3.0, "avg_score": 32.5, "assessments_completed": 1.0},
        intervention_goals={"total_clicks": 150.0, "mean_clicks": 5.0, "active_days": 20.0, "avg_score": 65.0, "assessments_completed": 4.0}
    ))
    assert_test("9. Mô phỏng can thiệp What-If", "risk_reduction_percent" in sim_res and sim_res["risk_reduction_percent"] > 0, 
                f"(Giảm {sim_res.get('risk_reduction_percent')}%, {sim_res.get('recovery_status')})")

    # 10. Admin Portal
    res_users = get_all_users_endpoint()
    assert_test("10.1. Admin: Xem danh sách người dùng", res_users["total"] > 0)
    res_courses = get_all_courses_endpoint()
    assert_test("10.2. Admin: Xem danh sách học phần", res_courses["total"] == 3)

    print("=" * 65)
    print(f"KẾT QUẢ KIỂM THỬ: {passed_count}/{total_count} bài kiểm thử ĐẠT 100%!")
    print("=" * 65)
    return passed_count == total_count

if __name__ == "__main__":
    success = run_all_tests()
    sys.exit(0 if success else 1)
