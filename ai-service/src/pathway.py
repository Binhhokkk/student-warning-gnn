from typing import List, Dict, Any, Optional

COURSES_KNOWLEDGE_BASE = {
    "CS101": {
        "code": "CS101",
        "name": "Nhập môn lập trình (Introduction to Programming)",
        "modules": [
            {
                "id": "M1",
                "title": "Module 1: Kiểu dữ liệu, Biến & Cú pháp cơ bản",
                "prerequisites": "Không có",
                "core_concepts": "Biến số, kiểu int/float/str, nhập xuất dữ liệu I/O, toán tử số học.",
                "practice_lab": "Lab 1: Viết chương trình tính chu vi, diện tích và chuyển đổi đơn vị.",
                "quiz_link": "Quiz 01: Trắc nghiệm cú pháp và toán tử cơ bản",
                "estimated_hours": 4
            },
            {
                "id": "M2",
                "title": "Module 2: Cấu trúc Rẽ nhánh (if/else) & Vòng lặp (for/while)",
                "prerequisites": "Module 1",
                "core_concepts": "Biểu thức điều kiện boolean, vòng lặp for đếm, while có điều kiện dừng.",
                "practice_lab": "Lab 2: Kiểm tra số nguyên tố, vẽ tam giác số, tính giai thừa.",
                "quiz_link": "Quiz 02: Phân tích luồng thực thi vòng lặp lồng nhau",
                "estimated_hours": 6
            },
            {
                "id": "M3",
                "title": "Module 3: Hàm (Functions) & Phạm vi biến (Scope)",
                "prerequisites": "Module 1, Module 2",
                "core_concepts": "Khai báo hàm, truyền tham số, giá trị trả về, biến cục bộ & toàn cục.",
                "practice_lab": "Lab 3: Tái cấu trúc mã nguồn thành các hàm mô-đun hóa.",
                "quiz_link": "Quiz 03: Truyền tham trị vs tham chiếu, cơ chế Stack Call",
                "estimated_hours": 5
            },
            {
                "id": "M4",
                "title": "Module 4: Mảng 1 chiều & Xử lý Chuỗi ký tự",
                "prerequisites": "Module 2, Module 3",
                "core_concepts": "Truy xuất chỉ số mảng, duyệt mảng, tìm kiếm tuyến tính/nhị phân, chuỗi ký tự.",
                "practice_lab": "Lab 4: Bài toán sắp xếp danh sách sinh viên theo điểm rèn luyện.",
                "quiz_link": "Quiz 04: Thao tác mảng và các lỗi tràn bộ nhớ thường gặp",
                "estimated_hours": 7
            }
        ]
    },
    "CS102": {
        "code": "CS102",
        "name": "Kỹ thuật lập trình (Programming Techniques)",
        "modules": [
            {
                "id": "M1",
                "title": "Module 1: Con trỏ & Quản lý Bộ nhớ Động",
                "prerequisites": "CS101 Toàn phần",
                "core_concepts": "Địa chỉ ô nhớ, toán tử * và &, cấp phát malloc/free/new/delete, memory leak.",
                "practice_lab": "Lab 1: Cấp phát mảng động 2 chiều và giải phóng bộ nhớ an toàn.",
                "quiz_link": "Quiz 01: Con trỏ trỏ tới con trỏ và lỗi giải phóng kép",
                "estimated_hours": 6
            },
            {
                "id": "M2",
                "title": "Module 2: Đệ quy & Giải thuật Chia để trị",
                "prerequisites": "Module 1",
                "core_concepts": "Điều kiện dừng (Base case), bước đệ quy, Tháp Hà Nội, Quick Sort / Merge Sort.",
                "practice_lab": "Lab 2: Cài đặt tìm kiếm nhị phân đệ quy và tính dãy Fibonacci có nhớ.",
                "quiz_link": "Quiz 02: Ước lượng độ sâu đệ quy và nguy cơ tràn bộ nhớ Stack Overflow",
                "estimated_hours": 7
            },
            {
                "id": "M3",
                "title": "Module 3: Kiểu dữ liệu có cấu trúc (Struct) & Thao tác File I/O",
                "prerequisites": "Module 1, Module 2",
                "core_concepts": "Định nghĩa struct, mảng struct, đọc ghi file văn bản và file nhị phân.",
                "practice_lab": "Lab 3: Xây dựng hệ thống quản lý hồ sơ sinh viên lưu file bền vững.",
                "quiz_link": "Quiz 03: Serialization dữ liệu và con trỏ file trong C/C++",
                "estimated_hours": 6
            }
        ]
    },
    "CS201": {
        "code": "CS201",
        "name": "Cấu trúc dữ liệu & Giải thuật (Data Structures & Algorithms)",
        "modules": [
            {
                "id": "M1",
                "title": "Module 1: Danh sách liên kết (Linked List), Stack & Queue",
                "prerequisites": "CS102 Con trỏ & Struct",
                "core_concepts": "Node, Single/Double Linked List, LIFO Stack, FIFO Queue.",
                "practice_lab": "Lab 1: Ứng dụng Stack khử ngoặc hợp lệ và hàng đợi mô phỏng hàng chờ.",
                "quiz_link": "Quiz 01: So sánh chi phí O(1) vs O(N) khi chèn/xóa phần tử",
                "estimated_hours": 8
            },
            {
                "id": "M2",
                "title": "Module 2: Cây nhị phân tìm kiếm (Binary Search Tree - BST)",
                "prerequisites": "Module 1",
                "core_concepts": "Định nghĩa cây nhị phân, duyệt Pre-order, In-order, Post-order, cân bằng AVL.",
                "practice_lab": "Lab 2: Cài đặt thao tác chèn, xóa và tìm kiếm trên cây BST.",
                "quiz_link": "Quiz 02: Độ phức tạp tìm kiếm trong trường hợp cây suy biến",
                "estimated_hours": 8
            },
            {
                "id": "M3",
                "title": "Module 3: Đồ thị & Các thuật toán duyệt (BFS / DFS)",
                "prerequisites": "Module 1, Module 2",
                "core_concepts": "Ma trận kề, danh sách kề, duyệt theo chiều rộng BFS, duyệt theo chiều sâu DFS.",
                "practice_lab": "Lab 3: Tìm đường đi ngắn nhất trong mê cung và tìm thành phần liên thông.",
                "quiz_link": "Quiz 03: Ứng dụng đồ thị trong mạng xã hội và phân loại liên kết",
                "estimated_hours": 9
            }
        ]
    }
}

