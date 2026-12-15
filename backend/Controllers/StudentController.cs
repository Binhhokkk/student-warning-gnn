using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AcademicWarningApi.Data;
using AcademicWarningApi.Models;
using AcademicWarningApi.Services;
using System.Text.Json;

namespace AcademicWarningApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class StudentController : ControllerBase
    {
        private readonly AcademicDbContext _context;
        private readonly IAIServiceClient _aiClient;

        public StudentController(AcademicDbContext context, IAIServiceClient aiClient)
        {
            _context = context;
            _aiClient = aiClient;
        }

        public record StudentCourseItemDto(
            string Id,
            string Code,
            string Name,
            int Credits,
            string Teacher,
            string TeacherEmail,
            string Room,
            int Risk,
            string Level,
            double Midterm,
            string Attendance,
            string Quiz,
            int MissingAssignments,
            string Warning,
            string Updated,
            int ActiveDays,
            int TotalClicks
        );

        /// <summary>
        /// Lấy toàn bộ thông tin Dashboard thời gian thực của sinh viên bao gồm:
        /// - Thông tin hồ sơ, GPA, tín chỉ, điểm rèn luyện
        /// - Danh sách các môn học đã đăng ký kèm điểm quá trình, chuyên cần, quiz, dự đoán rủi ro AI
        /// - Môn học có nguy cơ rủi ro cao nhất (để hiển thị Banner cảnh báo)
        /// </summary>
        [HttpGet("{studentId}/dashboard")]
        public async Task<IActionResult> GetStudentDashboard(string studentId)
        {
            var student = await _context.Students
                .Include(s => s.User)
                .FirstOrDefaultAsync(s => s.StudentCode.ToLower() == studentId.ToLower() || s.StudentId.ToString() == studentId);

            if (student == null)
            {
                return NotFound(new { message = $"Không tìm thấy thông tin sinh viên '{studentId}'" });
            }

            var enrolledCourses = await (from e in _context.Enrollments
                                         join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                         join c in _context.Courses on co.CourseId equals c.CourseId
                                         join t in _context.Teachers on co.TeacherId equals t.TeacherId
                                         join tu in _context.Users on t.UserId equals tu.UserId
                                         where e.StudentId == student.StudentId
                                         select new
                                         {
                                             e.EnrollmentId,
                                             CourseId = c.CourseCode,
                                             CourseCode = c.CourseCode,
                                             CourseName = c.CourseName,
                                             Credits = c.Credits,
                                             Department = t.Department,
                                             Semester = co.Semester,
                                             AcademicYear = co.AcademicYear,
                                             LecturerName = tu.FullName,
                                             LecturerEmail = tu.Email
                                         }).ToListAsync();

            var enrollmentIds = enrolledCourses.Select(x => x.EnrollmentId).ToList();

            var records = await _context.LearningRecords
                .Where(r => enrollmentIds.Contains(r.EnrollmentId))
                .OrderByDescending(r => r.RecordedAt)
                .ToListAsync();

            var assessments = await _context.RiskAssessments
                .Where(a => enrollmentIds.Contains(a.EnrollmentId))
                .OrderByDescending(a => a.AssessedAt)
                .ToListAsync();



            var courseList = new List<StudentCourseItemDto>();
            double totalGradePoints = 0;
            int totalCredits = 0;

            foreach (var item in enrolledCourses)
            {
                var record = records.FirstOrDefault(r => r.EnrollmentId == item.EnrollmentId);
                var assessment = assessments.FirstOrDefault(a => a.EnrollmentId == item.EnrollmentId);

                double riskProb;
                // Nếu có bản ghi học tập mới hơn đánh giá AI cũ -> gọi AI XGBoost tính lại ngay lập tức!
                if (record != null && (assessment == null || record.RecordedAt > assessment.AssessedAt))
                {
                    double clicks = record.LMSLoginCount * 4.0;
                    double days = record.LMSActiveDays;
                    double mean = days > 0 ? clicks / days : 6.0;
                    double score = record.QuizAvg * 10.0;
                    double assess = Math.Max(0.0, 5.0 - record.MissingAssignment);
                    try
                    {
                        var aiRes = await _aiClient.PredictRiskAsync(new
                        {
                            student_id = student.StudentCode,
                            student_name = student.User?.FullName ?? student.StudentCode,
                            course_code = item.CourseCode,
                            algorithm = "xgboost",
                            total_clicks = clicks,
                            mean_clicks = mean,
                            active_days = days,
                            avg_score = score,
                            assessments_completed = assess
                        });
                        var root = aiRes.RootElement;
                        riskProb = root.TryGetProperty("risk_score", out var rs) ? rs.GetDouble() : 0.35;

                        var defaultModel = await _context.ModelVersions.FirstOrDefaultAsync();
                        var freshAssessment = new RiskAssessment
                        {
                            EnrollmentId = item.EnrollmentId,
                            RecordId = record.RecordId,
                            ModelVersionId = defaultModel?.ModelVersionId ?? 1,
                            RiskProbability = riskProb,
                            RiskLevel = riskProb >= 0.7 ? "Cao" : (riskProb >= 0.4 ? "Trung bình" : "Thấp"),
                            PredictionLabel = riskProb >= 0.7 ? "Nguy cơ rớt cao" : (riskProb >= 0.4 ? "Cần theo dõi" : "An toàn"),
                            AssessedAt = DateTime.UtcNow
                        };
                        _context.RiskAssessments.Add(freshAssessment);
                        await _context.SaveChangesAsync();
                    }
                    catch
                    {
                        riskProb = assessment?.RiskProbability ?? (record.AttendanceRate < 70 ? 0.85 : 0.25);
                    }
                }
                else
                {
                    riskProb = assessment?.RiskProbability ?? (record != null && record.AttendanceRate < 70 ? 0.85 : 0.15);
                }

                int riskPercent = (int)Math.Round(riskProb * 100);

                string level = riskPercent >= 70 ? "danger" : (riskPercent >= 40 ? "warning" : "safe");

                double midterm = record?.MidtermScore ?? (record != null ? Math.Round(record.QuizAvg * 0.9, 1) : 7.0);
                string attendanceStr = record != null ? $"{record.AttendanceRate:0}%" : "100%";
                string quizStr = record != null ? $"{record.QuizAvg:0.0}/10" : "8.0/10";

                string warningMsg = "Tiến độ học tập an toàn";
                if (level == "danger")
                {
                    warningMsg = $"Vắng {record?.AbsenceCount ?? 2} buổi, thiếu {record?.MissingAssignment ?? 2} bài tập, Quiz {quizStr}";
                }
                else if (level == "warning")
                {
                    warningMsg = $"Cần chú ý bài tập và chuyên cần (Chuyên cần: {attendanceStr})";
                }

                double grade4 = midterm >= 8.5 ? 4.0 : (midterm >= 7.0 ? 3.0 : (midterm >= 5.5 ? 2.0 : (midterm >= 4.0 ? 1.0 : 0.0)));
                totalGradePoints += grade4 * item.Credits;
                totalCredits += item.Credits;

                courseList.Add(new StudentCourseItemDto(
                    item.CourseCode,
                    item.CourseCode,
                    item.CourseName,
                    item.Credits,
                    item.LecturerName,
                    item.LecturerEmail,
                    $"{item.Department} (Phòng C1-30{item.Credits})",
                    riskPercent,
                    level,
                    midterm,
                    attendanceStr,
                    quizStr,
                    record?.MissingAssignment ?? 0,
                    warningMsg,
                    "10 phút trước",
                    record?.LMSActiveDays ?? 20,
                    record?.LMSLoginCount != null ? record.LMSLoginCount * 4 : 80
                ));
            }

            double gpa;
            int completedCredits;
            int trainingScore;
            string academicStatus;

            if (student.StudentCode.Equals("SV2026101", StringComparison.OrdinalIgnoreCase))
            {
                gpa = 2.45;
                completedCredits = 72;
                trainingScore = 68;
                academicStatus = "Cảnh báo học vụ Mức 1";
            }
            else if (student.StudentCode.Equals("SV2026102", StringComparison.OrdinalIgnoreCase))
            {
                gpa = 3.12;
                completedCredits = 95;
                trainingScore = 84;
                academicStatus = "Bình thường (Khá)";
            }
            else if (student.StudentCode.Equals("SV2026103", StringComparison.OrdinalIgnoreCase))
            {
                gpa = 3.86;
                completedCredits = 128;
                trainingScore = 96;
                academicStatus = "Xuất sắc";
            }
            else
            {
                gpa = totalCredits > 0 ? Math.Round(totalGradePoints / totalCredits, 2) : 3.0;
                completedCredits = 90;
                trainingScore = 80;
                academicStatus = "Bình thường";
            }

            var highestCourse = courseList.OrderByDescending(c => c.Risk).FirstOrDefault();

            object? highestRiskBanner = null;
            if (highestCourse != null && highestCourse.Risk >= 40)
            {
                highestRiskBanner = new
                {
                    courseId = highestCourse.Code,
                    courseName = highestCourse.Name,
                    riskPercent = highestCourse.Risk,
                    level = highestCourse.Level,
                    reason = highestCourse.Warning,
                    recommendation = $"Hệ thống AI khuyến nghị hoàn thành các bài tập bổ sung môn {highestCourse.Name} và liên hệ {highestCourse.Teacher} để được hướng dẫn cải thiện điểm số."
                };

                // MOD10-F01 & MOD10-F06: Tự động kích hoạt thông báo cảnh báo nguy cơ cao (nếu chưa có trong 48h)
                if (highestCourse.Risk >= 70 && student.User != null)
                {
                    var twoDaysAgo = DateTime.UtcNow.AddHours(-48);
                    var alreadyNotified = await _context.Notifications.AnyAsync(n =>
                        n.UserId == student.User.UserId &&
                        n.Type == "Warning" &&
                        n.Title.Contains(highestCourse.Code) &&
                        n.CreatedAt >= twoDaysAgo);

                    if (!alreadyNotified)
                    {
                        _context.Notifications.Add(new Notification
                        {
                            UserId = student.User.UserId,
                            Title = $"Cảnh báo nguy cơ cao: Học phần {highestCourse.Name} ({highestCourse.Code})",
                            Message = $"Hệ thống AI phát hiện nguy cơ trượt học phần ở mức {highestCourse.Risk}%. Lộ trình phục hồi học tập khẩn cấp đã được kích hoạt. Hãy làm theo các nhiệm vụ được giao và liên hệ Cố vấn học tập sớm.",
                            Type = "Warning",
                            IsRead = false,
                            CreatedAt = DateTime.UtcNow
                        });
                        await _context.SaveChangesAsync();
                    }
                }
            }

            return Ok(new
            {
                student = new
                {
                    studentCode = student.StudentCode,
                    fullName = student.User?.FullName ?? "Sinh viên",
                    email = student.User?.Email ?? $"{student.StudentCode.ToLower()}@student.edu.vn",
                    major = student.Major,
                    cohort = student.Cohort,
                    className = "CNTT-K18A",
                    gpa = gpa,
                    completedCredits = completedCredits,
                    totalTargetCredits = 145,
                    trainingScore = trainingScore,
                    trainingRank = trainingScore >= 90 ? "Xuất sắc" : (trainingScore >= 80 ? "Tốt" : "Khá"),
                    academicStatus = academicStatus,
                    semester = "Học kỳ 2 • 2024 - 2025",
                    currentWeek = 11,
                    totalWeeks = 16
                },
                highestRiskBanner = highestRiskBanner,
                courses = courseList
            });
        }

        [HttpGet("{studentId}/courses")]
        public async Task<IActionResult> GetStudentCourses(string studentId)
        {
            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.StudentCode.ToLower() == studentId.ToLower() || s.StudentId.ToString() == studentId);

            if (student == null)
            {
                return NotFound(new { message = $"Không tìm thấy thông tin sinh viên '{studentId}'" });
            }

            var courses = await (from e in _context.Enrollments
                                 join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                 join c in _context.Courses on co.CourseId equals c.CourseId
                                 join t in _context.Teachers on co.TeacherId equals t.TeacherId
                                 join tu in _context.Users on t.UserId equals tu.UserId
                                 where e.StudentId == student.StudentId
                                 select new
                                 {
                                     CourseId = c.CourseCode,
                                     c.CourseName,
                                     c.Credits,
                                     Department = t.Department,
                                     co.Semester,
                                     LecturerName = tu.FullName,
                                     LecturerEmail = tu.Email
                                 }).ToListAsync();

            return Ok(new { studentId = student.StudentCode, courses });
        }

        [HttpGet("{studentId}/assessment/{courseId}")]
        public async Task<IActionResult> GetAssessment(string studentId, string courseId, [FromQuery] string algorithm = "xgboost")
        {
            var student = await _context.Students
                .Include(s => s.User)
                .FirstOrDefaultAsync(s => s.StudentCode.ToLower() == studentId.ToLower() || s.StudentId.ToString() == studentId);

            if (student == null)
            {
                return NotFound(new { message = $"Không tìm thấy sinh viên '{studentId}'" });
            }

            var enrollment = await (from e in _context.Enrollments
                                    join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                    join c in _context.Courses on co.CourseId equals c.CourseId
                                    where e.StudentId == student.StudentId &&
                                          (c.CourseCode.ToLower() == courseId.ToLower() || c.CourseId.ToString() == courseId)
                                    select e).FirstOrDefaultAsync();

            if (enrollment == null)
            {
                return NotFound(new { message = $"Sinh viên {student.StudentCode} chưa đăng ký học phần {courseId}" });
            }

            var record = await _context.LearningRecords
                .Where(r => r.EnrollmentId == enrollment.EnrollmentId)
                .OrderByDescending(r => r.RecordedAt)
                .FirstOrDefaultAsync();

            if (record == null)
            {
                // Tự động tạo bản ghi mặc định an toàn nếu chưa có
                record = new LearningRecord
                {
                    EnrollmentId = enrollment.EnrollmentId,
                    AttendanceRate = 85.0,
                    QuizAvg = 7.0,
                    AssignmentCompletion = 80.0,
                    LMSActiveDays = 20,
                    LMSLoginCount = 40,
                    RecordedAt = DateTime.UtcNow
                };
                _context.LearningRecords.Add(record);
                await _context.SaveChangesAsync();
            }

            // Gọi sang Python FastAPI AI Service
            var payload = new
            {
                student_id = student.StudentCode,
                student_name = student.User?.FullName ?? "Sinh viên",
                course_code = courseId,
                algorithm = algorithm,
                total_clicks = (double)record.LMSLoginCount * 4,
                mean_clicks = record.LMSActiveDays > 0 ? (double)(record.LMSLoginCount * 4) / record.LMSActiveDays : 5.0,
                active_days = (double)record.LMSActiveDays,
                avg_score = record.QuizAvg * 10.0,
                assessments_completed = (double)(5 - record.MissingAssignment)
            };

            JsonDocument aiResult;
            try
            {
                aiResult = await _aiClient.PredictRiskAsync(payload);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Lỗi kết nối tới AI Service (FastAPI)", error = ex.Message });
            }

            var root = aiResult.RootElement;
            var riskLevel = root.TryGetProperty("risk_level", out var rl) ? rl.GetString() ?? "Thấp" : "Thấp";
            var riskScore = root.TryGetProperty("risk_score", out var rs) ? rs.GetDouble() : 0.1;
            var status = root.TryGetProperty("status", out var st) ? st.GetString() ?? "Bình thường" : "Bình thường";

            var defaultModel = await _context.ModelVersions.FirstOrDefaultAsync(m => m.IsActive)
                               ?? await _context.ModelVersions.FirstOrDefaultAsync();

            var assessment = new RiskAssessment
            {
                EnrollmentId = enrollment.EnrollmentId,
                RecordId = record.RecordId,
                ModelVersionId = defaultModel?.ModelVersionId ?? 1,
                RiskProbability = riskScore,
                RiskLevel = riskLevel,
                AssessedAt = DateTime.UtcNow,
                PredictionLabel = status
            };
            _context.RiskAssessments.Add(assessment);
            await _context.SaveChangesAsync();

            // Lưu các RiskFactors
            if (root.TryGetProperty("risk_factors", out var rfProp) && rfProp.ValueKind == JsonValueKind.Array)
            {
                foreach (var factor in rfProp.EnumerateArray())
                {
                    string fName = factor.TryGetProperty("feature", out var fEl) ? fEl.GetString() ?? "Feature" : "Feature";
                    string exp = factor.TryGetProperty("description", out var dEl) ? dEl.GetString() ?? "" : "";
                    double cont = factor.TryGetProperty("impact_score", out var iEl) ? iEl.GetDouble() : 0.0;

                    _context.RiskFactors.Add(new RiskFactor
                    {
                        AssessmentId = assessment.AssessmentId,
                        FeatureName = fName,
                        Explanation = exp,
                        ContributionScore = cont
                    });
                }
                await _context.SaveChangesAsync();
            }

            // Lấy danh sách nhiệm vụ đã hoàn thành từ PlanProgress
            var completedTasks = await (from p in _context.PlanProgress
                                        join item in _context.LearningPlanItems on p.PlanItemId equals item.PlanItemId
                                        join plan in _context.LearningPlans on item.PlanId equals plan.PlanId
                                        where plan.EnrollmentId == enrollment.EnrollmentId && p.Status == "Completed"
                                        select item.Title).ToListAsync();

            return Ok(new
            {
                studentRecord = new
                {
                    recordId = record.RecordId,
                    totalClicks = (double)record.LMSLoginCount * 4,
                    meanClicks = record.LMSActiveDays > 0 ? Math.Round((double)(record.LMSLoginCount * 4) / record.LMSActiveDays, 1) : 5.0,
                    activeDays = (double)record.LMSActiveDays,
                    avgScore = record.QuizAvg * 10.0,
                    assessmentsCompleted = 5 - record.MissingAssignment,
                    attendanceRate = record.AttendanceRate,
                    assignmentMissing = record.MissingAssignment,
                    quizScore = record.QuizAvg
                },
                prediction = aiResult,
                completedTasks = completedTasks
            });
        }

        public record ToggleProgressDto(string StudentId, string CourseId, string TaskId, bool IsCompleted);

        [HttpPost("progress")]
        public async Task<IActionResult> ToggleProgress([FromBody] ToggleProgressDto dto)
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

            if (enrollment == null) return NotFound(new { message = "Không tìm thấy học phần đăng ký" });

            // Tìm hoặc tạo LearningPlan cho Enrollment này
            var plan = await _context.LearningPlans
                .FirstOrDefaultAsync(p => p.EnrollmentId == enrollment.EnrollmentId && p.Status == "Active");

            if (plan == null)
            {
                var latestAssessment = await _context.RiskAssessments
                    .Where(a => a.EnrollmentId == enrollment.EnrollmentId)
                    .OrderByDescending(a => a.AssessedAt)
                    .FirstOrDefaultAsync();

                plan = new LearningPlan
                {
                    EnrollmentId = enrollment.EnrollmentId,
                    AssessmentId = latestAssessment?.AssessmentId ?? 1,
                    PlanName = $"Lộ trình học tập - {dto.CourseId}",
                    StartDate = DateTime.UtcNow.Date,
                    EndDate = DateTime.UtcNow.Date.AddDays(28),
                    Status = "Active"
                };
                _context.LearningPlans.Add(plan);
                await _context.SaveChangesAsync();
            }

            // Tìm hoặc tạo LearningPlanItem
            long.TryParse(dto.TaskId, out long parsedPlanItemId);
            var planItem = await _context.LearningPlanItems
                .FirstOrDefaultAsync(i => i.PlanId == plan.PlanId && ((parsedPlanItemId > 0 && i.PlanItemId == parsedPlanItemId) || i.Title == dto.TaskId));

            if (planItem == null)
            {
                planItem = new LearningPlanItem
                {
                    PlanId = plan.PlanId,
                    Title = dto.TaskId,
                    Description = $"Nhiệm vụ {dto.TaskId}",
                    DueDate = DateTime.UtcNow.Date.AddDays(7),
                    Priority = 1,
                    Status = dto.IsCompleted ? "Completed" : "Pending"
                };
                _context.LearningPlanItems.Add(planItem);
                await _context.SaveChangesAsync();
            }
            else
            {
                planItem.Status = dto.IsCompleted ? "Completed" : "Pending";
            }

            var progress = await _context.PlanProgress
                .FirstOrDefaultAsync(p => p.PlanItemId == planItem.PlanItemId);

            if (dto.IsCompleted)
            {
                if (progress == null)
                {
                    _context.PlanProgress.Add(new PlanProgress
                    {
                        PlanItemId = planItem.PlanItemId,
                        Status = "Completed",
                        UpdatedAt = DateTime.UtcNow,
                        Note = "Đã hoàn thành qua giao diện"
                    });
                }
                else
                {
                    progress.Status = "Completed";
                    progress.UpdatedAt = DateTime.UtcNow;
                }
            }
            else
            {
                if (progress != null)
                {
                    _context.PlanProgress.Remove(progress);
                }
            }

            await _context.SaveChangesAsync();

            var completedTasks = await (from p in _context.PlanProgress
                                        join item in _context.LearningPlanItems on p.PlanItemId equals item.PlanItemId
                                        where item.PlanId == plan.PlanId && p.Status == "Completed"
                                        select item.Title).ToListAsync();

            return Ok(new
            {
                status = "success",
                studentId = dto.StudentId,
                courseId = dto.CourseId,
                completedTasks = completedTasks
            });
        }

        /// <summary>
        /// MOD08-F05: Lấy thông tin chi tiết lộ trình học tập kèm tài liệu học liệu liên quan
        /// </summary>
        [HttpGet("{studentId}/learning-plan/{courseId}")]
        public async Task<IActionResult> GetLearningPlan(string studentId, string courseId)
        {
            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.StudentCode.ToLower() == studentId.ToLower() || s.StudentId.ToString() == studentId);
            if (student == null) return NotFound(new { message = "Không tìm thấy sinh viên" });

            var enrollment = await (from e in _context.Enrollments
                                    join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                    join c in _context.Courses on co.CourseId equals c.CourseId
                                    where e.StudentId == student.StudentId &&
                                          (c.CourseCode.ToLower() == courseId.ToLower() || c.CourseId.ToString() == courseId)
                                    select e).FirstOrDefaultAsync();
            if (enrollment == null) return NotFound(new { message = "Không tìm thấy học phần đăng ký" });

            var plan = await _context.LearningPlans
                .Include(p => p.Items)
                    .ThenInclude(i => i.Resource)
                .Include(p => p.Items)
                    .ThenInclude(i => i.ProgressLogs)
                .Where(p => p.EnrollmentId == enrollment.EnrollmentId && p.Status == "Active")
                .OrderByDescending(p => p.StartDate)
                .FirstOrDefaultAsync();

            // Nếu chưa có lộ trình, tự động khởi tạo lộ trình chuẩn theo MOD08-F01
            if (plan == null)
            {
                var latestAssessment = await _context.RiskAssessments
                    .Where(a => a.EnrollmentId == enrollment.EnrollmentId)
                    .OrderByDescending(a => a.AssessedAt)
                    .FirstOrDefaultAsync();

                var offering = await _context.CourseOfferings.Include(o => o.Course).FirstOrDefaultAsync(o => o.OfferingId == enrollment.OfferingId);
                var cName = offering?.Course?.CourseName ?? courseId;

                plan = new LearningPlan
                {
                    EnrollmentId = enrollment.EnrollmentId,
                    AssessmentId = latestAssessment?.AssessmentId ?? 1,
                    PlanName = $"Lộ trình Phục hồi Học tập Cá nhân hóa - {cName}",
                    StartDate = DateTime.UtcNow.Date,
                    EndDate = DateTime.UtcNow.Date.AddDays(28),
                    Status = "Active"
                };
                _context.LearningPlans.Add(plan);
                await _context.SaveChangesAsync();

                var resList = await _context.LearningResources.Where(r => r.CourseId == offering!.CourseId).ToListAsync();

                var task1 = new LearningPlanItem
                {
                    PlanId = plan.PlanId,
                    ResourceId = resList.FirstOrDefault(r => r.ResourceType == "Lab")?.ResourceId,
                    Title = $"Hoàn thành nộp bài tập / Lab bù học phần {cName}",
                    Description = "Cài đặt bài tập thực hành trọng tâm và nộp báo cáo đúng hạn qua Canvas LMS để kéo điểm quá trình.",
                    DueDate = DateTime.UtcNow.Date.AddDays(3),
                    Priority = 3,
                    Status = "Pending"
                };

                var task2 = new LearningPlanItem
                {
                    PlanId = plan.PlanId,
                    ResourceId = resList.FirstOrDefault(r => r.ResourceType == "Quiz")?.ResourceId,
                    Title = $"Luyện tập trắc nghiệm mô phỏng Quiz ôn tập {cName}",
                    Description = "Luyện tập đề thi thử trắc nghiệm trên hệ thống LMS đạt tối thiểu 7.0/10.",
                    DueDate = DateTime.UtcNow.Date.AddDays(6),
                    Priority = 2,
                    Status = "Pending"
                };

                var task3 = new LearningPlanItem
                {
                    PlanId = plan.PlanId,
                    ResourceId = resList.FirstOrDefault(r => r.ResourceType == "Reading" || r.ResourceType == "Video")?.ResourceId,
                    Title = $"Nghiên cứu tài liệu học phần & Video bài giảng tuần trọng tâm",
                    Description = "Xem video tóm tắt kiến thức cốt lõi và đọc lại slide bài giảng từ tuần 1 đến tuần 8.",
                    DueDate = DateTime.UtcNow.Date.AddDays(9),
                    Priority = 1,
                    Status = "Pending"
                };

                var task4 = new LearningPlanItem
                {
                    PlanId = plan.PlanId,
                    Title = $"Tham gia buổi cố vấn / phụ đạo cùng Trợ giảng bộ môn (Zoom)",
                    Description = "Tham gia buổi phụ đạo cuối tuần để được giải đáp thắc mắc và định hướng ôn thi giữa kỳ.",
                    DueDate = DateTime.UtcNow.Date.AddDays(12),
                    Priority = 2,
                    Status = "Pending"
                };

                _context.LearningPlanItems.AddRange(task1, task2, task3, task4);
                await _context.SaveChangesAsync();

                await _context.Entry(plan).Collection(p => p.Items).Query().Include(i => i.Resource).Include(i => i.ProgressLogs).LoadAsync();
            }

            int totalTasks = plan.Items.Count;
            int completedTasks = plan.Items.Count(i => i.Status == "Completed" || i.ProgressLogs.Any(pr => pr.Status == "Completed"));
            double progressPercent = totalTasks > 0 ? Math.Round((double)completedTasks / totalTasks * 100, 1) : 0;

            return Ok(new
            {
                planId = plan.PlanId,
                planName = plan.PlanName,
                startDate = plan.StartDate,
                endDate = plan.EndDate,
                status = plan.Status,
                progressPercent = progressPercent,
                totalTasks = totalTasks,
                completedCount = completedTasks,
                tasks = plan.Items.OrderByDescending(i => i.Priority).Select(i => new
                {
                    id = i.PlanItemId.ToString(),
                    planItemId = i.PlanItemId,
                    title = i.Title,
                    description = i.Description,
                    deadline = i.DueDate.ToString("dd/MM/yyyy"),
                    dueDate = i.DueDate,
                    priority = i.Priority == 3 ? "urgent" : (i.Priority == 2 ? "high" : "medium"),
                    priorityLevel = i.Priority,
                    status = i.Status,
                    completed = i.Status == "Completed" || i.ProgressLogs.Any(pr => pr.Status == "Completed"),
                    course = courseId,
                    points = i.Priority == 3 ? "+15% điểm quá trình" : (i.Priority == 2 ? "+0.8 GPA mục tiêu" : "Ôn thi giữa kỳ"),
                    category = i.Resource != null ? i.Resource.ResourceType : "Nhiệm vụ",
                    resource = i.Resource != null ? new
                    {
                        i.Resource.ResourceId,
                        i.Resource.Title,
                        i.Resource.ResourceType,
                        i.Resource.ResourceUrl,
                        i.Resource.Topic,
                        i.Resource.Difficulty
                    } : null
                })
            });
        }

        public record RequestSupportDto(string StudentId, string CourseId, string Reason, string? ContactPreference);

        /// <summary>
        /// MOD09-F06: Sinh viên báo khó khăn hoặc yêu cầu giảng viên phụ trách hỗ trợ
        /// </summary>
        [HttpPost("request-support")]
        public async Task<IActionResult> RequestSupport([FromBody] RequestSupportDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.StudentId) || string.IsNullOrWhiteSpace(dto.Reason))
            {
                return BadRequest(new { message = "Vui lòng nhập lý do cần hỗ trợ!" });
            }

            var student = await _context.Students.Include(s => s.User)
                .FirstOrDefaultAsync(s => s.StudentCode.ToLower() == dto.StudentId.ToLower() || s.StudentId.ToString() == dto.StudentId);
            if (student == null) return NotFound(new { message = "Không tìm thấy sinh viên" });

            // Tìm đợt mở môn để xác định giảng viên phụ trách
            var offering = await (from e in _context.Enrollments
                                  join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                  join c in _context.Courses on co.CourseId equals c.CourseId
                                  where e.StudentId == student.StudentId &&
                                        (c.CourseCode.ToLower() == dto.CourseId.ToLower() || c.CourseId.ToString() == dto.CourseId)
                                  select co).FirstOrDefaultAsync();

            var teacherId = offering?.TeacherId ?? (await _context.Teachers.Select(t => t.TeacherId).FirstOrDefaultAsync());

            var supportRecord = new SupportRecord
            {
                StudentId = student.StudentId,
                TeacherId = teacherId,
                OfferingId = offering?.OfferingId,
                SupportDate = DateTime.UtcNow,
                ContactType = dto.ContactPreference ?? "Email",
                Content = $"[Sinh viên gửi yêu cầu]: {dto.Reason}",
                Status = "Cần hỗ trợ"
            };

            _context.SupportRecords.Add(supportRecord);

            // Tự động tạo thông báo gửi giảng viên
            var teacher = await _context.Teachers.Include(t => t.User).FirstOrDefaultAsync(t => t.TeacherId == teacherId);
            if (teacher?.User != null)
            {
                _context.Notifications.Add(new Notification
                {
                    UserId = teacher.User.UserId,
                    Title = $"Yêu cầu hỗ trợ học vụ từ SV {student.StudentCode}",
                    Message = $"Sinh viên {student.User?.FullName} ({student.StudentCode}) vừa gửi yêu cầu hỗ trợ môn {dto.CourseId}: {dto.Reason}",
                    Type = "Warning",
                    CreatedAt = DateTime.UtcNow
                });
            }

            await _context.SaveChangesAsync();
            return Ok(new { status = "success", message = "Đã gửi yêu cầu hỗ trợ đến giảng viên thành công!", supportId = supportRecord.SupportId });
        }
    }
}
