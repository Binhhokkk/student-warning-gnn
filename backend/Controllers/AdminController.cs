using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AcademicWarningApi.Data;
using AcademicWarningApi.Models;
using AcademicWarningApi.Services;
using AcademicWarningApi.Helpers;
using System.Security.Cryptography;
using System.Text;
using BCrypt.Net;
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
            return BCrypt.Net.BCrypt.HashPassword(password, workFactor: 12);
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

            var targetRoleName = string.IsNullOrWhiteSpace(dto.Role) ? "Student" : dto.Role.Trim();
            bool isStudentFormat = cleanUsername.StartsWith("sv") || (!string.IsNullOrWhiteSpace(dto.StudentCode)) || (!string.IsNullOrWhiteSpace(dto.Email) && dto.Email.Contains("@student."));
            bool isStaffFormat = cleanUsername.StartsWith("gv") || cleanUsername.StartsWith("teacher") || cleanUsername.StartsWith("nv") || cleanUsername == "admin" || (!string.IsNullOrWhiteSpace(dto.TeacherCode)) || (!string.IsNullOrWhiteSpace(dto.Email) && dto.Email.Contains("@university."));

            if (isStudentFormat && (targetRoleName.Equals("Teacher", StringComparison.OrdinalIgnoreCase) || targetRoleName.Equals("Admin", StringComparison.OrdinalIgnoreCase)))
            {
                return BadRequest(new { message = "RÀNG BUỘC BẢO MẬT: Tài khoản mang định dạng MSSV không được gán vai trò Giảng viên hoặc Quản trị viên!" });
            }
            if (isStaffFormat && targetRoleName.Equals("Student", StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new { message = "RÀNG BUỘC BẢO MẬT: Tài khoản mang định dạng MSNV không được gán vai trò Sinh viên!" });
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

        /// <summary>
        /// MOD02-F06: Tải về tệp Excel mẫu để tạo tài khoản hàng loạt
        /// </summary>
        [HttpGet("users/template-excel")]
        public IActionResult DownloadUserTemplate()
        {
            using var workbook = new XLWorkbook();
            var ws = workbook.Worksheets.Add("DanhSachTaiKhoan");

            // Cột tiêu đề
            string[] headers = { "Mã đăng nhập (MSSV/MSNV)", "Họ và tên", "Email", "Vai trò", "Chuyên ngành / Đơn vị", "Khóa học", "Mật khẩu" };
            for (int col = 0; col < headers.Length; col++)
            {
                var cell = ws.Cell(1, col + 1);
                cell.Value = headers[col];
                cell.Style.Font.Bold = true;
                cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#1B4D90");
                cell.Style.Font.FontColor = XLColor.White;
                cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            }

            // Dữ liệu mẫu minh họa
            object[][] sampleRows = {
                new object[] { "SV2026110", "Nguyễn Hoàng Long", "long.nh@student.edu.vn", "Sinh viên", "Kỹ thuật Phần mềm", 2026, "123456" },
                new object[] { "SV2026111", "Trần Thu Hà", "ha.tt@student.edu.vn", "Sinh viên", "Khoa học Máy tính", 2026, "" },
                new object[] { "GV005", "TS. Vũ Văn Hùng", "hung.vv@university.edu.vn", "Giảng viên", "Khoa Công nghệ Thông tin", "", "123456" }
            };

            for (int r = 0; r < sampleRows.Length; r++)
            {
                for (int c = 0; c < sampleRows[r].Length; c++)
                {
                    ws.Cell(r + 2, c + 1).Value = sampleRows[r][c]?.ToString() ?? "";
                }
            }

            ws.Columns().AdjustToContents(15.0, 40.0);

            using var stream = new MemoryStream();
            workbook.SaveAs(stream);
            var content = stream.ToArray();
            return File(content, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Mau_Nhap_Tai_Khoan_AcademicSentinel.xlsx");
        }

        /// <summary>
        /// MOD02-F07: Đọc file Excel (.xlsx / .xls) để tự động tạo tài khoản hàng loạt
        /// </summary>
        [HttpPost("users/import-excel")]
        public async Task<IActionResult> ImportUsersFromExcel([FromForm] IFormFile? file)
        {
            if (file == null || file.Length == 0)
                return BadRequest(new { message = "Vui lòng chọn tệp Excel (.xlsx hoặc .xls) hợp lệ!" });

            var ext = Path.GetExtension(file.FileName).ToLower();
            if (ext != ".xlsx" && ext != ".xls")
                return BadRequest(new { message = "Định dạng tệp không được hỗ trợ. Vui lòng tải lên tệp .xlsx hoặc .xls!" });

            var roles = await _context.Roles.ToListAsync();
            var existingUsernames = await _context.Users.Select(u => u.Username.ToLower()).ToListAsync();
            var existingUsernamesSet = new HashSet<string>(existingUsernames);

            var createdUsers = new List<object>();
            var errorList = new List<object>();

            using (var stream = file.OpenReadStream())
            using (var workbook = new XLWorkbook(stream))
            {
                var ws = workbook.Worksheets.FirstOrDefault();
                if (ws == null)
                    return BadRequest(new { message = "Tệp Excel không chứa trang tính (sheet) nào!" });

                var lastRow = ws.LastRowUsed()?.RowNumber() ?? 0;
                if (lastRow < 2)
                    return BadRequest(new { message = "Tệp Excel không có dữ liệu tài khoản (cần ít nhất 1 dòng dữ liệu sau dòng tiêu đề)!" });

                for (int row = 2; row <= lastRow; row++)
                {
                    var usernameVal = ws.Cell(row, 1).GetString().Trim();
                    var fullNameVal = ws.Cell(row, 2).GetString().Trim();
                    var emailVal = ws.Cell(row, 3).GetString().Trim();
                    var roleVal = ws.Cell(row, 4).GetString().Trim();
                    var deptVal = ws.Cell(row, 5).GetString().Trim();
                    var cohortStr = ws.Cell(row, 6).GetString().Trim();
                    var pwdVal = ws.Cell(row, 7).GetString().Trim();

                    // Bỏ qua dòng trống hoàn toàn
                    if (string.IsNullOrWhiteSpace(usernameVal) && string.IsNullOrWhiteSpace(fullNameVal))
                        continue;

                    if (string.IsNullOrWhiteSpace(usernameVal) || string.IsNullOrWhiteSpace(fullNameVal))
                    {
                        errorList.Add(new { row, username = usernameVal, message = "Thiếu tên đăng nhập hoặc họ tên." });
                        continue;
                    }

                    var cleanUsername = usernameVal.ToLower();

                    if (existingUsernamesSet.Contains(cleanUsername))
                    {
                        errorList.Add(new { row, username = usernameVal, message = $"Tên đăng nhập '{usernameVal}' đã tồn tại trong hệ thống." });
                        continue;
                    }

                    // Chuẩn hóa vai trò: "sinh viên", "giảng viên", "admin"
                    string targetRoleName = "Student";
                    var lowerRole = roleVal.ToLower();
                    if (lowerRole.Contains("giảng viên") || lowerRole.Contains("teacher") || lowerRole.Contains("cố vấn") || lowerRole.Contains("gv"))
                        targetRoleName = "Teacher";
                    else if (lowerRole.Contains("admin") || lowerRole.Contains("quản trị"))
                        targetRoleName = "Admin";
                    else
                        targetRoleName = "Student";

                    // Kiểm tra ràng buộc bảo mật RBAC: MSSV vs MSNV
                    bool isStudentFormat = cleanUsername.StartsWith("sv") || (!string.IsNullOrWhiteSpace(emailVal) && emailVal.Contains("@student."));
                    bool isStaffFormat = cleanUsername.StartsWith("gv") || cleanUsername.StartsWith("teacher") || cleanUsername.StartsWith("nv") || cleanUsername == "admin" || (!string.IsNullOrWhiteSpace(emailVal) && emailVal.Contains("@university."));

                    if (isStudentFormat && (targetRoleName == "Teacher" || targetRoleName == "Admin"))
                    {
                        errorList.Add(new { row, username = usernameVal, message = $"Ràng buộc bảo mật: Mã số sinh viên ({usernameVal}) không được phân làm Giảng viên hoặc Admin." });
                        continue;
                    }

                    if (isStaffFormat && targetRoleName == "Student")
                    {
                        errorList.Add(new { row, username = usernameVal, message = $"Ràng buộc bảo mật: Mã số nhân viên ({usernameVal}) không được phân quyền sang Sinh viên." });
                        continue;
                    }

                    int? cohort = null;
                    if (int.TryParse(cohortStr, out int ch)) cohort = ch;
                    else cohort = DateTime.UtcNow.Year;

                    var finalPassword = string.IsNullOrWhiteSpace(pwdVal) ? "123456" : pwdVal;

                    var newUser = new User
                    {
                        Username = cleanUsername,
                        PasswordHash = HashPassword(finalPassword),
                        FullName = fullNameVal,
                        Email = string.IsNullOrWhiteSpace(emailVal) ? $"{cleanUsername}@student.edu.vn" : emailVal,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.Users.Add(newUser);
                    await _context.SaveChangesAsync();

                    var matchedRole = roles.FirstOrDefault(r => r.RoleName.Equals(targetRoleName, StringComparison.OrdinalIgnoreCase))
                                      ?? roles.FirstOrDefault(r => r.RoleName == "Student");

                    if (matchedRole != null)
                    {
                        _context.UserRoles.Add(new UserRole { UserId = newUser.UserId, RoleId = matchedRole.RoleId });
                    }

                    if (targetRoleName == "Student")
                    {
                        var sCode = usernameVal.ToUpper().StartsWith("SV") ? usernameVal.ToUpper() : $"SV{newUser.UserId:D6}";
                        _context.Students.Add(new Student
                        {
                            UserId = newUser.UserId,
                            StudentCode = sCode,
                            Major = string.IsNullOrWhiteSpace(deptVal) ? "Công nghệ Thông tin" : deptVal,
                            Cohort = cohort ?? DateTime.UtcNow.Year
                        });
                    }
                    else if (targetRoleName == "Teacher")
                    {
                        var tCode = usernameVal.ToUpper().StartsWith("GV") ? usernameVal.ToUpper() : $"GV{newUser.UserId:D3}";
                        _context.Teachers.Add(new Teacher
                        {
                            UserId = newUser.UserId,
                            TeacherCode = tCode,
                            Department = string.IsNullOrWhiteSpace(deptVal) ? "Khoa Công nghệ Thông tin" : deptVal
                        });
                    }

                    await _context.SaveChangesAsync();
                    existingUsernamesSet.Add(cleanUsername);

                    createdUsers.Add(new
                    {
                        userId = newUser.UserId,
                        username = newUser.Username,
                        fullName = newUser.FullName,
                        role = targetRoleName,
                        email = newUser.Email
                    });
                }
            }

            return Ok(new
            {
                status = "success",
                message = $"Đã xử lý xong file Excel: Tạo thành công {createdUsers.Count} tài khoản, {errorList.Count} dòng bị bỏ qua hoặc lỗi.",
                totalCreated = createdUsers.Count,
                totalErrors = errorList.Count,
                createdUsers,
                errors = errorList
            });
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
        /// MOD02-F05: Gán lại vai trò người dùng kèm kiểm tra ràng buộc nghiêm ngặt giữa MSSV và MSNV
        /// </summary>
        [HttpPut("users/{userId}/role")]
        public async Task<IActionResult> AssignRole(int userId, [FromBody] ChangeRoleDto dto)
        {
            var user = await _context.Users
                .Include(u => u.UserRoles)
                .Include(u => u.Teacher)
                .Include(u => u.Student)
                .FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null) return NotFound(new { message = "Không tìm thấy người dùng!" });

            var role = await _context.Roles.FirstOrDefaultAsync(r => r.RoleName.ToLower() == dto.RoleName.Trim().ToLower());
            if (role == null) return BadRequest(new { message = $"Vai trò '{dto.RoleName}' không hợp lệ!" });

            var targetRole = role.RoleName;

            // RÀNG BUỘC BẢO MẬT PHÂN QUYỀN (RBAC BOUNDARY CONSTRAINTS):
            // 1. Kiểm tra tài khoản sinh viên (MSSV)
            bool isStudentAccount = user.Student != null || 
                                    user.Username.StartsWith("sv", StringComparison.OrdinalIgnoreCase) ||
                                    (!string.IsNullOrEmpty(user.Email) && user.Email.Contains("@student.", StringComparison.OrdinalIgnoreCase));

            if (isStudentAccount && (targetRole.Equals("Teacher", StringComparison.OrdinalIgnoreCase) || targetRole.Equals("Admin", StringComparison.OrdinalIgnoreCase)))
            {
                var mssv = user.Student?.StudentCode ?? user.Username;
                return BadRequest(new 
                { 
                    status = "error",
                    code = "RESTRICT_STUDENT_ROLE_CHANGE",
                    message = $"RÀNG BUỘC BẢO MẬT HỆ THỐNG: Tài khoản mang Mã Số Sinh Viên ({mssv}) không được phép phân quyền sang Giảng viên hoặc Quản trị viên! Vui lòng chọn tính năng 'Tạo tài khoản Giảng viên độc lập' nếu sinh viên này tham gia công tác trợ giảng." 
                });
            }

            // 2. Kiểm tra tài khoản cán bộ / nhân viên / giảng viên (MSNV)
            bool isStaffAccount = user.Teacher != null ||
                                  user.Username.StartsWith("gv", StringComparison.OrdinalIgnoreCase) ||
                                  user.Username.StartsWith("teacher", StringComparison.OrdinalIgnoreCase) ||
                                  user.Username.StartsWith("nv", StringComparison.OrdinalIgnoreCase) ||
                                  user.Username.Equals("admin", StringComparison.OrdinalIgnoreCase) ||
                                  (!string.IsNullOrEmpty(user.Email) && user.Email.Contains("@university.", StringComparison.OrdinalIgnoreCase));

            if (isStaffAccount && targetRole.Equals("Student", StringComparison.OrdinalIgnoreCase))
            {
                var msnv = user.Teacher?.TeacherCode ?? user.Username;
                return BadRequest(new 
                { 
                    status = "error",
                    code = "RESTRICT_STAFF_ROLE_CHANGE",
                    message = $"RÀNG BUỘC BẢO MẬT HỆ THỐNG: Tài khoản mang Mã Số Nhân Viên / Giảng Viên ({msnv}) không được phép phân quyền sang Sinh viên!" 
                });
            }

            _context.UserRoles.RemoveRange(user.UserRoles);
            _context.UserRoles.Add(new UserRole { UserId = user.UserId, RoleId = role.RoleId });

            // Tự động bảo đảm hồ sơ tương ứng theo vai trò mới
            if (role.RoleName.Equals("Teacher", StringComparison.OrdinalIgnoreCase))
            {
                if (user.Teacher == null)
                {
                    _context.Teachers.Add(new Teacher
                    {
                        UserId = user.UserId,
                        TeacherCode = $"GV{user.UserId:D3}",
                        Department = "Khoa Công nghệ Thông tin"
                    });
                }
            }
            else if (role.RoleName.Equals("Student", StringComparison.OrdinalIgnoreCase))
            {
                if (user.Student == null)
                {
                    _context.Students.Add(new Student
                    {
                        UserId = user.UserId,
                        StudentCode = $"SV{DateTime.UtcNow.Year}{user.UserId:D3}",
                        Major = "Công nghệ Thông tin",
                        Cohort = DateTime.UtcNow.Year
                    });
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new 
            { 
                status = "success", 
                message = $"Đã cập nhật vai trò thành công sang '{role.RoleName}'!",
                userId = user.UserId,
                role = role.RoleName
            });
        }

        public class CreateSeparateAccountDto
        {
            public string? CustomUsername { get; set; }
            public string? Department { get; set; }
        }

        /// <summary>
        /// MOD02-F06: Áp dụng Giải pháp 2 - Tạo tài khoản công tác giảng dạy độc lập (Separation of Accounts)
        /// Giữ nguyên tài khoản sinh viên cá nhân để theo dõi học tập, cấp tài khoản giảng viên riêng biệt cho công tác giảng dạy.
        /// </summary>
        [HttpPost("users/{userId}/create-faculty-account")]
        public async Task<IActionResult> CreateSeparateFacultyAccount(int userId, [FromBody] CreateSeparateAccountDto? dto)
        {
            var user = await _context.Users
                .Include(u => u.Student)
                .FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null) return NotFound(new { message = "Không tìm thấy người dùng!" });

            // 1. Sinh username giảng viên công vụ độc lập
            string newUsername = dto?.CustomUsername?.Trim().ToLower() ?? "";
            if (string.IsNullOrWhiteSpace(newUsername))
            {
                newUsername = $"gv_{user.Username.ToLower()}";
            }

            // Kiểm tra trùng lặp username
            if (await _context.Users.AnyAsync(u => u.Username.ToLower() == newUsername))
            {
                newUsername = $"{newUsername}_{DateTime.UtcNow.Millisecond}";
            }

            var teacherRole = await _context.Roles.FirstOrDefaultAsync(r => r.RoleName.ToLower() == "teacher")
                              ?? await _context.Roles.FirstOrDefaultAsync(r => r.RoleId == 2);
            if (teacherRole == null) return BadRequest(new { message = "Không tìm thấy vai trò Giảng viên trong hệ thống!" });

            // 2. Email công vụ giảng viên theo chuẩn @university.edu.vn
            string teacherEmail = $"{newUsername}@university.edu.vn";

            var newFacultyUser = new User
            {
                Username = newUsername,
                PasswordHash = PasswordHelper.HashPassword("Password123!"),
                FullName = $"{user.FullName} (Giảng viên / TA)",
                Email = teacherEmail,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            _context.Users.Add(newFacultyUser);
            await _context.SaveChangesAsync();

            _context.UserRoles.Add(new UserRole
            {
                UserId = newFacultyUser.UserId,
                RoleId = teacherRole.RoleId
            });

            _context.Teachers.Add(new Teacher
            {
                UserId = newFacultyUser.UserId,
                TeacherCode = $"GV{newFacultyUser.UserId:D3}",
                Department = dto?.Department ?? "Khoa Công nghệ Thông tin"
            });

            await _context.SaveChangesAsync();

            return Ok(new
            {
                status = "success",
                message = $"Đã tạo thành công tài khoản Giảng viên độc lập cho '{user.FullName}' theo nguyên tắc Tách biệt tài khoản (Separation of Accounts)!",
                originalAccount = new 
                { 
                    userId = user.UserId, 
                    username = user.Username, 
                    fullName = user.FullName,
                    email = user.Email,
                    role = "Student",
                    note = "Tài khoản sinh viên được giữ nguyên để theo dõi số liệu học tập và cảnh báo cá nhân" 
                },
                newFacultyAccount = new
                {
                    userId = newFacultyUser.UserId,
                    username = newFacultyUser.Username,
                    fullName = newFacultyUser.FullName,
                    email = newFacultyUser.Email,
                    role = "Teacher",
                    teacherCode = $"GV{newFacultyUser.UserId:D3}",
                    defaultPassword = "Password123!",
                    note = "Tài khoản giảng dạy/trợ giảng độc lập dùng để quản lý lớp học và ghi sổ tư vấn"
                }
            });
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

        public record CreateCourseDto(
            string CourseCode, 
            string CourseName, 
            int Credits, 
            string? Description,
            bool OpenOffering = false,
            string? ClassCode = null,
            string? ClassName = null,
            string? TeacherIdentifier = null,
            string? Semester = "Học kỳ 2",
            string? AcademicYear = "2024-2025",
            List<string>? StudentCodes = null
        );

        /// <summary>
        /// MOD03-F01: Tạo mới học phần (hỗ trợ mở lớp, chọn giảng viên và ghi danh sinh viên ngay)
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

            CourseOffering? offering = null;
            int enrolledCount = 0;

            if (dto.OpenOffering && !string.IsNullOrWhiteSpace(dto.ClassCode))
            {
                var cleanClassCode = dto.ClassCode.Trim().ToUpper();
                var cl = await _context.Classes.FirstOrDefaultAsync(c => c.ClassCode == cleanClassCode);
                if (cl == null)
                {
                    cl = new Class
                    {
                        ClassCode = cleanClassCode,
                        ClassName = !string.IsNullOrWhiteSpace(dto.ClassName) ? dto.ClassName.Trim() : $"Lớp {cleanClassCode}",
                        Cohort = 2026
                    };
                    _context.Classes.Add(cl);
                    await _context.SaveChangesAsync();
                }

                Teacher? teacher = null;
                if (!string.IsNullOrWhiteSpace(dto.TeacherIdentifier))
                {
                    var cleanTeacher = dto.TeacherIdentifier.Trim().ToLower();
                    teacher = await _context.Teachers.Include(t => t.User)
                        .FirstOrDefaultAsync(t => (t.User != null && t.User.Username.ToLower() == cleanTeacher)
                                               || t.TeacherCode.ToLower() == cleanTeacher
                                               || t.TeacherId.ToString() == cleanTeacher);
                }

                if (teacher == null)
                {
                    teacher = await _context.Teachers.FirstOrDefaultAsync();
                }

                if (teacher != null)
                {
                    offering = new CourseOffering
                    {
                        CourseId = course.CourseId,
                        ClassId = cl.ClassId,
                        TeacherId = teacher.TeacherId,
                        Semester = !string.IsNullOrWhiteSpace(dto.Semester) ? dto.Semester.Trim() : "Học kỳ 2",
                        AcademicYear = !string.IsNullOrWhiteSpace(dto.AcademicYear) ? dto.AcademicYear.Trim() : "2024-2025"
                    };
                    _context.CourseOfferings.Add(offering);
                    await _context.SaveChangesAsync();

                    if (dto.StudentCodes != null && dto.StudentCodes.Count > 0)
                    {
                        var cleanStudentCodes = dto.StudentCodes
                            .Where(s => !string.IsNullOrWhiteSpace(s))
                            .Select(s => s.Trim().ToLower())
                            .Distinct()
                            .ToList();

                        var students = await _context.Students
                            .Where(s => cleanStudentCodes.Contains(s.StudentCode.ToLower()))
                            .ToListAsync();

                        foreach (var s in students)
                        {
                            var enrollment = new Enrollment
                            {
                                OfferingId = offering.OfferingId,
                                StudentId = s.StudentId,
                                EnrollmentDate = DateTime.UtcNow
                            };
                            _context.Enrollments.Add(enrollment);
                            await _context.SaveChangesAsync();

                            var record = new LearningRecord
                            {
                                EnrollmentId = enrollment.EnrollmentId,
                                AttendanceRate = 95.0,
                                QuizAvg = 8.0,
                                AssignmentCompletion = 90.0,
                                MissingAssignment = 0,
                                LMSLoginCount = 20,
                                LMSActiveDays = 12,
                                RecordedAt = DateTime.UtcNow
                            };
                            _context.LearningRecords.Add(record);
                            enrolledCount++;
                        }
                        await _context.SaveChangesAsync();
                    }
                }
            }

            var msg = $"Thêm học phần '{course.CourseName}' thành công!";
            if (offering != null)
            {
                msg += $" Đã mở lớp {dto.ClassCode.Trim().ToUpper()} và ghi danh {enrolledCount} sinh viên.";
            }

            return Ok(new { 
                status = "success", 
                message = msg, 
                courseId = course.CourseId,
                offeringId = offering?.OfferingId,
                enrolledCount = enrolledCount
            });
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
        /// MOD03-F04: Xem thông tin chi tiết học phần, danh sách đợt mở lớp và danh sách sinh viên đăng ký
        /// </summary>
        [HttpGet("courses/{courseCode}/details")]
        public async Task<IActionResult> GetCourseDetails(string courseCode)
        {
            var cleanCode = courseCode.Trim().ToLower();
            var course = await _context.Courses
                .FirstOrDefaultAsync(c => c.CourseCode.ToLower() == cleanCode || c.CourseId.ToString() == cleanCode);

            if (course == null)
            {
                return NotFound(new { message = $"Không tìm thấy học phần '{courseCode}'!" });
            }

            // 1. Danh sách các đợt mở lớp (CourseOfferings)
            var offerings = await (from o in _context.CourseOfferings
                                   join cl in _context.Classes on o.ClassId equals cl.ClassId
                                   join t in _context.Teachers on o.TeacherId equals t.TeacherId
                                   join tu in _context.Users on t.UserId equals tu.UserId
                                   where o.CourseId == course.CourseId
                                   select new
                                   {
                                       offeringId = o.OfferingId,
                                       classId = cl.ClassId,
                                       classCode = cl.ClassCode,
                                       className = cl.ClassName,
                                       teacherId = t.TeacherId,
                                       teacherCode = t.TeacherCode,
                                       teacherName = tu.FullName,
                                       teacherEmail = tu.Email,
                                       semester = o.Semester,
                                       academicYear = o.AcademicYear,
                                       enrolledCount = _context.Enrollments.Count(e => e.OfferingId == o.OfferingId)
                                   }).ToListAsync();

            // 2. Danh sách sinh viên đăng ký học phần (Enrollments)
            var rawStudents = await (from e in _context.Enrollments
                                     join o in _context.CourseOfferings on e.OfferingId equals o.OfferingId
                                     join cl in _context.Classes on o.ClassId equals cl.ClassId
                                     join s in _context.Students on e.StudentId equals s.StudentId
                                     join u in _context.Users on s.UserId equals u.UserId
                                     where o.CourseId == course.CourseId
                                     select new
                                     {
                                         e.EnrollmentId,
                                         o.OfferingId,
                                         cl.ClassCode,
                                         cl.ClassName,
                                         s.StudentId,
                                         s.StudentCode,
                                         u.FullName,
                                         u.Email,
                                         s.Major,
                                         s.Cohort,
                                         e.EnrollmentDate,
                                         e.FinalScore,
                                         Record = _context.LearningRecords
                                                    .Where(r => r.EnrollmentId == e.EnrollmentId)
                                                    .OrderByDescending(r => r.RecordedAt)
                                                    .FirstOrDefault(),
                                         Assessment = _context.RiskAssessments
                                                        .Where(ra => ra.EnrollmentId == e.EnrollmentId)
                                                        .OrderByDescending(ra => ra.AssessedAt)
                                                        .FirstOrDefault()
                                     }).ToListAsync();

            var students = new List<object>();
            int highRiskCount = 0;
            int mediumRiskCount = 0;
            int lowRiskCount = 0;

            // Đồng bộ mô hình dự báo AI XGBoost thống nhất với Teacher Portal
            foreach (var s in rawStudents)
            {
                double clicks = s.Record != null ? s.Record.LMSLoginCount * 4.0 : 40.0;
                double days = s.Record?.LMSActiveDays ?? 15.0;
                double mean = days > 0 ? clicks / days : 5.0;
                double score = s.Record != null ? s.Record.QuizAvg * 10.0 : 65.0;
                double assess = s.Record != null ? (5 - s.Record.MissingAssignment) : 3.0;

                string level = "Thấp";
                double riskPercent = 20.0;

                var req = new
                {
                    student_id = s.StudentCode,
                    student_name = s.FullName,
                    course_code = course.CourseCode,
                    algorithm = "xgboost",
                    total_clicks = clicks,
                    mean_clicks = mean,
                    active_days = days,
                    avg_score = score,
                    assessments_completed = assess
                };

                try
                {
                    var aiRes = await _aiClient.PredictRiskAsync(req);
                    var root = aiRes.RootElement;
                    level = root.TryGetProperty("risk_level", out var rl) ? rl.GetString() ?? "Thấp" : "Thấp";
                    if (root.TryGetProperty("risk_percentage", out var rp) && !string.IsNullOrEmpty(rp.GetString()))
                    {
                        var cleanStr = rp.GetString()!.Replace("%", "").Trim();
                        if (double.TryParse(cleanStr, System.Globalization.CultureInfo.InvariantCulture, out var parsed))
                        {
                            riskPercent = parsed;
                        }
                    }
                    else if (root.TryGetProperty("risk_score", out var rs))
                    {
                        riskPercent = Math.Round(rs.GetDouble() * 100, 1);
                    }
                }
                catch
                {
                    // Fallback theo rule học tập tương tự AI Service nếu service bận
                    if (s.Assessment != null)
                    {
                        level = s.Assessment.RiskLevel;
                        riskPercent = Math.Round(s.Assessment.RiskProbability * 100, 1);
                    }
                    else if (s.Record != null)
                    {
                        if (s.Record.AttendanceRate < 70 || s.Record.MissingAssignment >= 3)
                        {
                            level = "Cao";
                            riskPercent = 95.0;
                        }
                        else if (s.Record.AttendanceRate < 85 || s.Record.MissingAssignment >= 1)
                        {
                            level = "Trung bình";
                            riskPercent = 55.0;
                        }
                        else
                        {
                            level = "Thấp";
                            riskPercent = 20.0;
                        }
                    }
                }

                if (level.Equals("Cao", StringComparison.OrdinalIgnoreCase) || level.Equals("High", StringComparison.OrdinalIgnoreCase))
                    highRiskCount++;
                else if (level.Equals("Trung bình", StringComparison.OrdinalIgnoreCase) || level.Equals("Medium", StringComparison.OrdinalIgnoreCase))
                    mediumRiskCount++;
                else
                    lowRiskCount++;

                students.Add(new
                {
                    enrollmentId = s.EnrollmentId,
                    offeringId = s.OfferingId,
                    classCode = s.ClassCode,
                    className = s.ClassName,
                    studentId = s.StudentId,
                    studentCode = s.StudentCode,
                    fullName = s.FullName,
                    email = s.Email,
                    major = s.Major ?? "Công nghệ Thông tin",
                    cohort = s.Cohort,
                    enrollmentDate = s.EnrollmentDate.ToString("dd/MM/yyyy"),
                    finalScore = s.FinalScore,
                    attendanceRate = s.Record?.AttendanceRate ?? 100.0,
                    quizAvg = s.Record != null ? Math.Round(s.Record.QuizAvg, 1) : 7.0,
                    missingAssignment = s.Record?.MissingAssignment ?? 0,
                    riskLevel = level,
                    riskProbability = Math.Round(riskPercent, 1)
                });
            }

            int uniqueStudentCount = rawStudents.Select(s => s.StudentId).Distinct().Count();

            return Ok(new
            {
                course = new
                {
                    courseId = course.CourseCode,
                    courseName = course.CourseName,
                    credits = course.Credits,
                    department = "Khoa Công nghệ Thông tin",
                    description = course.Description,
                    offeringsCount = offerings.Count,
                    enrolledCount = students.Count,
                    uniqueStudentCount,
                    highRiskCount,
                    mediumRiskCount,
                    lowRiskCount
                },
                offerings,
                students
            });
        }

        /// <summary>
        /// Danh sách giảng viên phục vụ phân công và mở lớp
        /// </summary>
        [HttpGet("teachers")]
        public async Task<IActionResult> GetTeachers()
        {
            var teachers = await (from t in _context.Teachers
                                  join u in _context.Users on t.UserId equals u.UserId
                                  select new
                                  {
                                      teacherId = t.TeacherId,
                                      teacherCode = t.TeacherCode,
                                      username = u.Username,
                                      fullName = u.FullName,
                                      email = u.Email,
                                      department = t.Department
                                  }).OrderBy(t => t.teacherCode).ToListAsync();

            return Ok(new { total = teachers.Count, teachers });
        }

        /// <summary>
        /// Danh sách sinh viên phục vụ ghi danh học phần
        /// </summary>
        [HttpGet("students")]
        public async Task<IActionResult> GetStudents()
        {
            var students = await (from s in _context.Students
                                  join u in _context.Users on s.UserId equals u.UserId
                                  select new
                                  {
                                      studentId = s.StudentId,
                                      studentCode = s.StudentCode,
                                      username = u.Username,
                                      fullName = u.FullName,
                                      email = u.Email,
                                      major = s.Major,
                                      cohort = s.Cohort
                                  }).OrderBy(s => s.studentCode).ToListAsync();

            return Ok(new { total = students.Count, students });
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
                await _context.SaveChangesAsync();

                // Tự động kích hoạt AI XGBoost dự báo lại & lưu RiskAssessment mới nhất ngay khi nạp Excel
                try
                {
                    double clicks = record.LMSLoginCount * 4.0;
                    double days = record.LMSActiveDays;
                    double mean = days > 0 ? clicks / days : 6.0;
                    double score = record.QuizAvg * 10.0;
                    double assess = Math.Max(0.0, 5.0 - record.MissingAssignment);

                    var aiRes = await _aiClient.PredictRiskAsync(new
                    {
                        student_id = s.StudentCode,
                        student_name = s.StudentCode,
                        course_code = c.CourseCode,
                        algorithm = "xgboost",
                        total_clicks = clicks,
                        mean_clicks = mean,
                        active_days = days,
                        avg_score = score,
                        assessments_completed = assess
                    });
                    var root = aiRes.RootElement;
                    double newProb = root.TryGetProperty("risk_score", out var rs) ? rs.GetDouble() : 0.35;
                    string newLevel = newProb >= 0.7 ? "Cao" : (newProb >= 0.4 ? "Trung bình" : "Thấp");

                    var defaultModel = await _context.ModelVersions.FirstOrDefaultAsync();
                    _context.RiskAssessments.Add(new RiskAssessment
                    {
                        EnrollmentId = enrollment.EnrollmentId,
                        RecordId = record.RecordId,
                        ModelVersionId = defaultModel?.ModelVersionId ?? 1,
                        RiskProbability = newProb,
                        RiskLevel = newLevel,
                        PredictionLabel = newProb >= 0.7 ? "Nguy cơ rớt cao" : (newProb >= 0.4 ? "Cần theo dõi" : "An toàn"),
                        AssessedAt = DateTime.UtcNow
                    });

                    // Tự động gửi thông báo thời gian thực cho sinh viên ngay khi nạp dữ liệu LMS mới
                    int riskPctInt = (int)Math.Round(newProb * 100.0);
                    string notifType = newProb >= 0.7 ? "Warning" : (newProb >= 0.4 ? "Reminder" : "Success");
                    string notifTitle = newProb >= 0.7
                        ? $"Cảnh báo nguy cơ cao: Học phần {c.CourseName} ({c.CourseCode})"
                        : (newProb >= 0.4
                            ? $"Nhắc nhở học vụ: Học phần {c.CourseName} ({c.CourseCode})"
                            : $"Chúc mừng tiến bộ: Học phần {c.CourseName} ({c.CourseCode})");
                    string notifMsg = newProb >= 0.7
                        ? $"Dữ liệu LMS mới cập nhật — Hệ thống AI phát hiện nguy cơ trượt học phần ở mức {riskPctInt}%. Lộ trình phục hồi học tập khẩn cấp mới đã được kích hoạt."
                        : (newProb >= 0.4
                            ? $"Dữ liệu LMS mới cập nhật — Nguy cơ học vụ ở mức trung bình ({riskPctInt}%). Hãy hoàn thành các nhiệm vụ ôn tập mới được đề xuất."
                            : $"Dữ liệu LMS mới cập nhật — Nguy cơ trượt môn đã giảm về vùng An toàn ({riskPctInt}%). Hãy tiếp tục duy trì phong độ để chinh phục điểm A!");

                    _context.Notifications.Add(new Notification
                    {
                        UserId = s.UserId,
                        Title = notifTitle,
                        Message = notifMsg,
                        Type = notifType,
                        IsRead = false,
                        CreatedAt = DateTime.UtcNow
                    });
                }
                catch
                {
                    // Bỏ qua nếu AI Service tạm thời bận
                }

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

        private sealed record AdminRiskRow(
            string StudentId,
            string FullName,
            string Email,
            string ClassCode,
            string CourseCode,
            string CourseName,
            double RiskProbability,
            string RiskLevel,
            string PredictionLabel,
            DateTime AssessedAt,
            bool HasLearningPlan
        );

        /// <summary>
        /// Tổng hợp đúng 1 bản ghi nguy cơ MỚI NHẤT cho mỗi lượt đăng ký (Enrollment) — loại bỏ hoàn toàn trùng lặp lịch sử
        /// </summary>
        private async Task<List<AdminRiskRow>> BuildLatestAtRiskRowsAsync(double minRiskPercent = 40.0)
        {
            var enrollments = await (from e in _context.Enrollments
                                     join s in _context.Students on e.StudentId equals s.StudentId
                                     join u in _context.Users on s.UserId equals u.UserId
                                     join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                     join c in _context.Courses on co.CourseId equals c.CourseId
                                     join cl in _context.Classes on co.ClassId equals cl.ClassId
                                     select new
                                     {
                                         e.EnrollmentId,
                                         s.StudentCode,
                                         u.FullName,
                                         u.Email,
                                         cl.ClassCode,
                                         c.CourseCode,
                                         c.CourseName,
                                         LatestRecord = _context.LearningRecords
                                             .Where(r => r.EnrollmentId == e.EnrollmentId)
                                             .OrderByDescending(r => r.RecordedAt)
                                             .FirstOrDefault(),
                                         LatestAssessment = _context.RiskAssessments
                                             .Where(a => a.EnrollmentId == e.EnrollmentId)
                                             .OrderByDescending(a => a.AssessedAt)
                                             .FirstOrDefault(),
                                         HasLearningPlan = _context.LearningPlans.Any(p => p.EnrollmentId == e.EnrollmentId)
                                     }).ToListAsync();

            var rows = new List<AdminRiskRow>();

            foreach (var item in enrollments)
            {
                double riskPct;
                string riskLevel;
                string predLabel;
                DateTime assessedAt;

                if (item.LatestAssessment != null)
                {
                    riskPct = Math.Round(item.LatestAssessment.RiskProbability * 100.0, 1);
                    riskLevel = riskPct >= 70.0 ? "Cao" : (riskPct >= 40.0 ? "Trung bình" : "Thấp");
                    predLabel = item.LatestAssessment.PredictionLabel ?? (riskPct >= 70.0 ? "Nguy cơ rớt cao" : "Cần theo dõi");
                    assessedAt = item.LatestAssessment.AssessedAt;
                }
                else if (item.LatestRecord != null)
                {
                    double clicks = item.LatestRecord.LMSLoginCount * 4.0;
                    double days = item.LatestRecord.LMSActiveDays;
                    double mean = days > 0 ? clicks / days : 6.0;
                    double score = item.LatestRecord.QuizAvg * 10.0;
                    double assess = Math.Max(0.0, 5.0 - item.LatestRecord.MissingAssignment);

                    try
                    {
                        var aiRes = await _aiClient.PredictRiskAsync(new
                        {
                            student_id = item.StudentCode,
                            student_name = item.FullName,
                            course_code = item.CourseCode,
                            algorithm = "xgboost",
                            total_clicks = clicks,
                            mean_clicks = mean,
                            active_days = days,
                            avg_score = score,
                            assessments_completed = assess
                        });
                        var root = aiRes.RootElement;
                        double prob = root.TryGetProperty("risk_score", out var rs) ? rs.GetDouble() : 0.45;
                        riskPct = Math.Round(prob * 100.0, 1);
                    }
                    catch
                    {
                        riskPct = item.LatestRecord.AttendanceRate < 75 || item.LatestRecord.QuizAvg < 5.5 ? 85.0 : 45.0;
                    }

                    riskLevel = riskPct >= 70.0 ? "Cao" : (riskPct >= 40.0 ? "Trung bình" : "Thấp");
                    predLabel = riskPct >= 70.0 ? "Nguy cơ rớt cao" : (riskPct >= 40.0 ? "Cần lưu ý" : "An toàn");
                    assessedAt = item.LatestRecord.RecordedAt;
                }
                else
                {
                    continue;
                }

                if (riskPct >= minRiskPercent)
                {
                    rows.Add(new AdminRiskRow(
                        item.StudentCode,
                        item.FullName,
                        item.Email ?? "",
                        item.ClassCode,
                        item.CourseCode,
                        item.CourseName,
                        riskPct,
                        riskLevel,
                        predLabel,
                        assessedAt,
                        item.HasLearningPlan
                    ));
                }
            }

            return rows
                .GroupBy(r => $"{r.StudentId}|{r.CourseCode}")
                .Select(g => g.OrderByDescending(x => x.AssessedAt).First())
                .OrderByDescending(r => r.RiskProbability)
                .ThenBy(r => r.StudentId)
                .ToList();
        }

        /// <summary>
        /// MOD12-F03: Danh sách sinh viên có nguy cơ cao cần can thiệp khẩn cấp (đã khử trùng lặp)
        /// </summary>
        [HttpGet("reports/at-risk-students")]
        public async Task<IActionResult> GetAtRiskStudents()
        {
            var rows = await BuildLatestAtRiskRowsAsync(minRiskPercent: 70.0);
            var students = rows.Select(r => new
            {
                studentId = r.StudentId,
                fullName = r.FullName,
                email = r.Email,
                classCode = r.ClassCode,
                courseCode = r.CourseCode,
                courseName = r.CourseName,
                riskProbability = r.RiskProbability,
                riskLevel = r.RiskLevel,
                predictionLabel = r.PredictionLabel,
                assessedAt = r.AssessedAt,
                hasLearningPlan = r.HasLearningPlan
            }).ToList();

            return Ok(new
            {
                totalAtRisk = students.Count,
                students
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
        /// MOD12-F06: Xuất danh sách sinh viên nguy cơ cao & trung bình cần can thiệp ra tệp Excel (.xlsx) — mỗi SV/môn 1 dòng duy nhất
        /// </summary>
        [HttpGet("reports/export-excel")]
        public async Task<IActionResult> ExportAtRiskExcel()
        {
            var riskList = await BuildLatestAtRiskRowsAsync(minRiskPercent: 40.0);

            using var workbook = new XLWorkbook();
            var ws = workbook.Worksheets.Add("SinhVienNguyCo");

            int totalCols = 10;

            // Header Tiêu đề Báo cáo
            ws.Cell(1, 1).Value = "BÁO CÁO TỔNG HỢP NGUY CƠ HỌC VỤ & DANH SÁCH SINH VIÊN CẦN CAN THIỆP";
            ws.Range(1, 1, 1, totalCols).Merge().Style
                .Font.SetBold().Font.SetFontSize(15).Font.SetFontColor(XLColor.Navy)
                .Alignment.SetHorizontal(XLAlignmentHorizontalValues.Center);

            int highCount = riskList.Count(x => x.RiskProbability >= 70.0);
            int medCount = riskList.Count(x => x.RiskProbability >= 40.0 && x.RiskProbability < 70.0);
            ws.Cell(2, 1).Value = $"Tổng số bản ghi cần theo dõi: {riskList.Count} (Nguy cơ Cao: {highCount} • Trung bình: {medCount}) • Thời điểm xuất: {DateTime.Now:dd/MM/yyyy HH:mm} • Hệ thống Academic Sentinel";
            ws.Range(2, 1, 2, totalCols).Merge().Style
                .Font.SetItalic().Font.SetFontSize(10).Font.SetFontColor(XLColor.Gray)
                .Alignment.SetHorizontal(XLAlignmentHorizontalValues.Center);

            // Cột tiêu đề
            string[] headers = { "STT", "Mã SV", "Họ và Tên", "Email", "Lớp", "Mã Môn", "Tên Học Phần", "Xác Suất Rớt (%)", "Mức Nguy Cơ", "Đã Có Lộ Trình" };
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
            for (int i = 0; i < riskList.Count; i++)
            {
                var item = riskList[i];
                ws.Cell(rowIdx, 1).Value = i + 1;
                ws.Cell(rowIdx, 2).Value = item.StudentId;
                ws.Cell(rowIdx, 3).Value = item.FullName;
                ws.Cell(rowIdx, 4).Value = item.Email;
                ws.Cell(rowIdx, 5).Value = item.ClassCode;
                ws.Cell(rowIdx, 6).Value = item.CourseCode;
                ws.Cell(rowIdx, 7).Value = item.CourseName;
                ws.Cell(rowIdx, 8).Value = item.RiskProbability;
                ws.Cell(rowIdx, 9).Value = item.RiskLevel;
                ws.Cell(rowIdx, 10).Value = item.HasLearningPlan ? "Đã kích hoạt" : "Chưa có";

                // Định dạng màu cho cột nguy cơ
                if (item.RiskProbability >= 70.0)
                {
                    ws.Cell(rowIdx, 8).Style.Font.Bold = true;
                    ws.Cell(rowIdx, 8).Style.Font.FontColor = XLColor.Red;
                    ws.Cell(rowIdx, 9).Style.Font.Bold = true;
                    ws.Cell(rowIdx, 9).Style.Font.FontColor = XLColor.FromHtml("#b91c1c");
                }
                else
                {
                    ws.Cell(rowIdx, 8).Style.Font.Bold = true;
                    ws.Cell(rowIdx, 8).Style.Font.FontColor = XLColor.DarkOrange;
                    ws.Cell(rowIdx, 9).Style.Font.Bold = true;
                    ws.Cell(rowIdx, 9).Style.Font.FontColor = XLColor.DarkOrange;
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