def generate_learning_pathway(
    risk_level: str,
    risk_score: float,
    factors: List[Dict[str, Any]],
    course_code: str = "CS101"
) -> Dict[str, Any]:
    """
    Sinh lộ trình học tập cá nhân hóa tự động dựa trên mức độ nguy cơ và các lỗ hổng học vụ.
    """
    course = COURSES_KNOWLEDGE_BASE.get(course_code, COURSES_KNOWLEDGE_BASE["CS101"])
    modules = course["modules"]

    # Phân tích nguyên nhân cốt lõi nhất từ SHAP
    top_negative_factors = [f for f in factors if f.get("shap_value", 0) > 0]
    primary_issue = top_negative_factors[0]["feature"] if top_negative_factors else "avg_score"

    # 1. Hành động khẩn cấp trong 24 giờ đầu
    immediate_actions = []
    if primary_issue == "assessments_completed":
        immediate_actions = [
            "Kiểm tra ngay cổng LMS để liệt kê tất cả bài kiểm tra / Lab đã quá hạn hoặc sắp đến hạn.",
            "Liên hệ Giảng viên bộ môn hoặc Trợ giảng xin mở lại bài nộp bù hoặc làm bài cứu điểm.",
            "Dành tối thiểu 2 giờ làm bài Quiz tự luyện của học phần để bù đắp điểm chuyên cần."
        ]
    elif primary_issue == "avg_score":
        immediate_actions = [
            "Xem lại chi tiết bài kiểm tra điểm thấp nhất để ghi chú lại 3 lỗi sai căn bản.",
            "Tải và đọc lại tóm tắt lý thuyết của Module 1 và Module 2 trong kho học liệu.",
            "Đăng ký tham gia buổi phụ đạo học vụ 1-1 với Cố vấn học tập (Academic Advisor)."
        ]
    elif primary_issue in ["active_days", "total_clicks"]:
        immediate_actions = [
            "Đăng nhập cổng LMS ngay hôm nay, tải toàn bộ Slide bài giảng và đề cương chi tiết.",
            "Cài đặt lịch nhắc nhở học tập cố định 45 phút mỗi tối trên điện thoại/Google Calendar.",
            "Tham gia diễn đàn trao đổi của lớp để đặt câu hỏi về các phần kiến thức chưa hiểu."
        ]
    else:
        immediate_actions = [
            "Duy trì thói quen học tập và ôn tập trước các chủ đề tiếp theo.",
            "Thử sức với các bài tập nâng cao (Challenge Tasks) trong kho học liệu.",
            "Tham gia nhóm học tập để hỗ trợ các bạn cùng khóa."
        ]

    # 2. Xây dựng Kế hoạch theo tuần (Weekly Pathway Milestones)
    weekly_milestones = []
    
    if risk_level in ["HIGH", "Cao"]:
        plan_title = f"Lộ trình Phục hồi Học vụ Khẩn cấp (4 Tuần) - Môn: {course['name']}"
        total_hours = sum(m["estimated_hours"] for m in modules) + 6

        weekly_milestones.append({
            "week": 1,
            "theme": "Cứu vãn nền tảng & Khởi động lại tương tác",
            "focus_module": modules[0]["title"],
            "target_hours": modules[0]["estimated_hours"] + 2,
            "tasks": [
                f"Ôn tập toàn bộ lý thuyết cốt lõi: {modules[0]['core_concepts']}",
                f"Thực hành lại bài: {modules[0]['practice_lab']}",
                "Đăng nhập LMS tối thiểu 4 ngày/tuần, mỗi buổi đọc tài liệu ít nhất 30 phút.",
                "Gặp Cố vấn học tập để ký cam kết tiến độ phục hồi."
            ],
            "resources": [modules[0]["quiz_link"], "Slide bài giảng tóm tắt tuần 1-3"]
        })

        if len(modules) > 1:
            weekly_milestones.append({
                "week": 2,
                "theme": "Gia cố kỹ năng thực hành & Luyện giải bài tập",
                "focus_module": modules[1]["title"],
                "target_hours": modules[1]["estimated_hours"] + 2,
                "tasks": [
                    f"Học chuyên sâu: {modules[1]['core_concepts']}",
                    f"Hoàn thành trọn vẹn: {modules[1]['practice_lab']}",
                    f"Vượt qua bài trắc nghiệm: {modules[1]['quiz_link']} với điểm số >= 70%",
                    "Tham gia thảo luận cùng nhóm bạn cùng lớp trên diễn đàn học tập."
                ],
                "resources": [modules[1]["quiz_link"], "Kho video hướng dẫn bài tập thực hành"]
            })

        if len(modules) > 2:
            weekly_milestones.append({
                "week": 3,
                "theme": "Bứt phá điểm số & Giải quyết bài toán tổng hợp",
                "focus_module": modules[2]["title"],
                "target_hours": modules[2]["estimated_hours"] + 1,
                "tasks": [
                    f"Nghiên cứu chủ đề: {modules[2]['core_concepts']}",
                    f"Hoàn thành bài tập Lab tổng hợp: {modules[2]['practice_lab']}",
                    "Tự kiểm tra tiến độ với đề thi thử giữa kỳ trên hệ thống LMS."
                ],
                "resources": [modules[2]["quiz_link"], "Đề thi mẫu giữa kỳ kèm lời giải"]
            })

        weekly_milestones.append({
            "week": 4,
            "theme": "Đánh giá lại toàn diện & Về đích an toàn",
            "focus_module": "Tổng kết học phần & Thi thử cuối kỳ",
            "target_hours": 6,
            "tasks": [
                "Nộp bổ sung tất cả bài tập lớn / bài kiểm tra còn thiếu theo thỏa thuận.",
                "Chạy lại dự báo AI trên hệ thống để xác nhận chỉ số nguy cơ đã giảm về vùng An toàn (< 35%).",
                "Báo cáo kết quả cải thiện với Cố vấn học tập."
            ],
            "resources": ["Bộ đề ôn tập tổng hợp cuối khóa", "Cẩm nang ôn thi không trượt môn"]
        })

    elif risk_level in ["MEDIUM", "Trung bình"]:
        plan_title = f"Kế hoạch Củng cố & Nâng cao Điểm số (3 Tuần) - Môn: {course['name']}"
        total_hours = sum(m["estimated_hours"] for m in modules[:2]) + 4

        weekly_milestones.append({
            "week": 1,
            "theme": "Bù đắp lỗ hổng kiến thức & Tăng nhịp độ học tập",
            "focus_module": modules[0]["title"],
            "target_hours": modules[0]["estimated_hours"],
            "tasks": [
                f"Làm lại bài: {modules[0]['practice_lab']}",
                "Tăng số ngày truy cập LMS lên ít nhất 4 ngày/tuần.",
                "Hoàn thành các bài tập chưa đạt điểm tối đa."
            ],
            "resources": [modules[0]["quiz_link"]]
        })

        if len(modules) > 1:
            weekly_milestones.append({
                "week": 2,
                "theme": "Thực hành ứng dụng & Làm chủ kỹ năng",
                "focus_module": modules[1]["title"],
                "target_hours": modules[1]["estimated_hours"],
                "tasks": [
                    f"Hoàn thành {modules[1]['practice_lab']}",
                    f"Thực hiện {modules[1]['quiz_link']} đạt >= 80 điểm."
                ],
                "resources": [modules[1]["quiz_link"]]
            })

        weekly_milestones.append({
            "week": 3,
            "theme": "Bứt phá lên nhóm Khá/Giỏi",
            "focus_module": "Ôn tập trọng tâm",
            "target_hours": 5,
            "tasks": [
                "Làm bài thi thử trên LMS.",
                "Kiểm tra lại chỉ số học vụ để duy trì phong độ."
            ],
            "resources": ["Đề cương ôn tập chi tiết"]
        })

    else:
        plan_title = f"Lộ trình Phát triển Nâng cao & Điểm Giỏi - Môn: {course['name']}"
        total_hours = 12
        weekly_milestones.append({
            "week": 1,
            "theme": "Chinh phục bài toán nâng cao",
            "focus_module": "Chuyên đề mở rộng",
            "target_hours": 4,
            "tasks": [
                "Nghiên cứu tài liệu tham khảo quốc tế (LeetCode / HackerRank / Codeforces).",
                "Tham gia hỗ trợ các bạn trong nhóm học tập."
            ],
            "resources": ["Kho bài tập nâng cao thuật toán"]
        })
        weekly_milestones.append({
            "week": 2,
            "theme": "Xây dựng dự án ứng dụng thực tế (Mini Project)",
            "focus_module": "Mini Project",
            "target_hours": 6,
            "tasks": [
                "Áp dụng kiến thức học phần để xây dựng ứng dụng thực tế hoàn chỉnh.",
                "Chuẩn bị cho mục tiêu đạt điểm Xuất sắc (Distinction)."
            ],
            "resources": ["Github template mẫu"]
        })

    return {
        "course_code": course["code"],
        "course_name": course["name"],
        "plan_title": plan_title,
        "risk_level": risk_level,
        "risk_score_percent": round(risk_score * 100, 2),
        "total_estimated_hours": total_hours,
        "primary_bottleneck": FEATURE_LABELS.get(primary_issue, primary_issue),
        "immediate_actions_24h": immediate_actions,
        "weekly_milestones": weekly_milestones,
        "advisor_recommendation": (
            "⚠️ Yêu cầu Cố vấn học tập hẹn gặp trực tiếp sinh viên trong tuần này để trao đổi và giám sát lộ trình."
            if risk_level in ["HIGH", "Cao"] else
            ("Đề nghị gửi email nhắc nhở sinh viên theo dõi tiến độ tuần." if risk_level in ["MEDIUM", "Trung bình"] else "Sinh viên có kết quả xuất sắc, không cần can thiệp.")
        )
    }

