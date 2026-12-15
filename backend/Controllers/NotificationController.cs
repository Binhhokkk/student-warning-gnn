using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AcademicWarningApi.Data;
using AcademicWarningApi.Models;

namespace AcademicWarningApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Route("api/notifications")]
    public class NotificationController : ControllerBase
    {
        private readonly AcademicDbContext _context;

        public NotificationController(AcademicDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// MOD10-F02 & MOD10-F04: Lấy danh sách thông báo theo người dùng, hỗ trợ lọc và đếm số chưa đọc
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetNotifications([FromQuery] string? username, [FromQuery] bool? unreadOnly)
        {
            var query = _context.Notifications.AsQueryable();

            if (!string.IsNullOrWhiteSpace(username))
            {
                var cleanUsername = username.Trim().ToLower();
                var user = await _context.Users.FirstOrDefaultAsync(u => u.Username.ToLower() == cleanUsername);
                if (user != null)
                {
                    query = query.Where(n => n.UserId == user.UserId);
                }
            }

            if (unreadOnly.HasValue && unreadOnly.Value)
            {
                query = query.Where(n => !n.IsRead);
            }

            var list = await query.OrderByDescending(n => n.CreatedAt).ToListAsync();
            int unreadCount = list.Count(n => !n.IsRead);

            return Ok(new
            {
                total = list.Count,
                unreadCount = unreadCount,
                notifications = list.Select(n => new
                {
                    n.NotificationId,
                    n.UserId,
                    n.Title,
                    n.Message,
                    n.Type,
                    n.IsRead,
                    CreatedAt = DateTime.SpecifyKind(n.CreatedAt, DateTimeKind.Utc)
                })
            });
        }

        /// <summary>
        /// MOD10-F03: Đánh dấu 1 thông báo là đã đọc
        /// </summary>
        [HttpPut("{id}/read")]
        public async Task<IActionResult> MarkAsRead(long id)
        {
            var item = await _context.Notifications.FindAsync(id);
            if (item == null) return NotFound(new { message = "Không tìm thấy thông báo" });

            item.IsRead = true;
            await _context.SaveChangesAsync();

            return Ok(new { status = "success", message = "Đã đánh dấu thông báo là đã đọc!" });
        }

        /// <summary>
        /// MOD10-F03: Đánh dấu tất cả thông báo của một người dùng là đã đọc
        /// </summary>
        [HttpPut("mark-all-read")]
        public async Task<IActionResult> MarkAllAsRead([FromQuery] string username)
        {
            if (string.IsNullOrWhiteSpace(username))
                return BadRequest(new { message = "Vui lòng truyền username!" });

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Username.ToLower() == username.Trim().ToLower());
            if (user == null) return NotFound(new { message = "Không tìm thấy người dùng" });

            var unreadList = await _context.Notifications
                .Where(n => n.UserId == user.UserId && !n.IsRead)
                .ToListAsync();

            foreach (var n in unreadList)
            {
                n.IsRead = true;
            }

            await _context.SaveChangesAsync();
            return Ok(new { status = "success", updatedCount = unreadList.Count });
        }

        public record CreateNotificationDto(string Username, string Title, string Message, string? Type);

        /// <summary>
        /// MOD10-F01 & MOD10-F06: Tạo thông báo mới và tránh thông báo trùng lặp
        /// </summary>
        [HttpPost]
        public async Task<IActionResult> CreateNotification([FromBody] CreateNotificationDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Username) || string.IsNullOrWhiteSpace(dto.Title) || string.IsNullOrWhiteSpace(dto.Message))
            {
                return BadRequest(new { message = "Vui lòng nhập đầy đủ thông tin thông báo!" });
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Username.ToLower() == dto.Username.Trim().ToLower());
            if (user == null) return NotFound(new { message = $"Không tìm thấy người dùng '{dto.Username}'" });

            // MOD10-F06: Chống trùng thông báo cùng nội dung trong vòng 24 giờ
            var yesterday = DateTime.UtcNow.AddHours(-24);
            var isDuplicate = await _context.Notifications.AnyAsync(n => 
                n.UserId == user.UserId && 
                n.Title == dto.Title && 
                n.CreatedAt >= yesterday);

            if (isDuplicate)
            {
                return Ok(new { status = "duplicate_skipped", message = "Thông báo tương tự đã được gửi trong vòng 24h qua." });
            }

            var notification = new Notification
            {
                UserId = user.UserId,
                Title = dto.Title.Trim(),
                Message = dto.Message.Trim(),
                Type = string.IsNullOrWhiteSpace(dto.Type) ? "Warning" : dto.Type.Trim(),
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            };

            _context.Notifications.Add(notification);
            await _context.SaveChangesAsync();

            return Ok(new { status = "success", notificationId = notification.NotificationId });
        }
    }
}
