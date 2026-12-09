using Microsoft.EntityFrameworkCore;
using AcademicWarningApi.Data;
using AcademicWarningApi.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;
using AcademicWarningApi.Repositories;

var builder = WebApplication.CreateBuilder(args);

// 1. Cấu hình Cơ sở dữ liệu SQL Server
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection") 
    ?? "Server=.\\SQLEXPRESS;Database=AcademicWarningDb;Trusted_Connection=True;TrustServerCertificate=True;";
builder.Services.AddDbContext<AcademicDbContext>(options =>
    options.UseSqlServer(connectionString));

// 2. HttpClient gọi AI Service — có Timeout 30s
builder.Services.AddHttpClient<IAIServiceClient, AIServiceClient>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(30);
    client.BaseAddress = new Uri(builder.Configuration.GetValue<string>("AIService:BaseUrl") ?? "http://127.0.0.1:8000");
});

// 3. Cấu hình CORS cho React Frontend (hỗ trợ cả Localhost và Web Vercel/Netlify)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.SetIsOriginAllowed(_ => true)
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

// 4. Cấu hình JWT Authentication & Phân quyền bảo mật (MOD01 & MOD02)
var jwtKey = builder.Configuration["Jwt:Key"] ?? "EduTrackAI_SecretKey_GNN_2026_SecureKey_LongEnough_32Bytes!";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "EduTrackAI_Backend";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "EduTrackAI_Clients";

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
        ValidateIssuer = true,
        ValidIssuer = jwtIssuer,
        ValidateAudience = true,
        ValidAudience = jwtAudience,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.Zero
    };
});
builder.Services.AddAuthorization();

// 5. Rate Limiting — Chống brute-force login (10 req/minute per IP)
builder.Services.AddRateLimiter(options =>
{
    options.AddFixedWindowLimiter("login_policy", limiterOptions =>
    {
        limiterOptions.PermitLimit = 10;
        limiterOptions.Window = TimeSpan.FromMinutes(1);
        limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        limiterOptions.QueueLimit = 2;
    });
    options.RejectionStatusCode = 429;
});

// 6. Đăng ký Repository vào DI Container
builder.Services.AddScoped<IAcademicRepository, AcademicRepository>();

builder.Services.AddControllers()
    .AddJsonOptions(opts =>
    {
        opts.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    });
builder.Services.AddOpenApi();

var app = builder.Build();

// Tự động kiểm tra và áp dụng EF Core Migrations khi ứng dụng khởi động
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AcademicDbContext>();
    try
    {
        db.Database.Migrate();
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning(ex, "Không thể tự động áp dụng migration khi khởi động: {Message}", ex.Message);
    }
}

app.UseCors("AllowAll");
app.UseRateLimiter();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// Endpoint Swagger UI tương tác trực tiếp
app.MapGet("/swagger", () => Results.Content(@"<!DOCTYPE html>
<html lang=""vi"">
<head>
    <meta charset=""utf-8"" />
    <meta name=""viewport"" content=""width=device-width, initial-scale=1"" />
    <title>Academic Warning API - Swagger UI</title>
    <link rel=""stylesheet"" href=""https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"" />
    <style>
        body { margin: 0; padding: 0; background: #fafafa; font-family: sans-serif; }
        .topbar { display: none; }
        .swagger-ui .info { margin: 25px 0; }
        .swagger-ui .info .title { font-size: 28px; color: #00236f; }
    </style>
</head>
<body>
    <div id=""swagger-ui""></div>
    <script src=""https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js""></script>
    <script>
        window.onload = function() {
            SwaggerUIBundle({
                url: '/openapi/v1.json',
                dom_id: '#swagger-ui',
                deepLinking: true
            });
        };
    </script>
</body>
</html>", "text/html; charset=utf-8"));

// Endpoint trang chào mừng & điều hướng khi truy cập localhost:5000 trong trình duyệt
app.MapGet("/", () => Results.Content(@"<!DOCTYPE html>
<html lang=""vi"">
<head>
    <meta charset=""UTF-8"">
    <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
    <title>Academic Warning Web API - Server Online</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
        .card { background: #1e293b; padding: 40px; border-radius: 20px; box-shadow: 0 20px 40px rgba(0,0,0,0.4); border: 1px solid #334155; max-width: 620px; width: 100%; text-align: center; }
        .icon { font-size: 3.5rem; margin-bottom: 12px; }
        h1 { color: #38bdf8; font-size: 1.8rem; margin: 0 0 12px; }
        .badge { display: inline-flex; align-items: center; gap: 8px; background: #065f46; color: #34d399; padding: 6px 18px; border-radius: 30px; font-weight: 700; font-size: 0.9rem; margin-bottom: 24px; border: 1px solid #059669; }
        p { color: #94a3b8; line-height: 1.6; font-size: 0.95rem; margin-bottom: 28px; }
        .actions { display: flex; flex-direction: column; gap: 12px; }
        .btn { display: block; padding: 14px 24px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 1rem; transition: transform 0.15s ease, background 0.15s ease; text-align: center; }
        .btn:hover { transform: translateY(-2px); }
        .btn-primary { background: linear-gradient(135deg, #2563eb, #1d4ed8); color: #ffffff; box-shadow: 0 4px 14px rgba(37,99,235,0.4); }
        .btn-swagger { background: #059669; color: #ffffff; }
        .btn-secondary { background: #334155; color: #e2e8f0; border: 1px solid #475569; }
        .endpoints { margin-top: 28px; padding-top: 20px; border-top: 1px solid #334155; text-align: left; font-size: 0.85rem; color: #64748b; }
        .endpoints code { background: #0f172a; padding: 2px 6px; border-radius: 4px; color: #38bdf8; font-family: monospace; }
    </style>
</head>
<body>
    <div class=""card"">
        <div class=""icon"">⚡</div>
        <h1>Hệ Thống Backend Web API Đang Hoạt Động!</h1>
        <div class=""badge"">
            <span style=""display:inline-block; width:8px; height:8px; border-radius:50%; background:#10b981;""></span>
            ASP.NET Core (.NET 10) & SQL Server Online (Cổng 5000)
        </div>
        <p>
            Đây là <strong>Cổng Dịch vụ API Backend</strong> phụ trách xử lý nghiệp vụ và dữ liệu SQL Server. Giao diện người dùng đồ họa chính (UI) đang chạy trên cổng <strong>5173</strong>.
        </p>
        <div class=""actions"">
            <a href=""/swagger"" class=""btn btn-swagger"">📑 Mở Swagger UI Backend (.NET API)</a>
            <a href=""http://localhost:5173"" class=""btn btn-primary"">🌐 Mở Giao Diện Người Dùng (React Frontend - Cổng 5173)</a>
            <a href=""http://127.0.0.1:8000/docs"" target=""_blank"" class=""btn btn-secondary"">🤖 Xem Swagger AI Service (Python FastAPI)</a>
        </div>
        <div class=""endpoints"">
            <strong>Các Endpoint tra cứu trực tiếp:</strong><br/>
            • Danh sách tất cả người dùng (SV, GV, Admin): <code>GET /api/admin/users</code><br/>
            • Danh sách học phần & Giảng viên: <code>GET /api/admin/courses</code><br/>
            • Sinh viên học phần: <code>GET /api/teacher/teacher1/course/IT3011/students</code><br/>
            • Sổ cố vấn học vụ: <code>GET /api/teacher/advising</code>
        </div>
    </div>
</body>
</html>", "text/html; charset=utf-8"));

app.MapGet("/health", () => Results.Ok(new { status = "healthy", service = "AcademicWarningApi", timestamp = DateTime.UtcNow }));

app.Run();