FEATURE_LABELS = {
    'total_clicks': 'Tổng lượt click tương tác LMS quá ít',
    'mean_clicks': 'Tần suất tương tác hàng ngày chưa đều đặn',
    'active_days': 'Số ngày học trên LMS quá ít (nguy cơ bỏ học)',
    'avg_score': 'Điểm kiểm tra trung bình dưới ngưỡng an toàn',
    'assessments_completed': 'Số bài tập/kiểm tra đã nộp quá ít'
}


def simulate_intervention(
    original_features: Dict[str, float],
    intervention_goals: Dict[str, float],
    model: Any,
    algo_name: str = "xgboost",
    course_code: str = "CS101"
) -> Dict[str, Any]:
    """
    Mô phỏng hiệu quả can thiệp (What-If Simulation):
    So sánh xác suất rủi ro và lộ trình học tập Trước (Before) và Sau (After) khi sinh viên đạt mục tiêu học vụ.
    """
    import pandas as pd
    from src.explain import explain_prediction

    cols = ['total_clicks', 'mean_clicks', 'active_days', 'avg_score', 'assessments_completed']
    
    # 1. Trạng thái ban đầu (Before Intervention)
    df_before = pd.DataFrame([{c: float(original_features.get(c, 0.0)) for c in cols}])
    before_prob = float(model.predict_proba(df_before)[0][1])
    before_explain = explain_prediction(model, algo_name, df_before, before_prob)
    
    # 2. Trạng thái sau can thiệp (After Intervention)
    df_after = pd.DataFrame([{c: float(intervention_goals.get(c, original_features.get(c, 0.0))) for c in cols}])
    after_prob = float(model.predict_proba(df_after)[0][1])
    after_explain = explain_prediction(model, algo_name, df_after, after_prob)
    
    # 3. Tính toán mức độ cải thiện
    risk_reduction = before_prob - after_prob
    reduction_percent = round(risk_reduction * 100, 2)
    
    if after_prob < 0.35:
        recovery_status = "HOÀN TOÀN AN TOÀN"
        status_msg = "Mục tiêu can thiệp giúp sinh viên thoát hoàn toàn khỏi vùng nguy cơ (về ngưỡng An toàn)!"
    elif after_prob < before_prob:
        recovery_status = "CẢI THIỆN ĐÁNG KỂ"
        status_msg = "Mức độ rủi ro giảm rõ rệt, sinh viên đã chuyển biến tích cực."
    else:
        recovery_status = "CHƯA ĐẠT KỲ VỌNG"
        status_msg = "Mục tiêu chưa đủ lớn để tạo ra bước ngoặt an toàn. Cần nâng cao chỉ số học vụ hơn."
        
    # Chi tiết biến động từng chỉ số
    metric_changes = []
    metric_names = {
        'total_clicks': ('Tổng lượt click LMS', 'clicks'),
        'mean_clicks': ('Tần suất click/ngày', 'clicks/ngày'),
        'active_days': ('Số ngày hoạt động LMS', 'ngày'),
        'avg_score': ('Điểm trung bình kiểm tra', 'điểm'),
        'assessments_completed': ('Số bài kiểm tra đã nộp', 'bài')
    }
    
    for c in cols:
        v_orig = float(original_features.get(c, 0.0))
        v_goal = float(intervention_goals.get(c, v_orig))
        diff = v_goal - v_orig
        lbl, unit = metric_names.get(c, (c, ''))
        metric_changes.append({
            "feature": c,
            "label": lbl,
            "unit": unit,
            "before": v_orig,
            "after": v_goal,
            "change": round(diff, 2),
            "improved": diff > 0
        })

    # Lộ trình học tập mới sau can thiệp
    new_pathway = generate_learning_pathway(
        risk_level=after_explain["risk_level"],
        risk_score=after_prob,
        factors=after_explain["factors"],
        course_code=course_code
    )

    return {
        "before": {
            "risk_score": round(before_prob, 4),
            "risk_percentage": f"{before_prob * 100:.2f}%",
            "risk_level": before_explain["risk_level"],
            "status": before_explain["status"]
        },
        "after": {
            "risk_score": round(after_prob, 4),
            "risk_percentage": f"{after_prob * 100:.2f}%",
            "risk_level": after_explain["risk_level"],
            "status": after_explain["status"]
        },
        "risk_reduction_percent": reduction_percent,
        "recovery_status": recovery_status,
        "status_message": status_msg,
        "metric_changes": metric_changes,
        "updated_pathway": new_pathway
    }


