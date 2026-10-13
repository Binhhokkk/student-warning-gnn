from typing import List, Dict, Any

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
    
    if risk_level == "HIGH":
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

    elif risk_level == "MEDIUM":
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
            if risk_level == "HIGH" else
            ("Đề nghị gửi email nhắc nhở sinh viên theo dõi tiến độ tuần." if risk_level == "MEDIUM" else "Sinh viên có kết quả xuất sắc, không cần can thiệp.")
        )
    }

FEATURE_LABELS = {
    'total_clicks': 'Tổng lượt click tương tác LMS quá ít',
    'mean_clicks': 'Tần suất tương tác hàng ngày chưa đều đặn',
    'active_days': 'Số ngày học trên LMS quá ít (nguy cơ bỏ học)',
    'avg_score': 'Điểm kiểm tra trung bình dưới ngưỡng an toàn',
    'assessments_completed': 'Số bài tập/kiểm tra đã nộp quá ít'
}
