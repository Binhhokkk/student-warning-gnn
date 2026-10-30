using Microsoft.EntityFrameworkCore;
using AcademicWarningApi.Models;

namespace AcademicWarningApi.Data
{
    public class AcademicDbContext : DbContext
    {
        public AcademicDbContext(DbContextOptions<AcademicDbContext> options) : base(options) { }

        // Nhóm A: Quản lý tài khoản
        public DbSet<User> Users => Set<User>();
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<UserRole> UserRoles => Set<UserRole>();
        public DbSet<Student> Students => Set<Student>();
        public DbSet<Teacher> Teachers => Set<Teacher>();

        // Nhóm B: Quản lý môn học và đăng ký học
        public DbSet<Course> Courses => Set<Course>();
        public DbSet<Class> Classes => Set<Class>();
        public DbSet<CourseOffering> CourseOfferings => Set<CourseOffering>();
        public DbSet<Enrollment> Enrollments => Set<Enrollment>();

        // Nhóm C: Dữ liệu đầu vào mô hình AI
        public DbSet<LearningRecord> LearningRecords => Set<LearningRecord>();

        // Nhóm D: Lưu kết quả dự đoán và cảnh báo
        public DbSet<ModelVersion> ModelVersions => Set<ModelVersion>();
        public DbSet<RiskAssessment> RiskAssessments => Set<RiskAssessment>();
        public DbSet<RiskFactor> RiskFactors => Set<RiskFactor>();

        // Nhóm E: Lộ trình học tập cá nhân hóa
        public DbSet<LearningResource> LearningResources => Set<LearningResource>();
        public DbSet<LearningPlan> LearningPlans => Set<LearningPlan>();
        public DbSet<LearningPlanItem> LearningPlanItems => Set<LearningPlanItem>();
        public DbSet<PlanProgress> PlanProgress => Set<PlanProgress>();

        // Nhóm F: Hỗ trợ và quản trị
        public DbSet<Notification> Notifications => Set<Notification>();
        public DbSet<DataImportLog> DataImportLogs => Set<DataImportLog>();
        public DbSet<SupportRecord> SupportRecords => Set<SupportRecord>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Composite Key cho UserRoles
            modelBuilder.Entity<UserRole>()
                .HasKey(ur => new { ur.UserId, ur.RoleId });

            // Ràng buộc Unique cho Enrollments (1 sinh viên chỉ đăng ký 1 lần trong 1 đợt mở môn)
            modelBuilder.Entity<Enrollment>()
                .HasIndex(e => new { e.StudentId, e.OfferingId })
                .IsUnique();

            // Index tối ưu hóa truy vấn chuỗi thời gian cho LearningRecords
            modelBuilder.Entity<LearningRecord>()
                .HasIndex(lr => new { lr.EnrollmentId, lr.RecordedAt });

            // Quan hệ SupportRecord với cascade delete an toàn
            modelBuilder.Entity<SupportRecord>()
                .HasOne(s => s.Offering)
                .WithMany(o => o.SupportRecords)
                .HasForeignKey(s => s.OfferingId)
                .OnDelete(DeleteBehavior.SetNull);
        }
    }
}
