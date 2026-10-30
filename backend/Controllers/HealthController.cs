using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AcademicWarningApi.Data;
using AcademicWarningApi.Services;

namespace AcademicWarningApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class HealthController : ControllerBase
    {
        private readonly AcademicDbContext _context;
        private readonly IAIServiceClient _aiClient;

        public HealthController(AcademicDbContext context, IAIServiceClient aiClient)
        {
            _context = context;
            _aiClient = aiClient;
        }

        /// <summary>
        /// MOD13-F01 & MOD13-F02: Kiểm tra sức khỏe toàn hệ thống (Backend, SQL Server & FastAPI AI Service)
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> CheckHealth()
        {
            bool dbOk = false;
            string dbError = string.Empty;
            int totalUsers = 0;

            try
            {
                totalUsers = await _context.Users.CountAsync();
                dbOk = true;
            }
            catch (Exception ex)
            {
                dbError = ex.Message;
            }

            bool aiOk = false;
            string aiDetails = string.Empty;

            try
            {
                var bench = await _aiClient.GetBenchmarkAsync();
                aiOk = true;
                aiDetails = "Dịch vụ AI FastAPI đang hoạt động sẵn sàng.";
            }
            catch (Exception ex)
            {
                aiDetails = $"Không kết nối được tới AI Service: {ex.Message}";
            }

            var activeModel = await _context.ModelVersions
                .Where(m => m.IsActive)
                .Select(m => new { m.ModelName, m.Version, m.ModelPath })
                .FirstOrDefaultAsync();

            var status = (dbOk && aiOk) ? "Healthy" : (dbOk ? "Degraded" : "Unhealthy");

            return Ok(new
            {
                status = status,
                timestamp = DateTime.UtcNow,
                components = new
                {
                    backendApi = new { status = "Up", runtime = ".NET 10.0 Web API" },
                    database = new { status = dbOk ? "Connected" : "Disconnected", userCount = totalUsers, error = dbError },
                    aiService = new { status = aiOk ? "Online" : "Offline", note = aiDetails, activeModel = activeModel }
                }
            });
        }
    }
}
