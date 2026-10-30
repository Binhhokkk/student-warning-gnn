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
                .Include(o => o.Teacher)
                    .ThenInclude(t => t!.User)
                .AsQueryable();

            if (teacherUsername != "admin" && teacher != null)
            {
                query = query.Where(o => o.TeacherId == teacher.TeacherId);
            }

            var courses = await query.Select(o => new
            {
                CourseId = o.Course!.CourseCode,
                o.Course.CourseName,
                o.Course.Credits,
                Department = o.Teacher != null ? o.Teacher.Department : "Khoa CNTT",
                o.Semester,
                LecturerUsername = o.Teacher != null && o.Teacher.User != null ? o.Teacher.User.Username : teacherUsername,
                LecturerName = o.Teacher != null && o.Teacher.User != null ? o.Teacher.User.FullName : "TS. Trần Đức Minh",
                LecturerEmail = o.Teacher != null && o.Teacher.User != null ? o.Teacher.User.Email : ""
            }).Distinct().ToListAsync();

            return Ok(new { teacher = teacherUsername, courses });
        }

        [HttpGet("{teacherUsername}/course/{courseId}/students")]
        public async Task<IActionResult> GetCourseStudents(string teacherUsername, string courseId, [FromQuery] string algorithm = "xgboost")
        {
            var course = await _context.Courses
                .FirstOrDefaultAsync(c => c.CourseCode.ToLower() == courseId.ToLower() || c.CourseId.ToString() == courseId);

            if (course == null) return NotFound(new { message = "Không tìm thấy học phần" });

            var studentsWithRecords = await (from e in _context.Enrollments
                                             join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                             join s in _context.Students on e.StudentId equals s.StudentId
                                             join u in _context.Users on s.UserId equals u.UserId
                                             join cl in _context.Classes on co.ClassId equals cl.ClassId
                                             where co.CourseId == course.CourseId
                                             select new
                                             {
                                                 StudentId = s.StudentCode,
                                                 FullName = u.FullName,
                                                 ClassName = cl.ClassName,
                                                 Email = u.Email,
                                                 EnrollmentId = e.EnrollmentId,
                                                 Record = _context.LearningRecords
                                                     .Where(lr => lr.EnrollmentId == e.EnrollmentId)
                                                     .OrderByDescending(lr => lr.RecordedAt)
                                                     .FirstOrDefault()
                                             }).ToListAsync();

            var analyzedList = new List<object>();
            int highCount = 0, medCount = 0, lowCount = 0;

            foreach (var item in studentsWithRecords)
            {
                double clicks = item.Record != null ? item.Record.LMSLoginCount * 4.0 : 40.0;
                double days = item.Record?.LMSActiveDays ?? 15.0;
                double mean = days > 0 ? clicks / days : 5.0;
                double score = item.Record != null ? item.Record.QuizAvg * 10.0 : 65.0;
                double assess = item.Record != null ? (5 - item.Record.MissingAssignment) : 3.0;

                var req = new
                {
                    student_id = item.StudentId,
                    student_name = item.FullName,
                    course_code = courseId,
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
                                            where plan.EnrollmentId == item.EnrollmentId && p.Status == "Completed"
                                            select p.ProgressId).CountAsync();

                analyzedList.Add(new
                {
                    studentId = item.StudentId,
                    fullName = item.FullName,
                    className = item.ClassName,
                    email = item.Email,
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
                        attendanceRate = item.Record?.AttendanceRate ?? 100,
                        assignmentMissing = item.Record?.MissingAssignment ?? 0,
                        quizScore = item.Record?.QuizAvg ?? 7.0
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

        [HttpPost("simulate-intervention")]
        public async Task<IActionResult> SimulateIntervention([FromBody] object payload)
        {
            var res = await _aiClient.SimulateInterventionAsync(payload);
            return Ok(res);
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
            return Ok(new { status = "success", log = record });
        }

        /// <summary>
        /// MOD12-F06: Xuất danh sách sinh viên lớp học phần ra tệp Excel (.xlsx) cho Giảng viên
        /// </summary>
        [HttpGet("{teacherUsername}/course/{courseId}/export-excel")]
        public async Task<IActionResult> ExportCourseStudentsExcel(string teacherUsername, string courseId)
        {
            var course = await _context.Courses
                .FirstOrDefaultAsync(c => c.CourseCode.ToLower() == courseId.ToLower() || c.CourseId.ToString() == courseId)
                ?? await _context.Courses.FirstOrDefaultAsync();

            if (course == null) return NotFound(new { message = "Không tìm thấy học phần!" });

            var offering = await _context.CourseOfferings
                .Include(o => o.Class)
                .FirstOrDefaultAsync(o => o.CourseId == course.CourseId);

            var enrollments = await (from e in _context.Enrollments
                                     join s in _context.Students on e.StudentId equals s.StudentId
                                     join u in _context.Users on s.UserId equals u.UserId
                                     join c in _context.Courses on course.CourseId equals c.CourseId
                                     where e.OfferingId == (offering != null ? offering.OfferingId : e.OfferingId)
                                     select new
                                     {
                                         enrollmentId = e.EnrollmentId,
                                         studentCode = s.StudentCode,
                                         fullName = u.FullName,
                                         email = u.Email,
                                         courseCode = c.CourseCode,
                                         courseName = c.CourseName
                                     }).ToListAsync();

            using var workbook = new XLWorkbook();
            var ws = workbook.Worksheets.Add("DanhSachLop");

            // Header Tiêu đề Báo cáo
            ws.Cell(1, 1).Value = $"DANH SÁCH HỌC TẬP & ĐÁNH GIÁ NGUY CƠ HỌC PHẦN: {course.CourseName.ToUpper()} ({course.CourseCode})";
            ws.Range(1, 1, 1, 9).Merge().Style
                .Font.SetBold().Font.SetFontSize(14).Font.SetFontColor(XLColor.Navy)
                .Alignment.SetHorizontal(XLAlignmentHorizontalValues.Center);

            ws.Cell(2, 1).Value = $"Giảng viên: {teacherUsername} • Lớp: {offering?.Class?.ClassName ?? "CNTT"} • Thời điểm xuất: {DateTime.Now:dd/MM/yyyy HH:mm}";
            ws.Range(2, 1, 2, 9).Merge().Style
                .Font.SetItalic().Font.SetFontSize(10).Font.SetFontColor(XLColor.Gray)
                .Alignment.SetHorizontal(XLAlignmentHorizontalValues.Center);

            string[] headers = { "STT", "Mã SV", "Họ và Tên", "Email", "Chuyên Cần (%)", "Điểm Quiz (hệ 10)", "Chưa Nộp (bài)", "Xác Suất Rớt (%)", "Mức Nguy Cơ" };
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
            for (int i = 0; i < enrollments.Count; i++)
            {
                var en = enrollments[i];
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

                ws.Cell(rowIdx, 1).Value = i + 1;
                ws.Cell(rowIdx, 2).Value = en.studentCode;
                ws.Cell(rowIdx, 3).Value = en.fullName;
                ws.Cell(rowIdx, 4).Value = en.email ?? "";
                ws.Cell(rowIdx, 5).Value = record != null ? record.AttendanceRate : 85.0;
                ws.Cell(rowIdx, 6).Value = record != null ? record.QuizAvg : 7.0;
                ws.Cell(rowIdx, 7).Value = record != null ? record.MissingAssignment : 0;
                ws.Cell(rowIdx, 8).Value = riskPercent;
                ws.Cell(rowIdx, 9).Value = level;

                if (level == "Cao" || riskPercent >= 70)
                {
                    ws.Cell(rowIdx, 8).Style.Font.Bold = true;
                    ws.Cell(rowIdx, 8).Style.Font.FontColor = XLColor.Red;
                    ws.Cell(rowIdx, 9).Style.Font.Bold = true;
                    ws.Cell(rowIdx, 9).Style.Font.FontColor = XLColor.Red;
                }

                rowIdx++;
            }

            ws.Columns().AdjustToContents();

            using var memoryStream = new MemoryStream();
            workbook.SaveAs(memoryStream);
            var content = memoryStream.ToArray();

            return File(
                content,
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                $"Danh_sach_lop_{course.CourseCode}_{DateTime.Now:yyyyMMdd_HHmm}.xlsx"
            );
        }
    }
}
