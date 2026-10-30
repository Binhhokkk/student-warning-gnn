using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AcademicWarningApi.Models
{
    // =========================================================================
    // NHÓM A — QUẢN LÝ TÀI KHOẢN (ACCOUNT MANAGEMENT)
    // =========================================================================

    [Table("Users")]
    public class User
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int UserId { get; set; }

        [Required]
        [MaxLength(50)]
        public string Username { get; set; } = string.Empty;

        [Required]
        [MaxLength(255)]
        public string PasswordHash { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string FullName { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? Email { get; set; }

        public bool IsActive { get; set; } = true;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation
        public virtual ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
        public virtual Student? Student { get; set; }
        public virtual Teacher? Teacher { get; set; }
        public virtual ICollection<Notification> Notifications { get; set; } = new List<Notification>();
    }

    [Table("Roles")]
    public class Role
    {
        [Key]
        public int RoleId { get; set; }

        [Required]
        [MaxLength(30)]
        public string RoleName { get; set; } = string.Empty;

        // Navigation
        public virtual ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
    }

    [Table("UserRoles")]
    public class UserRole
    {
        public int UserId { get; set; }
        public int RoleId { get; set; }

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        [ForeignKey("RoleId")]
        public virtual Role? Role { get; set; }
    }

    [Table("Students")]
    public class Student
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int StudentId { get; set; }

        public int UserId { get; set; }

        [Required]
        [MaxLength(20)]
        public string StudentCode { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string Major { get; set; } = string.Empty;

        public int Cohort { get; set; } = 2026;

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        public virtual ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
        public virtual ICollection<SupportRecord> SupportRecords { get; set; } = new List<SupportRecord>();
    }

    [Table("Teachers")]
    public class Teacher
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int TeacherId { get; set; }

        public int UserId { get; set; }

        [Required]
        [MaxLength(20)]
        public string TeacherCode { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string Department { get; set; } = string.Empty;

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        public virtual ICollection<CourseOffering> CourseOfferings { get; set; } = new List<CourseOffering>();
        public virtual ICollection<SupportRecord> SupportRecords { get; set; } = new List<SupportRecord>();
    }

    // =========================================================================
    // NHÓM B — QUẢN LÝ MÔN HỌC VÀ ĐĂNG KÝ HỌC (COURSES & ENROLLMENTS)
    // =========================================================================

    [Table("Courses")]
    public class Course
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int CourseId { get; set; }

        [Required]
        [MaxLength(20)]
        public string CourseCode { get; set; } = string.Empty;

        [Required]
        [MaxLength(150)]
        public string CourseName { get; set; } = string.Empty;

        public int Credits { get; set; } = 3;

        public string? Description { get; set; }

        public virtual ICollection<CourseOffering> CourseOfferings { get; set; } = new List<CourseOffering>();
        public virtual ICollection<LearningResource> LearningResources { get; set; } = new List<LearningResource>();
    }

    [Table("Classes")]
    public class Class
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int ClassId { get; set; }

        [Required]
        [MaxLength(30)]
        public string ClassCode { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string ClassName { get; set; } = string.Empty;

        public int Cohort { get; set; } = 2026;

        public virtual ICollection<CourseOffering> CourseOfferings { get; set; } = new List<CourseOffering>();
    }

    [Table("CourseOfferings")]
    public class CourseOffering
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int OfferingId { get; set; }

        public int CourseId { get; set; }
        public int ClassId { get; set; }
        public int TeacherId { get; set; }

        [Required]
        [MaxLength(20)]
        public string Semester { get; set; } = string.Empty;

        [Required]
        [MaxLength(9)]
        public string AcademicYear { get; set; } = string.Empty;

        [ForeignKey("CourseId")]
        public virtual Course? Course { get; set; }

        [ForeignKey("ClassId")]
        public virtual Class? Class { get; set; }

        [ForeignKey("TeacherId")]
        public virtual Teacher? Teacher { get; set; }

        public virtual ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
        public virtual ICollection<SupportRecord> SupportRecords { get; set; } = new List<SupportRecord>();
    }

    [Table("Enrollments")]
    public class Enrollment
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int EnrollmentId { get; set; }

        public int StudentId { get; set; }
        public int OfferingId { get; set; }

        [Column(TypeName = "date")]
        public DateTime EnrollmentDate { get; set; } = DateTime.UtcNow.Date;

        [Column(TypeName = "decimal(5,2)")]
        public decimal? FinalScore { get; set; }

        [MaxLength(20)]
        public string? Result { get; set; } // 'Pass', 'Fail', 'InProgress'

        [ForeignKey("StudentId")]
        public virtual Student? Student { get; set; }

        [ForeignKey("OfferingId")]
        public virtual CourseOffering? Offering { get; set; }

        public virtual ICollection<LearningRecord> LearningRecords { get; set; } = new List<LearningRecord>();
        public virtual ICollection<RiskAssessment> RiskAssessments { get; set; } = new List<RiskAssessment>();
        public virtual ICollection<LearningPlan> LearningPlans { get; set; } = new List<LearningPlan>();
    }

    // =========================================================================
    // NHÓM C — DỮ LIỆU ĐẦU VÀO MÔ HÌNH AI (LEARNING RECORDS / LMS FEATURES)
    // =========================================================================

    [Table("LearningRecords")]
    public class LearningRecord
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long RecordId { get; set; }

        public int EnrollmentId { get; set; }

        public DateTime RecordedAt { get; set; } = DateTime.UtcNow;

        public double AttendanceRate { get; set; } = 100.0;
        public int AbsenceCount { get; set; } = 0;
        public int LateCount { get; set; } = 0;
        public double ClassActivity { get; set; } = 0.0;
        public double QuizAvg { get; set; } = 0.0;
        public double AssignmentCompletion { get; set; } = 100.0;
        public double LateSubmissionRate { get; set; } = 0.0;
        public int MissingAssignment { get; set; } = 0;
        public int LMSLoginCount { get; set; } = 0;
        public int LMSActiveDays { get; set; } = 0;
        public int InactiveDays { get; set; } = 0;
        public int ResourceViewCount { get; set; } = 0;
        public double VideoWatchTime { get; set; } = 0.0;
        public double PracticeScore { get; set; } = 0.0;
        public double? MidtermScore { get; set; }
        public double? CurrentScore { get; set; }
        public double? ProgrammingScore { get; set; }
        public double LearningProgress { get; set; } = 0.0;
        public double? ScoreTrend { get; set; }
        public double? ActivityTrend { get; set; }

        [ForeignKey("EnrollmentId")]
        public virtual Enrollment? Enrollment { get; set; }

        public virtual ICollection<RiskAssessment> RiskAssessments { get; set; } = new List<RiskAssessment>();
    }

    // =========================================================================
    // NHÓM D — LƯU KẾT QUẢ DỰ ĐOÁN VÀ CẢNH BÁO (MLOPS & RISK ASSESSMENTS)
    // =========================================================================

    [Table("ModelVersions")]
    public class ModelVersion
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int ModelVersionId { get; set; }

        [Required]
        [MaxLength(100)]
        public string ModelName { get; set; } = string.Empty;

        [Required]
        [MaxLength(30)]
        public string Version { get; set; } = string.Empty;

        [Required]
        [MaxLength(255)]
        public string ModelPath { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public bool IsActive { get; set; } = true;

        public virtual ICollection<RiskAssessment> RiskAssessments { get; set; } = new List<RiskAssessment>();
    }

    [Table("RiskAssessments")]
    public class RiskAssessment
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long AssessmentId { get; set; }

        public int EnrollmentId { get; set; }
        public long RecordId { get; set; }
        public int ModelVersionId { get; set; }

        public double RiskProbability { get; set; }

        [Required]
        [MaxLength(20)]
        public string RiskLevel { get; set; } = "Low"; // 'Low', 'Medium', 'High'

        public DateTime AssessedAt { get; set; } = DateTime.UtcNow;

        [MaxLength(20)]
        public string? PredictionLabel { get; set; }

        [ForeignKey("EnrollmentId")]
        public virtual Enrollment? Enrollment { get; set; }

        [ForeignKey("RecordId")]
        public virtual LearningRecord? Record { get; set; }

        [ForeignKey("ModelVersionId")]
        public virtual ModelVersion? ModelVersion { get; set; }

        public virtual ICollection<RiskFactor> RiskFactors { get; set; } = new List<RiskFactor>();
        public virtual ICollection<LearningPlan> LearningPlans { get; set; } = new List<LearningPlan>();
    }

    [Table("RiskFactors")]
    public class RiskFactor
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long RiskFactorId { get; set; }

        public long AssessmentId { get; set; }

        [Required]
        [MaxLength(100)]
        public string FeatureName { get; set; } = string.Empty;

        public double? FeatureValue { get; set; }

        [Required]
        [MaxLength(500)]
        public string Explanation { get; set; } = string.Empty;

        public double? ContributionScore { get; set; }

        [ForeignKey("AssessmentId")]
        public virtual RiskAssessment? Assessment { get; set; }
    }

    // =========================================================================
    // NHÓM E — LỘ TRÌNH HỌC TẬP CÁ NHÂN HÓA (LEARNING PATHWAY)
    // =========================================================================

    [Table("LearningResources")]
    public class LearningResource
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int ResourceId { get; set; }

        public int CourseId { get; set; }

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        [MaxLength(30)]
        public string ResourceType { get; set; } = "Video"; // 'Video', 'Reading', 'Quiz', 'Lab', 'Exercise'

        [Required]
        [MaxLength(500)]
        public string ResourceUrl { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string Topic { get; set; } = string.Empty;

        public int Difficulty { get; set; } = 1; // 1: Cơ bản, 2: Trung bình, 3: Nâng cao

        [ForeignKey("CourseId")]
        public virtual Course? Course { get; set; }

        public virtual ICollection<LearningPlanItem> PlanItems { get; set; } = new List<LearningPlanItem>();
    }

    [Table("LearningPlans")]
    public class LearningPlan
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long PlanId { get; set; }

        public int EnrollmentId { get; set; }
        public long AssessmentId { get; set; }

        [Required]
        [MaxLength(200)]
        public string PlanName { get; set; } = string.Empty;

        [Column(TypeName = "date")]
        public DateTime StartDate { get; set; } = DateTime.UtcNow.Date;

        [Column(TypeName = "date")]
        public DateTime EndDate { get; set; }

        [Required]
        [MaxLength(20)]
        public string Status { get; set; } = "Active"; // 'Active', 'Completed', 'Cancelled'

        [ForeignKey("EnrollmentId")]
        public virtual Enrollment? Enrollment { get; set; }

        [ForeignKey("AssessmentId")]
        public virtual RiskAssessment? Assessment { get; set; }

        public virtual ICollection<LearningPlanItem> Items { get; set; } = new List<LearningPlanItem>();
    }

    [Table("LearningPlanItems")]
    public class LearningPlanItem
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long PlanItemId { get; set; }

        public long PlanId { get; set; }
        public int? ResourceId { get; set; }

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        [MaxLength(500)]
        public string Description { get; set; } = string.Empty;

        [Column(TypeName = "date")]
        public DateTime DueDate { get; set; }

        public int Priority { get; set; } = 1; // 1: Thường, 2: Quan trọng, 3: Khẩn cấp

        [Required]
        [MaxLength(20)]
        public string Status { get; set; } = "Pending"; // 'Pending', 'InProgress', 'Completed'

        [ForeignKey("PlanId")]
        public virtual LearningPlan? Plan { get; set; }

        [ForeignKey("ResourceId")]
        public virtual LearningResource? Resource { get; set; }

        public virtual ICollection<PlanProgress> ProgressLogs { get; set; } = new List<PlanProgress>();
    }

    [Table("PlanProgress")]
    public class PlanProgress
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long ProgressId { get; set; }

        public long PlanItemId { get; set; }

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        [Required]
        [MaxLength(20)]
        public string Status { get; set; } = "Completed";

        [MaxLength(500)]
        public string? Note { get; set; }

        [ForeignKey("PlanItemId")]
        public virtual LearningPlanItem? PlanItem { get; set; }
    }

    // =========================================================================
    // NHÓM F — HỖ TRỢ VÀ QUẢN TRỊ (NOTIFICATIONS, IMPORT LOGS, SUPPORT RECORDS)
    // =========================================================================

    [Table("Notifications")]
    public class Notification
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long NotificationId { get; set; }

        public int UserId { get; set; }

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        [MaxLength(1000)]
        public string Message { get; set; } = string.Empty;

        [Required]
        [MaxLength(30)]
        public string Type { get; set; } = "Warning"; // 'Warning', 'TaskReminder', 'System'

        public bool IsRead { get; set; } = false;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }

    [Table("DataImportLogs")]
    public class DataImportLog
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int ImportId { get; set; }

        [Required]
        [MaxLength(255)]
        public string FileName { get; set; } = string.Empty;

        public int UploadedBy { get; set; }

        public int TotalRows { get; set; }
        public int ValidRows { get; set; }
        public int ErrorRows { get; set; }

        [Required]
        [MaxLength(30)]
        public string Status { get; set; } = "Success"; // 'Success', 'Failed', 'Partial'

        public string? ErrorMessage { get; set; }

        public DateTime ImportedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey("UploadedBy")]
        public virtual User? Uploader { get; set; }
    }

    [Table("SupportRecords")]
    public class SupportRecord
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long SupportId { get; set; }

        public int StudentId { get; set; }
        public int TeacherId { get; set; }
        public int? OfferingId { get; set; }

        public DateTime SupportDate { get; set; } = DateTime.UtcNow;

        [Required]
        [MaxLength(50)]
        public string ContactType { get; set; } = "Gặp trực tiếp";

        [Required]
        [MaxLength(1000)]
        public string Content { get; set; } = string.Empty;

        [MaxLength(1000)]
        public string? ActionPlan { get; set; }

        [Required]
        [MaxLength(50)]
        public string Status { get; set; } = "Đang theo dõi";

        [ForeignKey("StudentId")]
        public virtual Student? Student { get; set; }

        [ForeignKey("TeacherId")]
        public virtual Teacher? Teacher { get; set; }

        [ForeignKey("OfferingId")]
        public virtual CourseOffering? Offering { get; set; }
    }
}
