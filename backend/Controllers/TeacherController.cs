using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AcademicWarningApi.Data;
using AcademicWarningApi.Models;
using AcademicWarningApi.Services;
using System.Text.Json;
using ClosedXML.Excel;
using System.IO;

namespace AcademicWarningApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TeacherController : ControllerBase
    {
        private readonly AcademicDbContext _context;
        private readonly IAIServiceClient _aiClient;

        public TeacherController(AcademicDbContext context, IAIServiceClient aiClient)
        {
            _context = context;
            _aiClient = aiClient;
        }

        [HttpGet("{teacherUsername}/courses")]
        public async Task<IActionResult> GetTeacherCourses(string teacherUsername)
        {
            var teacher = await _context.Teachers
                .Include(t => t.User)
                .FirstOrDefaultAsync(t => t.User!.Username.ToLower() == teacherUsername.ToLower() || t.TeacherCode.ToLower() == teacherUsername.ToLower());

            var query = _context.CourseOfferings
                .Include(o => o.Course)
                .Include(o => o.Class)
                .Include(o => o.Teacher)
                    .ThenInclude(t => t!.User)
                .AsQueryable();

            if (teacherUsername != "admin" && teacher != null)
            {
                query = query.Where(o => o.TeacherId == teacher.TeacherId);
            }

            var offerings = await query.Select(o => new
            {
                OfferingId = o.OfferingId,
                CourseId = o.Course!.CourseCode,
                o.Course.CourseName,
                o.Course.Credits,
                ClassId = o.ClassId,
                ClassCode = o.Class != null ? o.Class.ClassCode : "",
                ClassName = o.Class != null ? o.Class.ClassName : "",
                Department = o.Teacher != null ? o.Teacher.Department : "Khoa CNTT",
                o.Semester,
                LecturerUsername = o.Teacher != null && o.Teacher.User != null ? o.Teacher.User.Username : teacherUsername,
                LecturerName = o.Teacher != null && o.Teacher.User != null ? o.Teacher.User.FullName : "TS. Trần Đức Minh",
                LecturerEmail = o.Teacher != null && o.Teacher.User != null ? o.Teacher.User.Email : ""
            }).ToListAsync();

            var courses = offerings
                .GroupBy(o => o.CourseId)
                .Select(g => new
                {
                    CourseId = g.Key,
                    CourseName = g.First().CourseName,
                    Credits = g.First().Credits,
                    Department = g.First().Department,
                    Semester = g.First().Semester,
                    LecturerUsername = g.First().LecturerUsername,
                    LecturerName = g.First().LecturerName,
                    LecturerEmail = g.First().LecturerEmail,
                    Classes = g.Select(c => new
                    {
                        c.ClassId,
                        c.ClassCode,
                        c.ClassName,
                        c.OfferingId
                    }).Distinct().ToList()
                }).ToList();

            return Ok(new { teacher = teacherUsername, courses, offerings });
        }

        [HttpGet("{teacherUsername}/course/{courseId}/classes")]
        public async Task<IActionResult> GetCourseClasses(string teacherUsername, string courseId)
        {
            if (courseId.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                var teacher = await _context.Teachers.Include(t => t.User)
                    .FirstOrDefaultAsync(t => t.User.Username.ToLower() == teacherUsername.ToLower() || t.TeacherCode.ToLower() == teacherUsername.ToLower());

                var allClasses = await (from co in _context.CourseOfferings
                                        join cl in _context.Classes on co.ClassId equals cl.ClassId
                                        where teacher == null || co.TeacherId == teacher.TeacherId
                                        select new
                                        {
                                            cl.ClassId,
                                            cl.ClassCode,
                                            cl.ClassName,
                                            co.OfferingId
                                        }).Distinct().ToListAsync();

                return Ok(new { courseId = "all", classes = allClasses });
            }

            var course = await _context.Courses
                .FirstOrDefaultAsync(c => c.CourseCode.ToLower() == courseId.ToLower() || c.CourseId.ToString() == courseId);

            if (course == null) return NotFound(new { message = "Không tìm thấy học phần" });

            var classes = await (from co in _context.CourseOfferings
                                 join cl in _context.Classes on co.ClassId equals cl.ClassId
                                 where co.CourseId == course.CourseId
                                 select new
                                 {
                                     cl.ClassId,
                                     cl.ClassCode,
                                     cl.ClassName,
                                     co.OfferingId
                                 }).Distinct().ToListAsync();

            return Ok(new { courseId = course.CourseCode, classes });
        }

        [HttpGet("{teacherUsername}/course/{courseId}/students")]
        public async Task<IActionResult> GetCourseStudents(
            string teacherUsername, 
            string courseId, 
            [FromQuery] string? classCode = null,
            [FromQuery] int? classId = null,
            [FromQuery] string algorithm = "xgboost")
        {
            var isAllCourses = courseId.Equals("all", StringComparison.OrdinalIgnoreCase);
            var teacher = await _context.Teachers.Include(t => t.User)
                .FirstOrDefaultAsync(t => t.User.Username.ToLower() == teacherUsername.ToLower() || t.TeacherCode.ToLower() == teacherUsername.ToLower());

            Course? course = null;
            if (!isAllCourses)
            {
                course = await _context.Courses
                    .FirstOrDefaultAsync(c => c.CourseCode.ToLower() == courseId.ToLower() || c.CourseId.ToString() == courseId);

                if (course == null) return NotFound(new { message = "Không tìm thấy học phần" });
            }

            var query = from e in _context.Enrollments
                        join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                        join c in _context.Courses on co.CourseId equals c.CourseId
                        join s in _context.Students on e.StudentId equals s.StudentId
                        join u in _context.Users on s.UserId equals u.UserId
                        join cl in _context.Classes on co.ClassId equals cl.ClassId
                        where isAllCourses
                            ? (teacher == null || co.TeacherId == teacher.TeacherId)
                            : (co.CourseId == course!.CourseId && (teacher == null || co.TeacherId == teacher.TeacherId))
                        select new { e, co, s, u, cl, c };

            if (!string.IsNullOrWhiteSpace(classCode) && classCode != "all")
            {
                query = query.Where(x => x.cl.ClassCode.ToLower() == classCode.ToLower());
            }
            else if (classId.HasValue && classId.Value > 0)
            {
                query = query.Where(x => x.cl.ClassId == classId.Value);
            }

            var studentsWithRecords = await query.Select(x => new
            {
                StudentId = x.s.StudentCode,
                FullName = x.u.FullName,
                ClassId = x.cl.ClassId,
                ClassCode = x.cl.ClassCode,
                ClassName = x.cl.ClassName,
                Email = x.u.Email,
                CourseId = x.c.CourseCode,
                CourseName = x.c.CourseName,
                EnrollmentId = x.e.EnrollmentId,
                Record = _context.LearningRecords
                    .Where(lr => lr.EnrollmentId == x.e.EnrollmentId)
                    .OrderByDescending(lr => lr.RecordedAt)
                    .FirstOrDefault()
            }).ToListAsync();

            var analyzedList = new List<object>();
            int highCount = 0, medCount = 0, lowCount = 0;

            foreach (var item in studentsWithRecords)
            {
                double clicks = item.Record != null ? item.Record.LMSLoginCount * 4.0 : 240.0;
                double days = item.Record?.LMSActiveDays ?? 26.0;
                double mean = days > 0 ? clicks / days : 8.0;
                double score = item.Record != null ? item.Record.QuizAvg * 10.0 : 75.0;
                double assess = item.Record != null ? (5 - item.Record.MissingAssignment) : 5.0;

                var req = new
                {
                    student_id = item.StudentId,
                    student_name = item.FullName,
                    course_code = item.CourseId,
                    algorithm = algorithm,
                    total_clicks = clicks,
                    mean_clicks = mean,
                    active_days = days,
                    avg_score = score,
                    assessments_completed = assess
                };

                JsonDocument aiRes;
                try
                {
                    aiRes = await _aiClient.PredictRiskAsync(req);
                }
                catch
                {
                    continue;
                }

                var root = aiRes.RootElement;
                string level = root.TryGetProperty("risk_level", out var rl) ? rl.GetString() ?? "Thấp" : "Thấp";
                if (level == "Cao" || level == "High") highCount++;
                else if (level == "Trung bình" || level == "Medium") medCount++;
                else lowCount++;

                var completedCount = await (from p in _context.PlanProgress
                                            join pItem in _context.LearningPlanItems on p.PlanItemId equals pItem.PlanItemId
                                            join plan in _context.LearningPlans on pItem.PlanId equals plan.PlanId
                                            where plan.EnrollmentId == item.EnrollmentId && plan.Status == "Active" && p.Status == "Completed"
                                            select p.ProgressId).CountAsync();

                analyzedList.Add(new
                {
                    enrollmentId = item.EnrollmentId,
                    studentId = item.StudentId,
                    fullName = item.FullName,
                    classId = item.ClassId,
                    classCode = item.ClassCode,
                    className = item.ClassName,
                    email = item.Email,
                    courseId = item.CourseId,
                    courseName = item.CourseName,
                    riskLevel = level,
                    riskScore = root.TryGetProperty("risk_score", out var rs) ? rs.GetDouble() : 0.2,
                    riskPercentage = root.TryGetProperty("risk_percentage", out var rp) ? rp.GetString() : "20%",
                    status = root.TryGetProperty("status", out var st) ? st.GetString() : "Bình thường",
                    summary = root.TryGetProperty("summary", out var sm) ? sm.GetString() : "",
                    metrics = new
                    {
                        totalClicks = clicks,
                        meanClicks = Math.Round(mean, 1),
                        activeDays = days,
                        avgScore = score,
                        assessmentsCompleted = assess,
                        attendanceRate = item.Record?.AttendanceRate ?? 85,
                        assignmentMissing = item.Record?.MissingAssignment ?? 0,
                        quizScore = item.Record?.QuizAvg ?? 7.5
                    },
                    riskFactors = root.TryGetProperty("risk_factors", out var rf) ? rf : default,
                    learningPathway = root.TryGetProperty("learning_pathway", out var lp) ? lp : default,
                    completedTaskCount = completedCount
                });
            }

            int total = analyzedList.Count;
            return Ok(new
            {
                courseId,
                teacher = teacherUsername,
                totalStudents = total,
                distribution = new
                {
                    high = highCount,
                    medium = medCount,
                    low = lowCount,
                    highPct = total > 0 ? Math.Round((double)highCount / total * 100, 1) : 0,
                    medPct = total > 0 ? Math.Round((double)medCount / total * 100, 1) : 0,
                    lowPct = total > 0 ? Math.Round((double)lowCount / total * 100, 1) : 0
                },
                students = analyzedList
            });
        }

        public class SimulateInterventionDto
        {
            public string student_id { get; set; } = string.Empty;
            public string? course_code { get; set; } = "CS101";
            public double attendance_rate { get; set; } = 0.8;
            public double quiz_score { get; set; } = 7.0;
            public double assignments_completed { get; set; } = 3.0;
            public double total_assignments { get; set; } = 4.0;
            public double? current_risk { get; set; }
            public Dictionary<string, float>? original_features { get; set; }
            public Dictionary<string, float>? intervention_goals { get; set; }
        }

        [HttpPost("simulate-intervention")]
        public async Task<IActionResult> SimulateIntervention([FromBody] SimulateInterventionDto dto)
        {
            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.StudentCode.ToLower() == dto.student_id.ToLower() || s.StudentId.ToString() == dto.student_id);

            var rec = student != null ? await (from e in _context.Enrollments
                                               join o in _context.CourseOfferings on e.OfferingId equals o.OfferingId
                                               join c in _context.Courses on o.CourseId equals c.CourseId
                                               join r in _context.LearningRecords on e.EnrollmentId equals r.EnrollmentId
                                               where e.StudentId == student.StudentId
                                                     && (string.IsNullOrEmpty(dto.course_code) || c.CourseCode.ToLower() == dto.course_code.ToLower())
                                               orderby r.RecordedAt descending
                                               select r).FirstOrDefaultAsync() : null;

            double origAttendance = rec?.AttendanceRate ?? 65.0;
            double origQuiz = rec != null ? rec.QuizAvg : 4.2;
            int origMissing = rec != null ? rec.MissingAssignment : 3;
            double origClicks = rec != null ? rec.LMSLoginCount * 4.0 : 120.0;
            double origDays = rec?.LMSActiveDays ?? 14.0;
            double origMean = origDays > 0 ? origClicks / origDays : 6.0;
            double origScore = origQuiz * 10.0;
            double origAssess = Math.Max(0.0, 5 - origMissing);

            // 1. Chỉ số hiện tại và chỉ số mục tiêu do giảng viên điều chỉnh (ánh xạ chuẩn về không gian đặc trưng XGBoost)
            double goalAttendance = dto.attendance_rate * 100.0;
            double goalQuiz = dto.quiz_score;
            int goalMissing = (int)Math.Max(0, 4 - dto.assignments_completed);
            double goalScore = goalQuiz * 10.0;
            double goalAssess = goalMissing == 0 ? 7.0 : (goalMissing == 1 ? 5.0 : Math.Max(1.0, 5.0 - goalMissing));
            double targetDaysFromAtt = (goalAttendance / 100.0) * 35.0;
            double goalDays = goalAttendance >= origAttendance
                ? Math.Max(origDays * (goalAttendance / Math.Max(1.0, origAttendance)), targetDaysFromAtt)
                : Math.Max(1.0, Math.Min(origDays, targetDaysFromAtt));
            double goalClicks = Math.Max(20.0, goalDays * Math.Max(goalQuiz * 1.4, 5.0));
            double goalMean = goalDays > 0 ? goalClicks / goalDays : 5.0;

            // 2. Thử gọi trực tiếp AI Service (XGBoost / Random Forest) để có dự báo máy học chuẩn xác
            try
            {
                var aiReq = new
                {
                    original_features = new
                    {
                        total_clicks = origClicks,
                        mean_clicks = origMean,
                        active_days = origDays,
                        avg_score = origScore,
                        assessments_completed = origAssess
                    },
                    intervention_goals = new
                    {
                        total_clicks = goalClicks,
                        mean_clicks = goalMean,
                        active_days = goalDays,
                        avg_score = goalScore,
                        assessments_completed = goalAssess
                    },
                    algorithm = "xgboost",
                    course_code = dto.course_code ?? "IT3011"
                };

                var aiRes = await _aiClient.SimulateInterventionAsync(aiReq);
                var root = aiRes.RootElement;
                if (root.TryGetProperty("after", out var afterElem) && afterElem.TryGetProperty("risk_score", out var rs))
                {
                    double simPct = Math.Round(rs.GetDouble() * 100, 1);
                    return Ok(new
                    {
                        status = "success",
                        new_risk_percentage = simPct,
                        simulated_risk = simPct,
                        recovery_status = root.TryGetProperty("recovery_status", out var rst) ? rst.GetString() : "",
                        status_message = root.TryGetProperty("status_message", out var sm) ? sm.GetString() : ""
                    });
                }
            }
            catch
            {
                // Fallback tính toán 2 chiều (Bidirectional) nếu AI bận
            }

            // 3. Fallback: Tính toán 2 chiều (Cả cải thiện và sa sút)
            double deltaAtt = (goalAttendance - origAttendance) / 100.0;
            double deltaQuiz = (goalQuiz - origQuiz) / 10.0;
            double deltaMiss = (origMissing - goalMissing) / 3.0; // dương là giảm nợ (tốt), âm là tăng nợ (xấu)

            // Trọng số: Nợ bài 45%, Chuyên cần 35%, Điểm Quiz 20%
            double netScore = (deltaMiss * 0.45) + (deltaAtt * 0.35) + (deltaQuiz * 0.20);
            netScore = Math.Max(-1.0, Math.Min(1.0, netScore));

            double initialRisk = dto.current_risk.HasValue && dto.current_risk.Value > 0 ? dto.current_risk.Value : 55.0;
            double simulatedRisk;

            if (netScore >= 0)
            {
                // Tích cực: giảm nguy cơ về tiệm cận 15%
                simulatedRisk = initialRisk - (netScore * (initialRisk - 15.0));
            }
            else
            {
                // Tiêu cực / Sa sút: tăng nguy cơ lên tiệm cận 99%
                simulatedRisk = initialRisk + (Math.Abs(netScore) * (99.0 - initialRisk));
            }

            simulatedRisk = Math.Max(12.0, Math.Min(99.0, Math.Round(simulatedRisk, 1)));

            return Ok(new
            {
                status = "success",
                new_risk_percentage = simulatedRisk,
                simulated_risk = simulatedRisk
            });
        }

        public record UpdateRecordDto(string StudentId, string CourseId, double TotalClicks, double ActiveDays, double AvgScore, double AssessmentsCompleted);

        [HttpPost("update-record")]
        public async Task<IActionResult> UpdateRecord([FromBody] UpdateRecordDto dto)
        {
            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.StudentCode.ToLower() == dto.StudentId.ToLower() || s.StudentId.ToString() == dto.StudentId);

            if (student == null) return NotFound(new { message = "Không tìm thấy sinh viên" });

            var enrollment = await (from e in _context.Enrollments
                                    join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                    join c in _context.Courses on co.CourseId equals c.CourseId
                                    where e.StudentId == student.StudentId &&
                                          (c.CourseCode.ToLower() == dto.CourseId.ToLower() || c.CourseId.ToString() == dto.CourseId)
                                    select e).FirstOrDefaultAsync();

            if (enrollment == null) return NotFound(new { message = "Không tìm thấy đăng ký học phần" });

            var rec = await _context.LearningRecords
                .Where(r => r.EnrollmentId == enrollment.EnrollmentId)
                .OrderByDescending(r => r.RecordedAt)
                .FirstOrDefaultAsync();

            if (rec == null)
            {
                rec = new LearningRecord { EnrollmentId = enrollment.EnrollmentId };
                _context.LearningRecords.Add(rec);
            }

            rec.LMSLoginCount = (int)(dto.TotalClicks / 4.0);
            rec.LMSActiveDays = (int)dto.ActiveDays;
            rec.QuizAvg = dto.AvgScore / 10.0;
            rec.MissingAssignment = Math.Max(0, (int)(5 - dto.AssessmentsCompleted));
            rec.RecordedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return Ok(new { status = "success", message = "Cập nhật dữ liệu học tập thành công!" });
        }

        [HttpGet("advising")]
        public async Task<IActionResult> GetAdvisingLogs([FromQuery] string? studentId)
        {
            var query = _context.SupportRecords
                .Include(r => r.Student)
                    .ThenInclude(s => s!.User)
                .Include(r => r.Teacher)
                    .ThenInclude(t => t!.User)
                .AsQueryable();

            if (!string.IsNullOrEmpty(studentId))
            {
                query = query.Where(l => l.Student!.StudentCode.ToLower() == studentId.ToLower() || l.StudentId.ToString() == studentId);
            }

            var logs = await query.OrderByDescending(l => l.SupportDate).Select(l => new
            {
                logId = l.SupportId,
                studentId = l.Student != null ? l.Student.StudentCode : "",
                studentName = l.Student != null && l.Student.User != null ? l.Student.User.FullName : "",
                lecturerUsername = l.Teacher != null && l.Teacher.User != null ? l.Teacher.User.Username : "teacher1",
                contactType = l.ContactType,
                notes = l.Content,
                actionPlan = l.ActionPlan,
                status = l.Status,
                createdAt = l.SupportDate
            }).ToListAsync();

            return Ok(new { total = logs.Count, logs });
        }

        public record CreateAdvisingLogDto(string StudentId, string CourseId, string LecturerUsername, string ContactType, string Notes, string Status);

        [HttpPost("advising")]
        public async Task<IActionResult> CreateAdvisingLog([FromBody] CreateAdvisingLogDto dto)
        {
            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.StudentCode.ToLower() == dto.StudentId.ToLower() || s.StudentId.ToString() == dto.StudentId)
                ?? await _context.Students.FirstOrDefaultAsync();

            var teacher = await _context.Teachers
                .Include(t => t.User)
                .FirstOrDefaultAsync(t => t.User!.Username.ToLower() == dto.LecturerUsername.ToLower() || t.TeacherCode.ToLower() == dto.LecturerUsername.ToLower())
                ?? await _context.Teachers.FirstOrDefaultAsync();

            if (student == null || teacher == null)
            {
                return BadRequest(new { message = "Không tìm thấy thông tin sinh viên hoặc giảng viên tương ứng." });
            }

            // MOD02 / Solution 2: Ngăn chặn xung đột quyền lợi (Conflict of Interest)
            if (student.UserId == teacher.UserId)
            {
                return BadRequest(new { message = "Quy định bảo mật (Conflict of Interest): Giảng viên không được phép tự ghi sổ tư vấn hoặc can thiệp học vụ cho chính hồ sơ học tập của bản thân!" });
            }

            var record = new SupportRecord
            {
                StudentId = student.StudentId,
                TeacherId = teacher.TeacherId,
                SupportDate = DateTime.UtcNow,
                ContactType = dto.ContactType,
                Content = dto.Notes,
                Status = string.IsNullOrEmpty(dto.Status) ? "Đang theo dõi" : dto.Status
            };

            _context.SupportRecords.Add(record);
            await _context.SaveChangesAsync();
            return Ok(new
            {
                status = "success",
                log = new
                {
                    logId = record.SupportId,
                    studentId = student.StudentCode,
                    lecturerUsername = teacher.User?.Username ?? dto.LecturerUsername,
                    contactType = record.ContactType,
                    notes = record.Content,
                    status = record.Status,
                    createdAt = record.SupportDate
                }
            });
        }

        /// <summary>
        /// MOD12-F06: Xuất danh sách sinh viên lớp học phần (hoặc tất cả học phần phụ trách) ra tệp Excel (.xlsx) cho Giảng viên
        /// </summary>
        [HttpGet("{teacherUsername}/course/{courseId}/export-excel")]
        public async Task<IActionResult> ExportCourseStudentsExcel(
            string teacherUsername,
            string courseId,
            [FromQuery] string? classCode = null)
        {
            bool isAllCourses = string.Equals(courseId, "all", StringComparison.OrdinalIgnoreCase);
            bool hasClassFilter = !string.IsNullOrWhiteSpace(classCode) && !string.Equals(classCode, "all", StringComparison.OrdinalIgnoreCase);

            var teacher = await _context.Teachers
                .Include(t => t.User)
                .FirstOrDefaultAsync(t =>
                    (t.User != null && t.User.Username.ToLower() == teacherUsername.ToLower()) ||
                    t.TeacherCode.ToLower() == teacherUsername.ToLower());

            Course? selectedCourse = null;
            IQueryable<CourseOffering> offeringsQuery = _context.CourseOfferings
                .Include(o => o.Course)
                .Include(o => o.Class)
                .Include(o => o.Teacher)
                    .ThenInclude(t => t!.User);

            if (isAllCourses)
            {
                if (teacher != null)
                {
                    offeringsQuery = offeringsQuery.Where(o => o.TeacherId == teacher.TeacherId);
                }
            }
            else
            {
                selectedCourse = await _context.Courses
                    .FirstOrDefaultAsync(c => c.CourseCode.ToLower() == courseId.ToLower() || c.CourseId.ToString() == courseId);

                if (selectedCourse == null)
                    return NotFound(new { message = "Không tìm thấy học phần!" });

                offeringsQuery = offeringsQuery.Where(o => o.CourseId == selectedCourse.CourseId);
                if (teacher != null)
                {
                    // Nếu giảng viên có phân công ở môn này thì ưu tiên lọc theo giảng viên
                    bool teacherHasOffering = await offeringsQuery.AnyAsync(o => o.TeacherId == teacher.TeacherId);
                    if (teacherHasOffering)
                    {
                        offeringsQuery = offeringsQuery.Where(o => o.TeacherId == teacher.TeacherId);
                    }
                }
            }

            if (hasClassFilter)
            {
                var cleanClass = classCode!.Trim().ToLower();
                offeringsQuery = offeringsQuery.Where(o =>
                    o.Class != null &&
                    (o.Class.ClassCode.ToLower() == cleanClass || o.Class.ClassName.ToLower().Contains(cleanClass)));
            }

            var matchingOfferings = await offeringsQuery.ToListAsync();
            var offeringIds = matchingOfferings.Select(o => o.OfferingId).ToList();

            var enrollments = await (from e in _context.Enrollments
                                     join o in _context.CourseOfferings on e.OfferingId equals o.OfferingId
                                     join c in _context.Courses on o.CourseId equals c.CourseId
                                     join cl in _context.Classes on o.ClassId equals cl.ClassId
                                     join s in _context.Students on e.StudentId equals s.StudentId
                                     join u in _context.Users on s.UserId equals u.UserId
                                     where offeringIds.Contains(e.OfferingId)
                                     select new
                                     {
                                         enrollmentId = e.EnrollmentId,
                                         studentCode = s.StudentCode,
                                         fullName = u.FullName,
                                         email = u.Email,
                                         courseCode = c.CourseCode,
                                         courseName = c.CourseName,
                                         classCode = cl.ClassCode,
                                         className = cl.ClassName
                                     }).ToListAsync();

            var rows = new List<(string StudentCode, string FullName, string Email, string CourseCode, string CourseName, string ClassLabel, double Attendance, double QuizAvg, int Missing, double RiskPercent, string Level)>();

            foreach (var en in enrollments)
            {
                var record = await _context.LearningRecords
                    .Where(r => r.EnrollmentId == en.enrollmentId)
                    .OrderByDescending(r => r.RecordedAt)
                    .FirstOrDefaultAsync();

                var assessment = await _context.RiskAssessments
                    .Where(a => a.EnrollmentId == en.enrollmentId)
                    .OrderByDescending(a => a.AssessedAt)
                    .FirstOrDefaultAsync();

                double riskPercent = assessment != null ? Math.Round(assessment.RiskProbability * 100, 1) : 45.0;
                string level = assessment?.RiskLevel ?? (riskPercent >= 70 ? "Cao" : (riskPercent >= 40 ? "Trung bình" : "Thấp"));
                string classLabel = !string.IsNullOrWhiteSpace(en.classCode) ? $"{en.classCode} ({en.className})" : en.className;

                rows.Add((
                    en.studentCode,
                    en.fullName,
                    en.email ?? "",
                    en.courseCode,
                    en.courseName,
                    classLabel,
                    record != null ? record.AttendanceRate : 85.0,
                    record != null ? record.QuizAvg : 7.0,
                    record != null ? record.MissingAssignment : 0,
                    riskPercent,
                    level
                ));
            }

            // Sắp xếp theo xác suất rớt cao nhất lên đầu (khớp giao diện web)
            rows = rows.OrderByDescending(r => r.RiskPercent).ThenBy(r => r.CourseCode).ThenBy(r => r.StudentCode).ToList();

            using var workbook = new XLWorkbook();
            var ws = workbook.Worksheets.Add("DanhSachSinhVien");

            int totalCols = 12;
            string teacherDisplay = teacher?.User?.FullName ?? teacherUsername;
            int distinctCourseCount = rows.Select(r => r.CourseCode).Distinct().Count();
            string titleText = isAllCourses
                ? $"DANH SÁCH HỌC TẬP & ĐÁNH GIÁ NGUY CƠ — TẤT CẢ {Math.Max(distinctCourseCount, matchingOfferings.Select(o => o.CourseId).Distinct().Count())} HỌC PHẦN PHỤ TRÁCH"
                : $"DANH SÁCH HỌC TẬP & ĐÁNH GIÁ NGUY CƠ HỌC PHẦN: {selectedCourse!.CourseName.ToUpper()} ({selectedCourse.CourseCode})";

            string classDisplay = hasClassFilter ? $"Lớp: {classCode}" : "Tất cả các lớp";

            ws.Cell(1, 1).Value = titleText;
            ws.Range(1, 1, 1, totalCols).Merge().Style
                .Font.SetBold().Font.SetFontSize(14).Font.SetFontColor(XLColor.Navy)
                .Alignment.SetHorizontal(XLAlignmentHorizontalValues.Center);

            ws.Cell(2, 1).Value = $"Giảng viên: {teacherDisplay} • {classDisplay} • Tổng số bản ghi: {rows.Count} • Thời điểm xuất: {DateTime.Now:dd/MM/yyyy HH:mm}";
            ws.Range(2, 1, 2, totalCols).Merge().Style
                .Font.SetItalic().Font.SetFontSize(10).Font.SetFontColor(XLColor.Gray)
                .Alignment.SetHorizontal(XLAlignmentHorizontalValues.Center);

            string[] headers =
            {
                "STT", "Mã SV", "Họ và Tên", "Email",
                "Mã HP", "Tên Học Phần", "Lớp Học Phần",
                "Chuyên Cần (%)", "Điểm Quiz (hệ 10)", "Chưa Nộp (bài)", "Xác Suất Rớt (%)", "Mức Nguy Cơ"
            };
            for (int col = 0; col < headers.Length; col++)
            {
                var cell = ws.Cell(4, col + 1);
                cell.Value = headers[col];
                cell.Style.Font.Bold = true;
                cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#1e293b");
                cell.Style.Font.FontColor = XLColor.White;
                cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            }

            int rowIdx = 5;
            for (int i = 0; i < rows.Count; i++)
            {
                var r = rows[i];
                ws.Cell(rowIdx, 1).Value = i + 1;
                ws.Cell(rowIdx, 2).Value = r.StudentCode;
                ws.Cell(rowIdx, 3).Value = r.FullName;
                ws.Cell(rowIdx, 4).Value = r.Email;
                ws.Cell(rowIdx, 5).Value = r.CourseCode;
                ws.Cell(rowIdx, 6).Value = r.CourseName;
                ws.Cell(rowIdx, 7).Value = r.ClassLabel;
                ws.Cell(rowIdx, 8).Value = r.Attendance;
                ws.Cell(rowIdx, 9).Value = r.QuizAvg;
                ws.Cell(rowIdx, 10).Value = r.Missing;
                ws.Cell(rowIdx, 11).Value = r.RiskPercent;
                ws.Cell(rowIdx, 12).Value = r.Level;

                if (r.Level == "Cao" || r.RiskPercent >= 70)
                {
                    ws.Cell(rowIdx, 11).Style.Font.Bold = true;
                    ws.Cell(rowIdx, 11).Style.Font.FontColor = XLColor.Red;
                    ws.Cell(rowIdx, 12).Style.Font.Bold = true;
                    ws.Cell(rowIdx, 12).Style.Font.FontColor = XLColor.Red;
                }
                else if (r.Level == "Trung bình" || r.RiskPercent >= 40)
                {
                    ws.Cell(rowIdx, 11).Style.Font.FontColor = XLColor.DarkOrange;
                    ws.Cell(rowIdx, 12).Style.Font.FontColor = XLColor.DarkOrange;
                }
                else
                {
                    ws.Cell(rowIdx, 11).Style.Font.FontColor = XLColor.DarkGreen;
                    ws.Cell(rowIdx, 12).Style.Font.FontColor = XLColor.DarkGreen;
                }

                rowIdx++;
            }

            ws.Columns().AdjustToContents();

            using var memoryStream = new MemoryStream();
            workbook.SaveAs(memoryStream);
            var content = memoryStream.ToArray();

            string filePrefix = isAllCourses ? "Danh_sach_tat_ca_hoc_phan" : $"Danh_sach_lop_{selectedCourse!.CourseCode}";
            return File(
                content,
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                $"{filePrefix}_{DateTime.Now:yyyyMMdd_HHmm}.xlsx"
            );
        }
    }
}