def calculate_pathway_progress(
    weekly_milestones: List[Dict[str, Any]],
    completed_task_ids: List[str]
) -> Dict[str, Any]:
    """
    Theo dõi tiến độ hoàn thành các nhiệm vụ trong Lộ trình học tập (Student Progress Tracker)
    """
    total_tasks = 0
    completed_count = 0
    weeks_progress = []

    for m in weekly_milestones:
        w_tasks = m.get("tasks", [])
        w_total = len(w_tasks)
        w_completed = 0
        tasks_status = []

        for idx, task in enumerate(w_tasks):
            task_key = f"w{m['week']}_t{idx}"
            is_done = (task_key in completed_task_ids) or (task in completed_task_ids)
            if is_done:
                w_completed += 1
            tasks_status.append({
                "task_id": task_key,
                "task_text": task,
                "completed": is_done
            })

        total_tasks += w_total
        completed_count += w_completed
        w_pct = round((w_completed / w_total * 100), 1) if w_total > 0 else 0.0

        weeks_progress.append({
            "week": m["week"],
            "theme": m["theme"],
            "focus_module": m["focus_module"],
            "total_tasks": w_total,
            "completed_tasks": w_completed,
            "completion_percentage": w_pct,
            "tasks": tasks_status
        })

    overall_pct = round((completed_count / total_tasks * 100), 1) if total_tasks > 0 else 0.0

    if overall_pct >= 100.0:
        feedback = "🏆 Xuất sắc! Sinh viên đã hoàn thành toàn bộ lộ trình phục hồi. Nguy cơ học vụ đã được giải quyết triệt để."
        alert_type = "success"
    elif overall_pct >= 70.0:
        feedback = "🌟 Tiến độ rất khả quan (trên 70%). Tiếp tục duy trì nhịp độ hoàn thiện các hạng mục còn lại."
        alert_type = "info"
    elif overall_pct >= 40.0:
        feedback = "⚡ Đang tiến triển ở mức trung bình. Cần tập trung hoàn thành các bài Lab thực hành trước hạn."
        alert_type = "warning"
    else:
        feedback = "⚠️ Tiến độ chậm (dưới 40%). Cố vấn học tập cần lập tức liên hệ nhắc nhở và hỗ trợ tháo gỡ khó khăn."
        alert_type = "error"

    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_count,
        "remaining_tasks": total_tasks - completed_count,
        "overall_percentage": overall_pct,
        "advisor_feedback": feedback,
        "alert_type": alert_type,
        "weeks_progress": weeks_progress
    }


