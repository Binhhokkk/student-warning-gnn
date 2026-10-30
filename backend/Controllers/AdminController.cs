using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AcademicWarningApi.Data;
using AcademicWarningApi.Models;
using AcademicWarningApi.Services;
using System.Security.Cryptography;
using System.Text;
using ClosedXML.Excel;
using System.IO;

namespace AcademicWarningApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AdminController : ControllerBase
    {
        private readonly AcademicDbContext _context;
        private readonly IAIServiceClient _aiClient;

        public AdminController(AcademicDbContext context, IAIServiceClient aiClient)
        {
            _context = context;
            _aiClient = aiClient;
        }

        private static string HashPassword(string password)
        {
            using var sha = SHA256.Create();
            var bytes = Encoding.UTF8.GetBytes(password);
            var hash = sha.ComputeHash(bytes);
            return BitConverter.ToString(hash).Replace("-", "").ToLowerInvariant();
        }

        // =========================================================================
        // MOD02: QUẢN LÝ TÀI KHOẢN VÀ PHÂN QUYỀN
        // =========================================================================

        /// <summary>
        /// MOD02-F01: Xem danh sách tài khoản, có hỗ trợ tìm kiếm và lọc theo vai trò, trạng thái
        /// </summary>
        [HttpGet("users")]
        public async Task<IActionResult> GetUsers([FromQuery] string? search, [FromQuery] string? role, [FromQuery] bool? isActive)
        {
            var query = _context.Users
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .Include(u => u.Student)
                .Include(u => u.Teacher)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(u => u.Username.ToLower().Contains(s) || 
                                         u.FullName.ToLower().Contains(s) || 
                                         (u.Email != null && u.Email.ToLower().Contains(s)) ||
                                         (u.Student != null && u.Student.StudentCode.ToLower().Contains(s)) ||
                                         (u.Teacher != null && u.Teacher.TeacherCode.ToLower().Contains(s)));
            }

            if (isActive.HasValue)
            {
                query = query.Where(u => u.IsActive == isActive.Value);
            }

            var rawUsers = await query.OrderBy(u => u.UserId).ToListAsync();

            if (!string.IsNullOrWhiteSpace(role))
            {
                var r = role.Trim().ToLower();
                rawUsers = rawUsers.Where(u => u.UserRoles.Any(ur => ur.Role?.RoleName?.ToLower() == r)).ToList();
            }

            var users = rawUsers.Select(u => new
            {
                u.UserId,
                u.Username,
                u.FullName,
                u.Email,
                Role = u.UserRoles.FirstOrDefault()?.Role?.RoleName ?? "Student",
                u.IsActive,
                StudentCode = u.Student?.StudentCode,
                Major = u.Student?.Major,
                Cohort = u.Student?.Cohort,
                TeacherCode = u.Teacher?.TeacherCode,
                Department = u.Teacher?.Department,
                u.CreatedAt
            }).ToList();

            return Ok(new { total = users.Count, users });
        }

        public record CreateUserDto(
            string Username, 
            string Password, 
            string FullName, 
            string? Email, 
            string Role, // 'Admin', 'Teacher', 'Student'
            string? StudentCode,
            string? Major,
            int? Cohort,
            string? TeacherCode,
            string? Department
        );

        /// <summary>
        /// MOD02-F02: Tạo tài khoản mới, kiểm tra trùng lặp và gắn hồ sơ sinh viên/giảng viên
        /// </summary>
        [HttpPost("users")]
        public async Task<IActionResult> CreateUser([FromBody] CreateUserDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Username) || string.IsNullOrWhiteSpace(dto.Password) || string.IsNullOrWhiteSpace(dto.FullName))
            {
                return BadRequest(new { message = "Vui lòng nhập đầy đủ tên đăng nhập, mật khẩu và họ tên!" });
            }

            var cleanUsername = dto.Username.Trim().ToLower();
            if (await _context.Users.AnyAsync(u => u.Username.ToLower() == cleanUsername))
            {
                return BadRequest(new { message = $"Tên đăng nhập '{dto.Username}' đã tồn tại trong hệ thống!" });
            }

            // Tạo người dùng
            var user = new User
            {
                Username = cleanUsername,
                PasswordHash = HashPassword(dto.Password),
                FullName = dto.FullName.Trim(),
                Email = dto.Email?.Trim(),
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };
            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            // Tìm vai trò
            var targetRoleName = string.IsNullOrWhiteSpace(dto.Role) ? "Student" : dto.Role.Trim();
            var role = await _context.Roles.FirstOrDefaultAsync(r => r.RoleName.ToLower() == targetRoleName.ToLower())
                       ?? await _context.Roles.FirstOrDefaultAsync(r => r.RoleName == "Student");

            if (role != null)
            {
                _context.UserRoles.Add(new UserRole { UserId = user.UserId, RoleId = role.RoleId });
            }

            // Gắn hồ sơ tương ứng
            if (role != null && role.RoleName.Equals("Student", StringComparison.OrdinalIgnoreCase))
            {
                var sCode = !string.IsNullOrWhiteSpace(dto.StudentCode) ? dto.StudentCode.Trim().ToUpper() : $"SV{DateTime.UtcNow.Year}{user.UserId:D3}";
                _context.Students.Add(new Student
                {
                    UserId = user.UserId,
                    StudentCode = sCode,
                    Major = !string.IsNullOrWhiteSpace(dto.Major) ? dto.Major.Trim() : "Công nghệ Thông tin",
                    Cohort = dto.Cohort ?? DateTime.UtcNow.Year
                });
            }
            else if (role != null && role.RoleName.Equals("Teacher", StringComparison.OrdinalIgnoreCase))
            {
                var tCode = !string.IsNullOrWhiteSpace(dto.TeacherCode) ? dto.TeacherCode.Trim().ToUpper() : $"GV{user.UserId:D3}";
                _context.Teachers.Add(new Teacher
                {
                    UserId = user.UserId,
                    TeacherCode = tCode,
                    Department = !string.IsNullOrWhiteSpace(dto.Department) ? dto.Department.Trim() : "Khoa Công nghệ Thông tin"
                });
            }

            await _context.SaveChangesAsync();
            return Ok(new { status = "success", message = "Tạo tài khoản thành công!", userId = user.UserId });
        }

        public record UpdateUserDto(string FullName, string? Email, string? Major, string? Department);

        /// <summary>
        /// MOD02-F03: Cập nhật thông tin tài khoản không làm mất liên kết học tập
        /// </summary>
        [HttpPut("users/{userId}")]
        public async Task<IActionResult> UpdateUser(int userId, [FromBody] UpdateUserDto dto)
        {
            var user = await _context.Users
                .Include(u => u.Student)
                .Include(u => u.Teacher)
                .FirstOrDefaultAsync(u => u.UserId == userId);

            if (user == null) return NotFound(new { message = "Không tìm thấy người dùng!" });

            user.FullName = dto.FullName.Trim();
            user.Email = dto.Email?.Trim();

            if (user.Student != null && !string.IsNullOrWhiteSpace(dto.Major))
            {
                user.Student.Major = dto.Major.Trim();
            }

            if (user.Teacher != null && !string.IsNullOrWhiteSpace(dto.Department))
            {
                user.Teacher.Department = dto.Department.Trim();
            }

            await _context.SaveChangesAsync();
            return Ok(new { status = "success", message = "Cập nhật tài khoản thành công!" });
        }

        public record ToggleUserDto(int UserId);

        /// <summary>
        /// MOD02-F04: Khóa hoặc mở khóa tài khoản
        /// </summary>
        [HttpPost("users/toggle-lock")]
        public async Task<IActionResult> ToggleUserLock([FromBody] ToggleUserDto dto)
        {
            var u = await _context.Users.FirstOrDefaultAsync(user => user.UserId == dto.UserId);
            if (u == null) return NotFound(new { message = "Không tìm thấy tài khoản" });

            u.IsActive = !u.IsActive;
            await _context.SaveChangesAsync();

            return Ok(new { 
                status = "success", 
                message = u.IsActive ? "Đã mở khóa tài khoản thành công!" : "Đã khóa tài khoản thành công!", 
                userId = dto.UserId, 
                isActive = u.IsActive 
            });
        }

        public record ChangeRoleDto(string RoleName);

        /// <summary>
        /// MOD02-F05: Gán lại vai trò người dùng
        /// </summary>
        [HttpPut("users/{userId}/role")]
        public async Task<IActionResult> AssignRole(int userId, [FromBody] ChangeRoleDto dto)
        {
            var user = await _context.Users.Include(u => u.UserRoles).FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null) return NotFound(new { message = "Không tìm thấy người dùng!" });

            var role = await _context.Roles.FirstOrDefaultAsync(r => r.RoleName.ToLower() == dto.RoleName.Trim().ToLower());
            if (role == null) return BadRequest(new { message = $"Vai trò '{dto.RoleName}' không hợp lệ!" });

            _context.UserRoles.RemoveRange(user.UserRoles);
            _context.UserRoles.Add(new UserRole { UserId = user.UserId, RoleId = role.RoleId });

            await _context.SaveChangesAsync();
            return Ok(new { status = "success", message = $"Đã cập nhật vai trò thành công sang '{role.RoleName}'!" });
        }

        // =========================================================================
        // MOD03: QUẢN LÝ HỌC PHẦN, LỚP HỌC VÀ PHÂN CÔNG GIẢNG DẠY
        // =========================================================================

        /// <summary>
        /// MOD03-F01: Xem danh sách toàn bộ học phần trong hệ thống
        /// </summary>
        [HttpGet("courses")]
        public async Task<IActionResult> GetCourses()
        {
            var courses = await _context.Courses
                .Select(c => new
                {
                    courseId = c.CourseCode,
                    courseName = c.CourseName,
                    credits = c.Credits,
                    department = "Khoa Công nghệ Thông tin",
                    description = c.Description,
                    offeringsCount = _context.CourseOfferings.Count(o => o.CourseId == c.CourseId),
                    enrolledCount = (from o in _context.CourseOfferings
                                     join e in _context.Enrollments on o.OfferingId equals e.OfferingId
                                     where o.CourseId == c.CourseId
                                     select e.EnrollmentId).Count()
                }).ToListAsync();

            return Ok(new { total = courses.Count, courses });
        }

        public record CreateCourseDto(string CourseCode, string CourseName, int Credits, string? Description);

        /// <summary>
        /// MOD03-F01: Tạo mới học phần
        /// </summary>
        [HttpPost("courses")]
        public async Task<IActionResult> CreateCourse([FromBody] CreateCourseDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.CourseCode) || string.IsNullOrWhiteSpace(dto.CourseName))
            {
                return BadRequest(new { message = "Mã học phần và tên học phần không được để trống!" });
            }

            var cleanCode = dto.CourseCode.Trim().ToUpper();
            if (await _context.Courses.AnyAsync(c => c.CourseCode == cleanCode))
            {
                return BadRequest(new { message = $"Mã học phần '{cleanCode}' đã tồn tại!" });
            }

            var course = new Course
            {
                CourseCode = cleanCode,
                CourseName = dto.CourseName.Trim(),
                Credits = dto.Credits > 0 ? dto.Credits : 3,
                Description = dto.Description?.Trim()
            };

            _context.Courses.Add(course);
            await _context.SaveChangesAsync();
            return Ok(new { status = "success", message = "Thêm học phần thành công!", courseId = course.CourseId });
        }

        /// <summary>
        /// MOD03-F01: Cập nhật thông tin học phần
        /// </summary>
        [HttpPut("courses/{courseCode}")]
        public async Task<IActionResult> UpdateCourse(string courseCode, [FromBody] CreateCourseDto dto)
        {
            var course = await _context.Courses.FirstOrDefaultAsync(c => c.CourseCode.ToLower() == courseCode.Trim().ToLower());
            if (course == null) return NotFound(new { message = "Không tìm thấy học phần!" });

            course.CourseName = dto.CourseName.Trim();
            course.Credits = dto.Credits > 0 ? dto.Credits : 3;
            course.Description = dto.Description?.Trim();

            await _context.SaveChangesAsync();
            return Ok(new { status = "success", message = "Cập nhật học phần thành công!" });
        }

        /// <summary>
        /// MOD03-F02: Xem danh sách lớp học
        /// </summary>
        [HttpGet("classes")]
        public async Task<IActionResult> GetClasses()
        {
            var classes = await _context.Classes
                .Select(c => new
                {
                    c.ClassId,
                    c.ClassCode,
                    c.ClassName,
                    c.Cohort
                })
                .OrderBy(c => c.ClassCode)
                .ToListAsync();

            return Ok(new { total = classes.Count, classes });
        }

        public record CreateClassDto(string ClassCode, string ClassName, int Cohort);

        /// <summary>
        /// MOD03-F02: Tạo lớp học mới
        /// </summary>
        [HttpPost("classes")]
        public async Task<IActionResult> CreateClass([FromBody] CreateClassDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.ClassCode) || string.IsNullOrWhiteSpace(dto.ClassName))
            {
                return BadRequest(new { message = "Vui lòng nhập đầy đủ mã lớp và tên lớp!" });
            }

            var cleanCode = dto.ClassCode.Trim().ToUpper();
            if (await _context.Classes.AnyAsync(c => c.ClassCode == cleanCode))
            {
                return BadRequest(new { message = $"Mã lớp '{cleanCode}' đã tồn tại!" });
            }

            var newClass = new Class
            {
                ClassCode = cleanCode,
                ClassName = dto.ClassName.Trim(),
                Cohort = dto.Cohort > 0 ? dto.Cohort : 2026
            };

            _context.Classes.Add(newClass);
            await _context.SaveChangesAsync();
            return Ok(new { status = "success", message = "Tạo lớp học thành công!", classId = newClass.ClassId });
        }

        /// <summary>
        /// MOD03-F03: Xem danh sách phân công giảng dạy (đợt mở môn học)
        /// </summary>
        [HttpGet("offerings")]
        public async Task<IActionResult> GetOfferings()
        {
            var offerings = await (from o in _context.CourseOfferings
                                   join c in _context.Courses on o.CourseId equals c.CourseId
                                   join cl in _context.Classes on o.ClassId equals cl.ClassId
                                   join t in _context.Teachers on o.TeacherId equals t.TeacherId
                                   join u in _context.Users on t.UserId equals u.UserId
                                   select new
                                   {
                                       o.OfferingId,
                                       c.CourseCode,
                                       c.CourseName,
                                       cl.ClassCode,
                                       cl.ClassName,
                                       t.TeacherCode,
                                       TeacherName = u.FullName,
                                       o.Semester,
                                       o.AcademicYear,
                                       EnrollmentCount = _context.Enrollments.Count(e => e.OfferingId == o.OfferingId)
                                   }).ToListAsync();

            return Ok(new { total = offerings.Count, offerings });
        }

        public record CreateOfferingDto(string CourseCode, string ClassCode, string TeacherUsername, string Semester, string AcademicYear);

        /// <summary>
        /// MOD03-F03 & MOD03-F06: Tạo phân công đợt mở lớp học phần
        /// </summary>
        [HttpPost("offerings")]
        public async Task<IActionResult> CreateOffering([FromBody] CreateOfferingDto dto)
        {
            var course = await _context.Courses.FirstOrDefaultAsync(c => c.CourseCode.ToLower() == dto.CourseCode.Trim().ToLower());
            var cl = await _context.Classes.FirstOrDefaultAsync(c => c.ClassCode.ToLower() == dto.ClassCode.Trim().ToLower());
            var teacher = await _context.Teachers.Include(t => t.User)
                .FirstOrDefaultAsync(t => t.User!.Username.ToLower() == dto.TeacherUsername.Trim().ToLower() || t.TeacherCode.ToLower() == dto.TeacherUsername.Trim().ToLower());

            if (course == null) return NotFound(new { message = $"Không tìm thấy học phần '{dto.CourseCode}'!" });
            if (cl == null) return NotFound(new { message = $"Không tìm thấy lớp học '{dto.ClassCode}'!" });
            if (teacher == null) return NotFound(new { message = $"Không tìm thấy giảng viên '{dto.TeacherUsername}'!" });

            // Kiểm tra phân công trùng lặp
            var exists = await _context.CourseOfferings.AnyAsync(o => 
                o.CourseId == course.CourseId && 
                o.ClassId == cl.ClassId && 
                o.Semester == dto.Semester.Trim() && 
                o.AcademicYear == dto.AcademicYear.Trim());

            if (exists)
            {
                return BadRequest(new { message = "Đợt mở môn học này cho lớp trong học kỳ đã tồn tại!" });
            }

            var offering = new CourseOffering
            {
                CourseId = course.CourseId,
                ClassId = cl.ClassId,
                TeacherId = teacher.TeacherId,
                Semester = dto.Semester.Trim(),
                AcademicYear = dto.AcademicYear.Trim()
            };

            _context.CourseOfferings.Add(offering);
            await _context.SaveChangesAsync();
            return Ok(new { status = "success", message = "Tạo đợt mở môn học và phân công thành công!", offeringId = offering.OfferingId });
        }

        // =========================================================================
        // MOD05: NHẬP VÀ KIỂM TRA CHẤT LƯỢNG DỮ LIỆU LMS
        // =========================================================================

        public record ImportRowDto(
            string StudentCode,
            string CourseCode,
            double? AttendanceRate,
            double? QuizAvg,
            double? AssignmentCompletion,
            int? MissingAssignment,
            int? LMSLoginCount,
            int? LMSActiveDays
        );

        public record ValidateBatchDto(string FileName, List<ImportRowDto> Rows);

        /// <summary>
        /// MOD05-F02 đến MOD05-F06: Kiểm tra định dạng dữ liệu, phát hiện lỗi và xem trước (Preview)
        /// </summary>
        [HttpPost("data-batches/validate-rows")]
        public async Task<IActionResult> ValidateRows([FromBody] ValidateBatchDto dto)
        {
            if (dto.Rows == null || dto.Rows.Count == 0)
            {
                return BadRequest(new { message = "Tệp không có dữ liệu hàng nào!" });
            }

            var validRows = new List<object>();
            var errorList = new List<object>();

            var existingStudents = await _context.Students.Select(s => s.StudentCode.ToUpper()).ToListAsync();
            var existingCourses = await _context.Courses.Select(c => c.CourseCode.ToUpper()).ToListAsync();

            for (int i = 0; i < dto.Rows.Count; i++)
            {
                var row = dto.Rows[i];
                var errors = new List<string>();

                if (string.IsNullOrWhiteSpace(row.StudentCode))
                {
                    errors.Add("Thiếu mã sinh viên.");
                }
                else if (!existingStudents.Contains(row.StudentCode.Trim().ToUpper()))
                {
                    errors.Add($"Mã sinh viên '{row.StudentCode}' chưa tồn tại trong hệ thống.");
                }

                if (string.IsNullOrWhiteSpace(row.CourseCode))
                {
                    errors.Add("Thiếu mã học phần.");
                }
                else if (!existingCourses.Contains(row.CourseCode.Trim().ToUpper()))
                {
                    errors.Add($"Mã học phần '{row.CourseCode}' chưa tồn tại trong hệ thống.");
                }

                if (row.AttendanceRate.HasValue && (row.AttendanceRate.Value < 0 || row.AttendanceRate.Value > 100))
                {
                    errors.Add("Tỷ lệ chuyên cần phải nằm trong khoảng 0 - 100%.");
                }

                if (row.QuizAvg.HasValue && (row.QuizAvg.Value < 0 || row.QuizAvg.Value > 10))
                {
                    errors.Add("Điểm Quiz trung bình phải từ 0 - 10.");
                }

                if (errors.Count > 0)
                {
                    errorList.Add(new
                    {
                        rowIndex = i + 1,
                        studentCode = row.StudentCode,
                        courseCode = row.CourseCode,
                        issues = errors
                    });
                }
                else
                {
                    validRows.Add(row);
                }
            }

            return Ok(new
            {
                fileName = dto.FileName,
                totalRows = dto.Rows.Count,
                validCount = validRows.Count,
                errorCount = errorList.Count,
                status = errorList.Count == 0 ? "Valid" : (validRows.Count > 0 ? "Partial" : "Invalid"),
                validRows = validRows,
                errors = errorList
            });
        }

        public record ExecuteImportDto(string FileName, string UploadedBy, List<ImportRowDto> ValidRows);

        /// <summary>
        /// MOD05-F07 & MOD05-F09: Ghi dữ liệu hợp lệ vào LearningRecords & lưu lịch sử DataImportLogs
        /// </summary>
        [HttpPost("data-batches/process-import")]
        public async Task<IActionResult> ProcessImport([FromBody] ExecuteImportDto dto)
        {
            if (dto.ValidRows == null || dto.ValidRows.Count == 0)
            {
                return BadRequest(new { message = "Không có dòng dữ liệu hợp lệ để nhập!" });
            }

            var uploader = await _context.Users.FirstOrDefaultAsync(u => u.Username.ToLower() == dto.UploadedBy.ToLower())
                           ?? await _context.Users.FirstOrDefaultAsync();

            int insertedCount = 0;

            foreach (var r in dto.ValidRows)
            {
                var s = await _context.Students.FirstOrDefaultAsync(st => st.StudentCode.ToUpper() == r.StudentCode.Trim().ToUpper());
                var c = await _context.Courses.FirstOrDefaultAsync(co => co.CourseCode.ToUpper() == r.CourseCode.Trim().ToUpper());

                if (s == null || c == null) continue;

                // Tìm hoặc tạo Enrollment
                var offering = await _context.CourseOfferings.FirstOrDefaultAsync(o => o.CourseId == c.CourseId);
                if (offering == null) continue;

                var enrollment = await _context.Enrollments.FirstOrDefaultAsync(e => e.StudentId == s.StudentId && e.OfferingId == offering.OfferingId);
                if (enrollment == null)
                {
                    enrollment = new Enrollment
                    {
                        StudentId = s.StudentId,
                        OfferingId = offering.OfferingId,
                        EnrollmentDate = DateTime.UtcNow.Date,
                        Result = "InProgress"
                    };
                    _context.Enrollments.Add(enrollment);
                    await _context.SaveChangesAsync();
                }

                var record = new LearningRecord
                {
                    EnrollmentId = enrollment.EnrollmentId,
                    AttendanceRate = r.AttendanceRate ?? 85.0,
                    QuizAvg = r.QuizAvg ?? 7.0,
                    AssignmentCompletion = r.AssignmentCompletion ?? 80.0,
                    MissingAssignment = r.MissingAssignment ?? 0,
                    LMSLoginCount = r.LMSLoginCount ?? 30,
                    LMSActiveDays = r.LMSActiveDays ?? 15,
                    RecordedAt = DateTime.UtcNow
                };

                _context.LearningRecords.Add(record);
                insertedCount++;
            }

            // Ghi nhật ký vào DataImportLogs
            var log = new DataImportLog
            {
                FileName = dto.FileName,
                UploadedBy = uploader?.UserId ?? 1,
                TotalRows = dto.ValidRows.Count,
                ValidRows = insertedCount,
                ErrorRows = dto.ValidRows.Count - insertedCount,
                Status = "Success",
                ImportedAt = DateTime.UtcNow
            };
            _context.DataImportLogs.Add(log);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                status = "success",
                message = $"Đã nhập thành công {insertedCount} bản ghi học tập vào hệ thống!",
                importId = log.ImportId
            });
        }

        /// <summary>
        /// MOD05-F09: Lấy lịch sử các đợt nhập dữ liệu LMS
        /// </summary>
        [HttpGet("data-batches/history")]
        public async Task<IActionResult> GetImportHistory()
        {
            var history = await (from l in _context.DataImportLogs
                                 join u in _context.Users on l.UploadedBy equals u.UserId into uGroup
                                 from u in uGroup.DefaultIfEmpty()
                                 orderby l.ImportedAt descending
                                 select new
                                 {
                                     id = l.ImportId,
                                     fileName = l.FileName,
                                     uploadedBy = u != null ? u.FullName : "Admin",
                                     totalRows = l.TotalRows,
                                     validRows = l.ValidRows,
                                     errorRows = l.ErrorRows,
                                     status = l.Status == "Success" ? "Thành công" : l.Status,
                                     date = l.ImportedAt.ToString("dd/MM/yyyy HH:mm")
                                 }).ToListAsync();

            return Ok(new { total = history.Count, history });
        }

        // =========================================================================
        // MOD12: THỐNG KÊ VÀ BÁO CÁO HỌC VỤ
        // =========================================================================

        /// <summary>
        /// MOD12-F01 & MOD12-F02: Thống kê tổng hợp nguy cơ học vụ toàn trường và theo từng học phần
        /// </summary>
        [HttpGet("reports/risk-summary")]
        public async Task<IActionResult> GetRiskSummary([FromQuery] string? semester)
        {
            var assessments = await _context.RiskAssessments
                .Include(a => a.Enrollment)
                    .ThenInclude(e => e!.Offering)
                        .ThenInclude(o => o!.Course)
                .ToListAsync();

            if (!string.IsNullOrWhiteSpace(semester))
            {
                assessments = assessments.Where(a => a.Enrollment?.Offering?.Semester == semester).ToList();
            }

            int total = assessments.Count;
            int high = assessments.Count(a => a.RiskLevel.Equals("High", StringComparison.OrdinalIgnoreCase) || a.RiskLevel.Equals("Cao", StringComparison.OrdinalIgnoreCase));
            int med = assessments.Count(a => a.RiskLevel.Equals("Medium", StringComparison.OrdinalIgnoreCase) || a.RiskLevel.Equals("Trung bình", StringComparison.OrdinalIgnoreCase));
            int low = total - high - med;

            var courseBreakdown = assessments
                .GroupBy(a => a.Enrollment?.Offering?.Course?.CourseName ?? "Chưa phân loại")
                .Select(g => new
                {
                    courseName = g.Key,
                    totalAssessed = g.Count(),
                    highRiskCount = g.Count(a => a.RiskLevel.Equals("High", StringComparison.OrdinalIgnoreCase) || a.RiskLevel.Equals("Cao", StringComparison.OrdinalIgnoreCase)),
                    medRiskCount = g.Count(a => a.RiskLevel.Equals("Medium", StringComparison.OrdinalIgnoreCase) || a.RiskLevel.Equals("Trung bình", StringComparison.OrdinalIgnoreCase)),
                    avgProbability = Math.Round(g.Average(a => a.RiskProbability) * 100, 1)
                })
                .ToList();

            return Ok(new
            {
                totalAssessed = total,
                summary = new
                {
                    highCount = high,
                    mediumCount = med,
                    lowCount = low,
                    highRate = total > 0 ? Math.Round((double)high / total * 100, 1) : 0,
                    medRate = total > 0 ? Math.Round((double)med / total * 100, 1) : 0,
                    lowRate = total > 0 ? Math.Round((double)low / total * 100, 1) : 0
                },
                courseBreakdown = courseBreakdown,
                generatedAt = DateTime.UtcNow
            });
        }

        /// <summary>
        /// MOD12-F03: Danh sách sinh viên có nguy cơ cao cần can thiệp khẩn cấp
        /// </summary>
        [HttpGet("reports/at-risk-students")]
        public async Task<IActionResult> GetAtRiskStudents()
        {
            var highRiskList = await (from a in _context.RiskAssessments
                                      join e in _context.Enrollments on a.EnrollmentId equals e.EnrollmentId
                                      join s in _context.Students on e.StudentId equals s.StudentId
                                      join u in _context.Users on s.UserId equals u.UserId
                                      join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                      join c in _context.Courses on co.CourseId equals c.CourseId
                                      where a.RiskLevel.ToLower() == "high" || a.RiskLevel.ToLower() == "cao" || a.RiskProbability >= 0.7
                                      orderby a.RiskProbability descending
                                      select new
                                      {
                                          studentId = s.StudentCode,
                                          fullName = u.FullName,
                                          email = u.Email,
                                          courseCode = c.CourseCode,
                                          courseName = c.CourseName,
                                          riskProbability = Math.Round(a.RiskProbability * 100, 1),
                                          riskLevel = a.RiskLevel,
                                          predictionLabel = a.PredictionLabel,
                                          assessedAt = a.AssessedAt,
                                          hasLearningPlan = _context.LearningPlans.Any(p => p.EnrollmentId == e.EnrollmentId)
                                      }).ToListAsync();

            return Ok(new
            {
                totalAtRisk = highRiskList.Count,
                students = highRiskList
            });
        }

        /// <summary>
        /// MOD05-F01 & MOD05-F02: Tải lên tệp CSV hoặc Excel (.xlsx), đọc cấu trúc và kiểm tra dữ liệu
        /// </summary>
        [HttpPost("data-batches/upload")]
        public async Task<IActionResult> UploadDataBatch([FromForm] IFormFile? file)
        {
            if (file == null || file.Length == 0)
                return BadRequest(new { message = "Vui lòng chọn tệp CSV hoặc Excel (.xlsx) hợp lệ để tải lên!" });

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (ext != ".csv" && ext != ".xlsx")
                return BadRequest(new { message = "Định dạng tệp không được hỗ trợ. Vui lòng chọn tệp .csv hoặc .xlsx!" });

            var parsedRows = new List<ImportRowDto>();

            try
            {
                if (ext == ".xlsx")
                {
                    using var stream = file.OpenReadStream();
                    using var workbook = new XLWorkbook(stream);
                    var worksheet = workbook.Worksheets.FirstOrDefault();
                    if (worksheet == null)
                        return BadRequest(new { message = "Tệp Excel không chứa trang tính (sheet) nào!" });

                    var rows = worksheet.RangeUsed().RowsUsed().Skip(1); // Bỏ qua dòng tiêu đề
                    foreach (var row in rows)
                    {
                        var sCode = row.Cell(1).GetString()?.Trim();
                        var cCode = row.Cell(2).GetString()?.Trim();

                        if (string.IsNullOrWhiteSpace(sCode) && string.IsNullOrWhiteSpace(cCode))
                            continue;

                        double.TryParse(row.Cell(3).GetString(), out double attRate);
                        double.TryParse(row.Cell(4).GetString(), out double quizAvg);
                        double.TryParse(row.Cell(5).GetString(), out double assignComp);
                        int.TryParse(row.Cell(6).GetString(), out int missingAssign);
                        int.TryParse(row.Cell(7).GetString(), out int logins);
                        int.TryParse(row.Cell(8).GetString(), out int activeDays);

                        parsedRows.Add(new ImportRowDto(
                            sCode ?? "",
                            cCode ?? "",
                            attRate > 0 ? attRate : null,
                            quizAvg > 0 ? quizAvg : null,
                            assignComp > 0 ? assignComp : null,
                            missingAssign >= 0 ? missingAssign : null,
                            logins > 0 ? logins : null,
                            activeDays > 0 ? activeDays : null
                        ));
                    }
                }
                else // .csv
                {
                    using var reader = new StreamReader(file.OpenReadStream(), Encoding.UTF8);
                    string? header = await reader.ReadLineAsync();
                    string? line;
                    while ((line = await reader.ReadLineAsync()) != null)
                    {
                        if (string.IsNullOrWhiteSpace(line)) continue;
                        var parts = line.Split(new[] { ',', ';' });
                        if (parts.Length < 2) continue;

                        var sCode = parts[0].Trim();
                        var cCode = parts[1].Trim();

                        double? attRate = parts.Length > 2 && double.TryParse(parts[2].Trim(), out double ar) ? ar : null;
                        double? quizAvg = parts.Length > 3 && double.TryParse(parts[3].Trim(), out double qa) ? qa : null;
                        double? assignComp = parts.Length > 4 && double.TryParse(parts[4].Trim(), out double ac) ? ac : null;
                        int? missingAssign = parts.Length > 5 && int.TryParse(parts[5].Trim(), out int ma) ? ma : null;
                        int? logins = parts.Length > 6 && int.TryParse(parts[6].Trim(), out int lg) ? lg : null;
                        int? activeDays = parts.Length > 7 && int.TryParse(parts[7].Trim(), out int ad) ? ad : null;

                        parsedRows.Add(new ImportRowDto(
                            sCode, cCode, attRate, quizAvg, assignComp, missingAssign, logins, activeDays
                        ));
                    }
                }
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = $"Lỗi khi đọc tệp dữ liệu: {ex.Message}" });
            }

            // Gọi logic kiểm tra (Validate)
            return await ValidateRows(new ValidateBatchDto(file.FileName, parsedRows));
        }

        /// <summary>
        /// MOD12-F06: Xuất danh sách sinh viên nguy cơ cao ra tệp Excel (.xlsx) chuẩn nghiệp vụ
        /// </summary>
        [HttpGet("reports/export-excel")]
        public async Task<IActionResult> ExportAtRiskExcel()
        {
            var highRiskList = await (from a in _context.RiskAssessments
                                      join e in _context.Enrollments on a.EnrollmentId equals e.EnrollmentId
                                      join s in _context.Students on e.StudentId equals s.StudentId
                                      join u in _context.Users on s.UserId equals u.UserId
                                      join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                      join c in _context.Courses on co.CourseId equals c.CourseId
                                      where a.RiskLevel.ToLower() == "high" || a.RiskLevel.ToLower() == "cao" || a.RiskProbability >= 0.7
                                      orderby a.RiskProbability descending
                                      select new
                                      {
                                          studentId = s.StudentCode,
                                          fullName = u.FullName,
                                          email = u.Email,
                                          courseCode = c.CourseCode,
                                          courseName = c.CourseName,
                                          riskProbability = Math.Round(a.RiskProbability * 100, 1),
                                          riskLevel = a.RiskLevel,
                                          predictionLabel = a.PredictionLabel,
                                          assessedAt = a.AssessedAt,
                                          hasLearningPlan = _context.LearningPlans.Any(p => p.EnrollmentId == e.EnrollmentId)
                                      }).ToListAsync();

            using var workbook = new XLWorkbook();
            var ws = workbook.Worksheets.Add("SinhVienNguyCo");

            // Header Tiêu đề Báo cáo
            ws.Cell(1, 1).Value = "BÁO CÁO TỔNG HỢP NGUY CƠ HỌC VỤ & DANH SÁCH SINH VIÊN CẦN CAN THIỆP";
            ws.Range(1, 1, 1, 9).Merge().Style
                .Font.SetBold().Font.SetFontSize(15).Font.SetFontColor(XLColor.Navy)
                .Alignment.SetHorizontal(XLAlignmentHorizontalValues.Center);

            ws.Cell(2, 1).Value = $"Thời điểm xuất báo cáo: {DateTime.Now:dd/MM/yyyy HH:mm} • Hệ thống EduTrack AI";
            ws.Range(2, 1, 2, 9).Merge().Style
                .Font.SetItalic().Font.SetFontSize(10).Font.SetFontColor(XLColor.Gray)
                .Alignment.SetHorizontal(XLAlignmentHorizontalValues.Center);

            // Cột tiêu đề
            string[] headers = { "STT", "Mã SV", "Họ và Tên", "Email", "Mã Môn", "Tên Học Phần", "Xác Suất Rớt (%)", "Mức Nguy Cơ", "Đã Có Lộ Trình" };
            for (int col = 0; col < headers.Length; col++)
            {
                var cell = ws.Cell(4, col + 1);
                cell.Value = headers[col];
                cell.Style.Font.Bold = true;
                cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#0f172a");
                cell.Style.Font.FontColor = XLColor.White;
                cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            }

            int rowIdx = 5;
            for (int i = 0; i < highRiskList.Count; i++)
            {
                var item = highRiskList[i];
                ws.Cell(rowIdx, 1).Value = i + 1;
                ws.Cell(rowIdx, 2).Value = item.studentId;
                ws.Cell(rowIdx, 3).Value = item.fullName;
                ws.Cell(rowIdx, 4).Value = item.email ?? "";
                ws.Cell(rowIdx, 5).Value = item.courseCode;
                ws.Cell(rowIdx, 6).Value = item.courseName;
                ws.Cell(rowIdx, 7).Value = item.riskProbability;
                ws.Cell(rowIdx, 8).Value = item.riskLevel;
                ws.Cell(rowIdx, 9).Value = item.hasLearningPlan ? "Đã kích hoạt" : "Chưa có";

                // Định dạng màu cho cột nguy cơ
                ws.Cell(rowIdx, 7).Style.Font.Bold = true;
                ws.Cell(rowIdx, 7).Style.Font.FontColor = XLColor.Red;
                ws.Cell(rowIdx, 8).Style.Font.Bold = true;
                ws.Cell(rowIdx, 8).Style.Font.FontColor = XLColor.FromHtml("#b91c1c");

                rowIdx++;
            }

            ws.Columns().AdjustToContents();

            using var memoryStream = new MemoryStream();
            workbook.SaveAs(memoryStream);
            var content = memoryStream.ToArray();

            return File(
                content,
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                $"Danh_sach_sinh_vien_nguy_co_{DateTime.Now:yyyyMMdd_HHmm}.xlsx"
            );
        }

        public record ErrorExportRow(int RowIndex, string StudentCode, string CourseCode, string Issues);

        /// <summary>
        /// MOD05-F08: Tải báo cáo danh sách dòng lỗi khi kiểm tra tệp dữ liệu
        /// </summary>
        [HttpPost("data-batches/export-errors")]
        public IActionResult ExportImportErrors([FromBody] List<ErrorExportRow> errors)
        {
            var sb = new StringBuilder();
            sb.AppendLine("Dòng,Mã Sinh Viên,Mã Học Phần,Chi Tiết Lỗi");
            foreach (var err in errors)
            {
                var sanitizedIssue = err.Issues.Replace("\"", "\"\"");
                sb.AppendLine($"{err.RowIndex},\"{err.StudentCode}\",\"{err.CourseCode}\",\"{sanitizedIssue}\"");
            }

            var bytes = Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(sb.ToString())).ToArray();
            return File(bytes, "text/csv; charset=utf-8", $"Bao_cao_dong_loi_{DateTime.Now:yyyyMMdd_HHmm}.csv");
        }
    }
}
