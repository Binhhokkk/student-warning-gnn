using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AcademicWarningApi.Data;
using AcademicWarningApi.Models;
using System.Security.Cryptography;
using System.Text;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;
using Microsoft.IdentityModel.Tokens;

namespace AcademicWarningApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AcademicDbContext _context;
        private readonly IConfiguration _config;

        public AuthController(AcademicDbContext context, IConfiguration config)
        {
            _context = context;
            _config = config;
        }

        public record LoginDto(string Username, string Password);
        public record ChangePasswordDto(string Username, string OldPassword, string NewPassword);

        public static string HashPassword(string password)
        {
            using var sha = SHA256.Create();
            var bytes = Encoding.UTF8.GetBytes(password);
            var hash = sha.ComputeHash(bytes);
            return BitConverter.ToString(hash).Replace("-", "").ToLowerInvariant();
        }

        private string GenerateJwtToken(User user, string roleName, string studentCode)
        {
            var jwtKey = _config["Jwt:Key"] ?? "EduTrackAI_SecretKey_GNN_2026_SecureKey_LongEnough_32Bytes!";
            var jwtIssuer = _config["Jwt:Issuer"] ?? "EduTrackAI_Backend";
            var jwtAudience = _config["Jwt:Audience"] ?? "EduTrackAI_Clients";
            int expiryDays = int.TryParse(_config["Jwt:ExpiryDays"], out int d) ? d : 7;

            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
                new Claim(ClaimTypes.Name, user.Username),
                new Claim(ClaimTypes.Role, roleName),
                new Claim(ClaimTypes.Email, user.Email ?? string.Empty),
                new Claim("studentId", studentCode ?? user.Username),
                new Claim("fullName", user.FullName ?? user.Username)
            };

            var token = new JwtSecurityToken(
                issuer: jwtIssuer,
                audience: jwtAudience,
                claims: claims,
                expires: DateTime.UtcNow.AddDays(expiryDays),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        /// <summary>
        /// MOD01-F01 & MOD01-F03: Đăng nhập hệ thống, kiểm tra trạng thái tài khoản và cấp JWT Bearer Token
        /// </summary>
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Username) || string.IsNullOrWhiteSpace(dto.Password))
                return BadRequest(new { message = "Vui lòng nhập tên đăng nhập và mật khẩu!" });

            var inputUsername = dto.Username.Trim().ToLower();
            // Hỗ trợ alias đăng nhập demo thuận tiện
            if (inputUsername == "student1") inputUsername = "sv2026101";
            else if (inputUsername == "student2") inputUsername = "sv2026102";
            else if (inputUsername == "student3") inputUsername = "sv2026103";

            var pwdHash = HashPassword(dto.Password);
            var user = await _context.Users
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .Include(u => u.Student)
                .Include(u => u.Teacher)
                .FirstOrDefaultAsync(u => u.Username.ToLower() == inputUsername && u.PasswordHash == pwdHash);

            if (user == null)
                return Unauthorized(new { message = "Tên đăng nhập hoặc mật khẩu không chính xác!" });

            // MOD01-F03: Kiểm tra trạng thái tài khoản hoạt động
            if (!user.IsActive)
            {
                return StatusCode(403, new { message = "Tài khoản của bạn đã bị khóa hoặc ngừng kích hoạt. Vui lòng liên hệ Quản trị viên!" });
            }

            // MOD01-F04: Lấy role từ bảng quan hệ Roles để điều hướng
            var roleName = user.UserRoles.FirstOrDefault()?.Role?.RoleName ?? "Student";
            var normalizedRole = roleName.ToLower();

            string studentCode = string.Empty;
            string className = "CNTT-K18A";

            if (user.Student != null)
            {
                studentCode = user.Student.StudentCode;
                // Lấy tên lớp thực tế từ khóa ngoại
                var enrolledClass = await (from e in _context.Enrollments
                                           join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                                           join cl in _context.Classes on co.ClassId equals cl.ClassId
                                           where e.StudentId == user.Student.StudentId
                                           select cl.ClassName).FirstOrDefaultAsync();
                if (!string.IsNullOrEmpty(enrolledClass))
                {
                    className = enrolledClass;
                }
            }

            // MOD01-NFR02: Tạo JWT Token có chữ ký HMAC-SHA256
            var jwtToken = GenerateJwtToken(user, roleName, studentCode);

            return Ok(new
            {
                status = "success",
                user = new
                {
                    id = user.UserId,
                    username = user.Username,
                    fullName = user.FullName,
                    email = user.Email,
                    role = normalizedRole,
                    studentId = !string.IsNullOrEmpty(studentCode) ? studentCode : user.Username,
                    className = className
                },
                token = jwtToken
            });
        }

        /// <summary>
        /// MOD01-F04 & Bảo mật tài khoản: Đổi mật khẩu người dùng
        /// </summary>
        [HttpPost("change-password")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Username) || string.IsNullOrWhiteSpace(dto.OldPassword) || string.IsNullOrWhiteSpace(dto.NewPassword))
                return BadRequest(new { message = "Vui lòng nhập đầy đủ thông tin mật khẩu cũ và mới!" });

            if (dto.NewPassword.Length < 6)
                return BadRequest(new { message = "Mật khẩu mới phải có tối thiểu 6 ký tự!" });

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Username.ToLower() == dto.Username.Trim().ToLower());
            if (user == null)
                return NotFound(new { message = "Không tìm thấy người dùng!" });

            var oldHash = HashPassword(dto.OldPassword);
            if (user.PasswordHash != oldHash)
                return BadRequest(new { message = "Mật khẩu hiện tại không chính xác!" });

            user.PasswordHash = HashPassword(dto.NewPassword);
            await _context.SaveChangesAsync();

            return Ok(new { 
                status = "success", 
                message = "Đổi mật khẩu thành công! Bạn có thể sử dụng mật khẩu mới ngay bây giờ." 
            });
        }

        /// <summary>
        /// MOD01-F02: Đăng xuất người dùng
        /// </summary>
        [HttpPost("logout")]
        public IActionResult Logout()
        {
            return Ok(new { status = "success", message = "Đăng xuất thành công!" });
        }

        /// <summary>
        /// MOD01-F05: Xác thực phiên làm việc hiện tại
        /// </summary>
        [HttpGet("me")]
        public async Task<IActionResult> GetCurrentUser([FromQuery] string? username)
        {
            var targetUsername = username;
            if (string.IsNullOrWhiteSpace(targetUsername) && User.Identity?.IsAuthenticated == true)
            {
                targetUsername = User.Identity.Name;
            }

            if (string.IsNullOrWhiteSpace(targetUsername))
                return Unauthorized(new { message = "Chưa cung cấp thông tin phiên xác thực." });

            var user = await _context.Users
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .Include(u => u.Student)
                .Include(u => u.Teacher)
                .FirstOrDefaultAsync(u => u.Username.ToLower() == targetUsername.Trim().ToLower());

            if (user == null || !user.IsActive)
                return Unauthorized(new { message = "Phiên làm việc không hợp lệ hoặc tài khoản đã bị khóa." });

            var roleName = user.UserRoles.FirstOrDefault()?.Role?.RoleName ?? "Student";

            return Ok(new
            {
                id = user.UserId,
                username = user.Username,
                fullName = user.FullName,
                email = user.Email,
                role = roleName.ToLower(),
                studentId = user.Student?.StudentCode ?? user.Username,
                isActive = user.IsActive
            });
        }
    }
}
