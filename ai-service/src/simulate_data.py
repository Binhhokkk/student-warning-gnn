import os
import sys
import json
import random
from datetime import datetime, timedelta

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

def generate_standard_simulated_data(output_dir="data/simulated"):
    """
    Bước 2 trong Kế hoạch: Chuẩn hóa dữ liệu mô phỏng.
    Sinh dữ liệu cho 3 học phần:
    - CS101: Nhập môn lập trình
    - CS102: Kỹ thuật lập trình
    - CS201: Cấu trúc dữ liệu
    Bao gồm 3 nhóm sinh viên:
    - Nguy cơ cao (High Risk)
    - Nguy cơ trung bình (Medium Risk - học không đều, thiếu bài tập)
    - An toàn / Tích cực (Low Risk - Safe)
    """
    os.makedirs(output_dir, exist_ok=True)
    random.seed(2026)

    # 1. Danh mục 3 học phần theo đúng phạm vi kế hoạch
    courses = [
        {
            "course_id": "CS101",
            "course_name": "Nhập môn lập trình",
            "credits": 3,
            "department": "Khoa Công nghệ Thông tin",
            "semester": "Học kỳ 1 - 2025-2026",
            "lecturer_name": "TS. Trần Đức Minh",
            "lecturer_email": "minh.td@university.edu.vn"
        },
        {
            "course_id": "CS102",
            "course_name": "Kỹ thuật lập trình",
            "credits": 3,
            "department": "Khoa Công nghệ Thông tin",
            "semester": "Học kỳ 2 - 2025-2026",
            "lecturer_name": "ThS. Hoàng Thị Lan",
            "lecturer_email": "lan.ht@university.edu.vn"
        },
        {
            "course_id": "CS201",
            "course_name": "Cấu trúc dữ liệu và Giải thuật",
            "credits": 4,
            "department": "Khoa Công nghệ Thông tin",
            "semester": "Học kỳ 2 - 2025-2026",
            "lecturer_name": "TS. Trần Đức Minh",
            "lecturer_email": "minh.td@university.edu.vn"
        }
    ]

    # 2. Danh sách sinh viên mô phỏng phong phú (45 sinh viên tiêu biểu)
    first_names = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ"]
    middle_names = ["Văn", "Thị", "Hồng", "Đức", "Minh", "Quốc", "Gia", "Thanh", "Ngọc", "Hải", "Tuấn", "Hoàng"]
    last_names = ["An", "Bình", "Cường", "Dũng", "Giang", "Hương", "Huy", "Khoa", "Linh", "Long", "Mai", "Nam", "Phúc", "Quân", "Sơn", "Tâm", "Thắng", "Trang", "Tùng", "Yến"]

    classes = ["CNTT-K18A", "CNTT-K18B", "KTPM-K18A", "KHTN-K18A"]

    students = []
    # 3 sinh viên cố định đại diện cho 3 case điển hình demo
    fixed_students = [
        {
            "student_id": "SV2026101",
            "full_name": "Nguyễn Văn An",
            "email": "sv2026101@student.edu.vn",
            "class_name": "CNTT-K18A",
            "archetype": "high_risk", # Demo SV cảnh báo đỏ môn Cấu trúc dữ liệu
            "notes": "Nhiều lần không nộp bài tập, tương tác LMS rất thấp, có nguy cơ nợ môn"
        },
        {
            "student_id": "SV2026102",
            "full_name": "Trần Thị Bình",
            "email": "sv2026102@student.edu.vn",
            "class_name": "CNTT-K18A",
            "archetype": "medium_risk", # Demo SV nguy cơ trung bình học không đều
            "notes": "Điểm quiz trung bình, số lần truy cập giảm dần giữa kỳ"
        },
        {
            "student_id": "SV2026103",
            "full_name": "Lê Hoàng Cường",
            "email": "sv2026103@student.edu.vn",
            "class_name": "CNTT-K18B",
            "archetype": "low_risk", # Demo SV an toàn xuất sắc
            "notes": "Chăm chỉ, làm đủ bài tập, tương tác LMS cao"
        }
    ]

    for fs in fixed_students:
        students.append(fs)

    # Sinh thêm 42 sinh viên đa dạng
    for i in range(104, 146):
        sid = f"SV2026{i}"
        fname = f"{random.choice(first_names)} {random.choice(middle_names)} {random.choice(last_names)}"
        cname = random.choice(classes)
        # Tỷ lệ phân bố thực tế: 25% nguy cơ cao, 35% nguy cơ trung bình, 40% an toàn
        rand_val = random.random()
        if rand_val < 0.25:
            arch = "high_risk"
            note = "Thiếu bài tập, ít truy cập LMS"
        elif rand_val < 0.60:
            arch = "medium_risk"
            note = "Học không đều, điểm kiểm tra giao động 5.0 - 6.5"
        else:
            arch = "low_risk"
            note = "Tham gia đều đặn, kết quả học tập ổn định"

        students.append({
            "student_id": sid,
            "full_name": fname,
            "email": f"{sid.lower()}@student.edu.vn",
            "class_name": cname,
            "archetype": arch,
            "notes": note
        })

    # 3. Sinh dữ liệu Đăng ký học phần (Enrollments) & Chỉ số học tập (LearningRecords)
    enrollments = []
    learning_records = []
    
    current_time = datetime.now()

    for st in students:
        arch = st["archetype"]
        # Mỗi SV đăng ký 2 đến 3 môn trong phạm vi 3 môn CS101, CS102, CS201
        assigned_courses = ["CS101", "CS102", "CS201"] if st["student_id"] == "SV2026101" else random.sample(courses, k=random.choice([2, 3]))
        if st["student_id"] == "SV2026101":
            assigned_courses = courses

        for c in assigned_courses:
            cid = c["course_id"] if isinstance(c, dict) else c
            
            # Quy định chỉ số dựa trên archetype của sinh viên cho học phần này
            # Có thể lệch nhẹ giữa các môn để phản ánh thực tế (vd môn khó CS201 rủi ro cao hơn)
            if st["student_id"] == "SV2026101" and cid == "CS201":
                # Trường hợp đặc biệt chuẩn bị cho demo: SV An có nguy cơ rất cao môn Cấu trúc dữ liệu
                total_clicks = 18.0
                mean_clicks = 1.5
                active_days = 3.0
                avg_score = 32.5
                assessments_completed = 1.0
                attendance_rate = 60.0
                assignment_missing = 3
                quiz_score = 3.5
            elif arch == "high_risk":
                total_clicks = round(random.uniform(8.0, 45.0), 1)
                mean_clicks = round(random.uniform(0.8, 2.5), 1)
                active_days = float(random.randint(2, 6))
                avg_score = round(random.uniform(25.0, 48.0), 1)
                assessments_completed = float(random.randint(0, 2))
                attendance_rate = round(random.uniform(50.0, 75.0), 1)
                assignment_missing = random.randint(2, 4)
                quiz_score = round(random.uniform(2.5, 4.8), 1)
            elif arch == "medium_risk":
                total_clicks = round(random.uniform(70.0, 180.0), 1)
                mean_clicks = round(random.uniform(2.8, 5.5), 1)
                active_days = float(random.randint(10, 22))
                avg_score = round(random.uniform(50.0, 68.0), 1)
                assessments_completed = float(random.randint(2, 4))
                attendance_rate = round(random.uniform(75.0, 88.0), 1)
                assignment_missing = random.randint(1, 2)
                quiz_score = round(random.uniform(5.0, 6.8), 1)
            else: # low_risk
                total_clicks = round(random.uniform(220.0, 520.0), 1)
                mean_clicks = round(random.uniform(6.0, 15.0), 1)
                active_days = float(random.randint(25, 50))
                avg_score = round(random.uniform(72.0, 96.0), 1)
                assessments_completed = float(random.randint(4, 6))
                attendance_rate = round(random.uniform(90.0, 100.0), 1)
                assignment_missing = 0
                quiz_score = round(random.uniform(7.5, 9.8), 1)

            enrollment_id = f"ENR_{st['student_id']}_{cid}"
            enrollments.append({
                "enrollment_id": enrollment_id,
                "student_id": st["student_id"],
                "course_id": cid,
                "semester": "HK2-2025-2026",
                "enrolled_date": "2026-01-10"
            })

            record_time = (current_time - timedelta(days=random.randint(0, 3))).strftime("%Y-%m-%d %H:%M:%S")
            learning_records.append({
                "record_id": f"REC_{st['student_id']}_{cid}",
                "student_id": st["student_id"],
                "course_id": cid,
                "total_clicks": total_clicks,
                "mean_clicks": mean_clicks,
                "active_days": active_days,
                "avg_score": avg_score,
                "assessments_completed": assessments_completed,
                "attendance_rate": attendance_rate,
                "assignment_missing": assignment_missing,
                "quiz_score": quiz_score,
                "updated_at": record_time,
                "is_simulated": True
            })

    # Lưu dữ liệu mô phỏng ra các file JSON
    courses_file = os.path.join(output_dir, "courses.json")
    students_file = os.path.join(output_dir, "students.json")
    enrollments_file = os.path.join(output_dir, "enrollments.json")
    records_file = os.path.join(output_dir, "learning_records.json")

    with open(courses_file, "w", encoding="utf-8") as f:
        json.dump(courses, f, ensure_ascii=False, indent=2)

    with open(students_file, "w", encoding="utf-8") as f:
        json.dump(students, f, ensure_ascii=False, indent=2)

    with open(enrollments_file, "w", encoding="utf-8") as f:
        json.dump(enrollments, f, ensure_ascii=False, indent=2)

    with open(records_file, "w", encoding="utf-8") as f:
        json.dump(learning_records, f, ensure_ascii=False, indent=2)

    print("=" * 60)
    print("BƯỚC 2: CHUẨN HÓA DỮ LIỆU MÔ PHỎNG THÀNH CÔNG")
    print("=" * 60)
    print(f"✓ Học phần: {len(courses)} học phần (CS101, CS102, CS201)")
    print(f"✓ Sinh viên: {len(students)} sinh viên (gồm 3 case demo cố định)")
    print(f"✓ Đăng ký học phần: {len(enrollments)} lượt đăng ký")
    print(f"✓ Hồ sơ dữ liệu học tập LMS: {len(learning_records)} bản ghi")
    print(f"✓ Đã lưu tất cả tệp JSON vào: {output_dir}")
    print("=" * 60)
    return True

if __name__ == "__main__":
    generate_standard_simulated_data()