def generate_intervention_report_html(
    student_meta: Dict[str, Any],
    prediction_res: Dict[str, Any],
    pathway_res: Dict[str, Any],
    simulation_res: Optional[Dict[str, Any]] = None
) -> str:
    """
    Sinh tài liệu Hồ sơ Can thiệp Học vụ (Academic Intervention Dossier) định dạng HTML chuyên nghiệp,
    sẵn sàng in ấn (A4) hoặc lưu trữ hồ sơ công tác sinh viên.
    """
    mssv = student_meta.get("mssv", "SV-2026-N/A")
    full_name = student_meta.get("full_name", "Sinh viên Học vụ")
    course_name = pathway_res.get("course_name", "Học phần LMS")
    risk_score_str = prediction_res.get("risk_percentage", "N/A")
    risk_level = prediction_res.get("risk_level", "HIGH")
    algo_used = prediction_res.get("algorithm_used", "XGBoost")

    color_theme = "#DC2626" if risk_level == "HIGH" else ("#D97706" if risk_level == "MEDIUM" else "#059669")

    # Factors rows
    factors_html = ""
    for f in prediction_res.get("risk_factors", []):
        color = "#DC2626" if f.get("impact") == "TĂNG NGUY CƠ" else "#059669"
        factors_html += f"""
        <tr>
            <td style="padding: 8px 12px; border: 1px solid #E5E7EB; font-weight: 600;">{f.get('label')}</td>
            <td style="padding: 8px 12px; border: 1px solid #E5E7EB; text-align: center;">{f.get('value')}</td>
            <td style="padding: 8px 12px; border: 1px solid #E5E7EB; text-align: center; color: {color}; font-weight: 700;">{f.get('shap_value', 0):+.4f}</td>
            <td style="padding: 8px 12px; border: 1px solid #E5E7EB; color: {color};">{f.get('impact')}</td>
            <td style="padding: 8px 12px; border: 1px solid #E5E7EB; font-size: 0.9em;">{f.get('description')}</td>
        </tr>
        """

    # 24h immediate actions
    actions_html = "".join([f"<li style='margin-bottom: 6px;'>{act}</li>" for act in pathway_res.get("immediate_actions_24h", [])])

    # Milestones
    milestones_html = ""
    for m in pathway_res.get("weekly_milestones", []):
        tasks_list = "".join([f"<li style='margin-bottom: 4px;'>{t}</li>" for t in m.get("tasks", [])])
        res_list = "".join([f"<span style='display:inline-block; background:#EFF6FF; color:#1D4ED8; padding:3px 8px; border-radius:4px; font-size:0.85em; margin-right:6px;'>{r}</span>" for r in m.get("resources", [])])
        milestones_html += f"""
        <div style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 14px; margin-bottom: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #E5E7EB; padding-bottom: 6px; margin-bottom: 8px;">
                <strong style="color: #1F2937; font-size: 1.05em;">Tuần {m.get('week')}: {m.get('theme')}</strong>
                <span style="background: #E0E7FF; color: #3730A3; font-weight: 600; padding: 2px 8px; border-radius: 12px; font-size: 0.85em;">Thời lượng: {m.get('target_hours')}h</span>
            </div>
            <div style="font-size: 0.9em; color: #4B5563; margin-bottom: 6px;"><strong>Trọng tâm:</strong> {m.get('focus_module')}</div>
            <ul style="margin: 0; padding-left: 20px; font-size: 0.9em; color: #374151;">
                {tasks_list}
            </ul>
            <div style="margin-top: 8px;">{res_list}</div>
        </div>
        """

    # What-If section if exists
    simulation_html = ""
    if simulation_res:
        before = simulation_res.get("before", {})
        after = simulation_res.get("after", {})
        red_pct = simulation_res.get("risk_reduction_percent", 0.0)
        simulation_html = f"""
        <div style="margin-top: 24px; padding: 16px; background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 8px;">
            <h3 style="margin-top:0; color: #065F46;">🎯 Dự Báo Can Thiệp & Mục Tiêu Phục Hồi (What-If Simulation)</h3>
            <p style="margin: 4px 0 12px; font-size: 0.95em; color: #047857;">{simulation_res.get('status_message')}</p>
            <table style="width: 100%; border-collapse: collapse; background: white; font-size: 0.9em;">
                <tr style="background: #F3F4F6;">
                    <th style="padding: 8px; border: 1px solid #D1D5DB;">Chỉ Số Đánh Giá</th>
                    <th style="padding: 8px; border: 1px solid #D1D5DB; text-align: center;">Hiện Tại (Trước Can Thiệp)</th>
                    <th style="padding: 8px; border: 1px solid #D1D5DB; text-align: center;">Mục Tiêu (Sau Can Thiệp)</th>
                    <th style="padding: 8px; border: 1px solid #D1D5DB; text-align: center;">Mức Độ Cải Thiện</th>
                </tr>
                <tr>
                    <td style="padding: 8px; border: 1px solid #D1D5DB; font-weight:600;">Xác suất Nguy cơ</td>
                    <td style="padding: 8px; border: 1px solid #D1D5DB; text-align: center; color: #DC2626; font-weight: 700;">{before.get('risk_percentage')}</td>
                    <td style="padding: 8px; border: 1px solid #D1D5DB; text-align: center; color: #059669; font-weight: 700;">{after.get('risk_percentage')}</td>
                    <td style="padding: 8px; border: 1px solid #D1D5DB; text-align: center; color: #059669; font-weight: 700;">▼ Giảm {red_pct}%</td>
                </tr>
                <tr>
                    <td style="padding: 8px; border: 1px solid #D1D5DB; font-weight:600;">Phân loại Trạng thái</td>
                    <td style="padding: 8px; border: 1px solid #D1D5DB; text-align: center;">{before.get('status')}</td>
                    <td style="padding: 8px; border: 1px solid #D1D5DB; text-align: center; font-weight: 600; color: #059669;">{after.get('status')}</td>
                    <td style="padding: 8px; border: 1px solid #D1D5DB; text-align: center; font-weight: 600;">{simulation_res.get('recovery_status')}</td>
                </tr>
            </table>
        </div>
        """

    html_content = f"""<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <title>Hồ Sơ Can Thiệp Học Vụ - {mssv}</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            color: #1F2937;
            background: #F3F4F6;
            margin: 0;
            padding: 24px;
        }}
        .container {{
            max-width: 900px;
            margin: 0 auto;
            background: #FFFFFF;
            padding: 36px 48px;
            border-radius: 12px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }}
        .header {{
            text-align: center;
            border-bottom: 2px solid #E5E7EB;
            padding-bottom: 20px;
            margin-bottom: 24px;
        }}
        .univ-title {{
            font-size: 1.1em;
            font-weight: 700;
            text-transform: uppercase;
            color: #1E3A8A;
            margin: 0;
        }}
        .doc-title {{
            font-size: 1.6em;
            font-weight: 800;
            color: #111827;
            margin: 12px 0 6px;
        }}
        .badge {{
            display: inline-block;
            padding: 6px 16px;
            border-radius: 20px;
            font-weight: 700;
            font-size: 0.95em;
            color: white;
            background: {color_theme};
        }}
        .section-title {{
            font-size: 1.2em;
            font-weight: 700;
            color: #1E3A8A;
            border-left: 4px solid #2563EB;
            padding-left: 10px;
            margin: 24px 0 12px;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 16px;
        }}
        @media print {{
            body {{ background: white; padding: 0; }}
            .container {{ box-shadow: none; padding: 0; }}
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="univ-title">TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN • PHÒNG CÔNG TÁC SINH VIÊN & ĐÀO TẠO</div>
            <div style="font-size: 0.9em; color: #6B7280; margin-top: 4px;">HỆ THỐNG AI CẢNH BÁO SỚM HỌC VỤ & PHỤC HỒI TIẾN ĐỘ (EWS)</div>
            <h1 class="doc-title">HỒ SƠ CẢNH BÁO HỌC VỤ & LỘ TRÌNH CAN THIỆP</h1>
            <div class="badge">{prediction_res.get('status', 'CẢNH BÁO HỌC VỤ')}</div>
        </div>

        <div class="section-title">1. Thông Tin Sinh Viên & Hồ Sơ Học Phần</div>
        <table>
            <tr>
                <td style="width: 25%; font-weight: 600; padding: 6px 0;">Mã số sinh viên:</td>
                <td style="width: 25%; color: #1D4ED8; font-weight: 700;">{mssv}</td>
                <td style="width: 25%; font-weight: 600; padding: 6px 0;">Họ và tên:</td>
                <td style="width: 25%; font-weight: 600;">{full_name}</td>
            </tr>
            <tr>
                <td style="font-weight: 600; padding: 6px 0;">Học phần theo dõi:</td>
                <td colspan="3"><strong>{course_name}</strong></td>
            </tr>
            <tr>
                <td style="font-weight: 600; padding: 6px 0;">Mô hình AI dự báo:</td>
                <td>{algo_used}</td>
                <td style="font-weight: 600; padding: 6px 0;">Xác suất Nguy cơ:</td>
                <td><strong style="color: {color_theme}; font-size: 1.1em;">{risk_score_str}</strong></td>
            </tr>
        </table>

        <div class="section-title">2. Phân Tích Nguyên Nhân Cốt Lõi (Explainable AI - TreeSHAP)</div>
        <table>
            <thead>
                <tr style="background: #F3F4F6;">
                    <th style="padding: 8px 12px; border: 1px solid #E5E7EB; text-align: left;">Đặc Trưng Hành Vi LMS</th>
                    <th style="padding: 8px 12px; border: 1px solid #E5E7EB;">Giá Trị</th>
                    <th style="padding: 8px 12px; border: 1px solid #E5E7EB;">SHAP Value</th>
                    <th style="padding: 8px 12px; border: 1px solid #E5E7EB;">Tác Động</th>
                    <th style="padding: 8px 12px; border: 1px solid #E5E7EB; text-align: left;">Nhận Xét Học Vụ</th>
                </tr>
            </thead>
            <tbody>
                {factors_html}
            </tbody>
        </table>

        <div class="section-title">3. Hành Động Khẩn Cấp Trong 24 Giờ Đầu</div>
        <div style="background: #FFF1F2; border-left: 4px solid #E11D48; padding: 14px 18px; border-radius: 6px;">
            <ul style="margin: 0; padding-left: 18px; color: #9F1239; font-weight: 600;">
                {actions_html}
            </ul>
        </div>

        <div class="section-title">4. Kế Hoạch Lộ Trình Can Thiệp Từng Tuần</div>
        <p style="margin: 0 0 12px; color: #4B5563; font-size: 0.95em;">
            <strong>Mục tiêu:</strong> {pathway_res.get('plan_title')} | <strong>Tổng thời lượng:</strong> {pathway_res.get('total_estimated_hours')} giờ học.
        </p>
        {milestones_html}

        {simulation_html}

        <div class="section-title">5. Cam Kết Học Vụ & Xác Nhận</div>
        <div style="margin-top: 16px; display: flex; justify-content: space-between; text-align: center;">
            <div style="width: 45%;">
                <p style="margin: 0; font-weight: 700; color: #374151;">SINH VIÊN ĐƯỢC CẢNH BÁO</p>
                <p style="margin: 4px 0 60px; font-size: 0.85em; color: #6B7280;">(Ký, ghi rõ họ tên và cam kết thực hiện)</p>
                <p style="margin: 0; font-weight: 600;">{full_name}</p>
            </div>
            <div style="width: 45%;">
                <p style="margin: 0; font-weight: 700; color: #374151;">CỐ VẤN HỌC TẬP PHỤ TRÁCH</p>
                <p style="margin: 4px 0 60px; font-size: 0.85em; color: #6B7280;">(Ký, ghi rõ họ tên và phê duyệt lộ trình)</p>
                <p style="margin: 0; font-weight: 600;">Ban Cố vấn Học vụ Khoa</p>
            </div>
        </div>
        <div style="margin-top: 30px; border-top: 1px dashed #D1D5DB; padding-top: 10px; font-size: 0.8em; color: #9CA3AF; text-align: center;">
            Hệ thống AI Cảnh báo Sớm Học vụ (EWS) • Xuất tự động từ nền tảng hỗ trợ sinh viên • Mã tài liệu: EWS-DOC-{mssv}
        </div>
    </div>
</body>
</html>
"""
    return html_content

