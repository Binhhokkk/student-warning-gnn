using AcademicWarningApi.Data;
using AcademicWarningApi.Models;
using Microsoft.EntityFrameworkCore;

namespace AcademicWarningApi.Repositories
{
    public interface IAcademicRepository
    {
        Task<User?> GetUserByUsernameAsync(string username);
        Task<Student?> GetStudentByCodeAsync(string studentCode);
        Task<Course?> GetCourseByCodeAsync(string courseCode);
        Task<LearningRecord?> GetLatestLearningRecordAsync(string studentCode, string courseCode);
        Task<List<Enrollment>> GetEnrollmentsByCourseCodeAsync(string courseCode);
    }

    public class AcademicRepository : IAcademicRepository
    {
        private readonly AcademicDbContext _context;

        public AcademicRepository(AcademicDbContext context)
        {
            _context = context;
        }

        public async Task<User?> GetUserByUsernameAsync(string username)
        {
            return await _context.Users
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.Username.ToLower() == username.ToLower());
        }

        public async Task<Student?> GetStudentByCodeAsync(string studentCode)
        {
            return await _context.Students
                .Include(s => s.User)
                .FirstOrDefaultAsync(s => s.StudentCode.ToLower() == studentCode.ToLower());
        }

        public async Task<Course?> GetCourseByCodeAsync(string courseCode)
        {
            return await _context.Courses
                .FirstOrDefaultAsync(c => c.CourseCode.ToLower() == courseCode.ToLower());
        }

        public async Task<LearningRecord?> GetLatestLearningRecordAsync(string studentCode, string courseCode)
        {
            return await (from e in _context.Enrollments
                          join s in _context.Students on e.StudentId equals s.StudentId
                          join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                          join c in _context.Courses on co.CourseId equals c.CourseId
                          join lr in _context.LearningRecords on e.EnrollmentId equals lr.EnrollmentId
                          where s.StudentCode.ToLower() == studentCode.ToLower() &&
                                c.CourseCode.ToLower() == courseCode.ToLower()
                          orderby lr.RecordedAt descending
                          select lr).FirstOrDefaultAsync();
        }

        public async Task<List<Enrollment>> GetEnrollmentsByCourseCodeAsync(string courseCode)
        {
            return await (from e in _context.Enrollments
                          join co in _context.CourseOfferings on e.OfferingId equals co.OfferingId
                          join c in _context.Courses on co.CourseId equals c.CourseId
                          where c.CourseCode.ToLower() == courseCode.ToLower()
                          select e)
                          .Include(e => e.Student)
                              .ThenInclude(s => s!.User)
                          .ToListAsync();
        }
    }
}
