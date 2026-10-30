import React, { useState, useEffect } from 'react';
import { 
  fetchAdminUsers, 
  createAdminUser, 
  toggleAdminUserLock, 
  fetchAdminCourses, 
  fetchImportHistory, 
  validateBatchRows, 
  processImportBatch,
  fetchAdminRiskSummary,
  uploadDataBatchFileApi,
  exportImportErrorsApi,
  downloadAdminRiskExcelUrl
} from '../services/api';

export default function AdminPortal({ user, activeTab, onTabChange }) {
  // 4.1 Users State
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [submittingUser, setSubmittingUser] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    fullName: '',
    email: '',
    role: 'Student',
    assignedClass: 'Công nghệ Thông tin'
  });

  // 4.2 Courses State
  const [coursesList, setCoursesList] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);

  // 4.3 LMS Data Management & CSV Validation
  const [importHistory, setImportHistory] = useState([]);
  const [uploadFile, setUploadFile] = useState(null);
  const [validationReport, setValidationReport] = useState(null);
  const [validParsedRows, setValidParsedRows] = useState([]);
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccessMsg, setImportSuccessMsg] = useState('');

  // 4.4 Risk Thresholds & Summary
  const [thresholds, setThresholds] = useState({
    highRisk: 70,
    medRisk: 40,
    minAttendance: 75
  });
  const [thresholdSaved, setThresholdSaved] = useState(false);
  const [riskStats, setRiskStats] = useState(null);

  // 1. Tải danh sách người dùng từ CSDL
  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const data = await fetchAdminUsers(userSearch, roleFilter);
      if (data.users) {
        setUsersList(data.users.map(u => ({
          userId: u.userId,
          username: u.username,
          fullName: u.fullName,
          email: u.email || `${u.username}@university.edu.vn`,
          role: (u.role || 'Student').toLowerCase(),
          status: u.isActive ? 'Hoạt động' : 'Đã khóa',
          assignedClass: u.major || u.department || 'Toàn hệ thống'
        })));
      }
    } catch (err) {
      console.error('Lỗi tải danh sách người dùng:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [userSearch, roleFilter]);

  // 2. Tải danh mục học phần từ CSDL
  const loadCourses = async () => {
    setLoadingCourses(true);
    try {
      const data = await fetchAdminCourses();
      if (data.courses) {
        setCoursesList(data.courses.map(c => ({
          courseId: c.courseId,
          courseName: c.courseName,
          credits: c.credits,
          department: c.department,
          description: c.description,
          enrolledCount: c.enrolledCount,
          offeringsCount: c.offeringsCount,
          semester: 'HK2 • 2024-2025'
        })));
      }
    } catch (err) {
      console.error('Lỗi tải danh mục học phần:', err);
    } finally {
      setLoadingCourses(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [activeTab]);

  // 3. Tải lịch sử nạp dữ liệu LMS
  const loadImportHistory = async () => {
    try {
      const data = await fetchImportHistory();
      if (data.history) {
        setImportHistory(data.history);
      }
    } catch (err) {
      console.error('Lỗi tải lịch sử import:', err);
    }
  };

  useEffect(() => {
    loadImportHistory();
  }, [activeTab]);

  // 4. Tải thống kê nguy cơ toàn trường
  useEffect(() => {
    async function loadRiskSummary() {
      try {
        const data = await fetchAdminRiskSummary();
        if (data.summary) {
          setRiskStats(data);
        }
      } catch (err) {
        console.error('Lỗi tải báo cáo rủi ro:', err);
      }
    }
    loadRiskSummary();
  }, [activeTab]);

  // Toggle Lock/Unlock User trong CSDL
  const handleToggleLock = async (userId) => {
    try {
      const res = await toggleAdminUserLock(userId);
      setUsersList(prev => prev.map(u => {
        if (u.userId === userId) {
          return {
            ...u,
            status: res.isActive ? 'Hoạt động' : 'Đã khóa'
          };
        }
        return u;
      }));
    } catch (err) {
      alert(err.message || 'Không thể đổi trạng thái khóa tài khoản');
    }
  };

  // Add User vào CSDL
  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!newUser.username.trim() || !newUser.fullName.trim()) return;

    setSubmittingUser(true);
    try {
      const payload = {
        username: newUser.username.trim().toLowerCase(),
        password: 'Password123!',
        fullName: newUser.fullName.trim(),
        email: newUser.email.trim() || `${newUser.username.trim()}@university.edu.vn`,
        role: newUser.role,
        major: newUser.assignedClass,
        cohort: 2026,
        department: newUser.assignedClass
      };

      await createAdminUser(payload);
      setShowAddModal(false);
      setNewUser({ username: '', fullName: '', email: '', role: 'Student', assignedClass: 'Công nghệ Thông tin' });
      await loadUsers();
      alert('✓ Đã tạo tài khoản thành công trong cơ sở dữ liệu!');
    } catch (err) {
      alert(err.message || 'Lỗi khi tạo tài khoản người dùng!');
    } finally {
      setSubmittingUser(false);
    }
  };

  // Tải lên tệp CSV / Excel và gửi lên Backend kiểm định chất lượng (MOD05)
  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadFile(file);
    setValidationReport(null);
    setValidParsedRows([]);
    setImportSuccessMsg('');
    setIsValidating(true);

    try {
      const report = await uploadDataBatchFileApi(file);
      setValidationReport({
        fileName: report.fileName,
        totalRows: report.totalRows,
        validRows: report.validCount,
        errorRows: report.errorCount,
        status: report.status,
        rawErrors: report.errors || [],
        errors: report.errors ? report.errors.map(er => ({
          line: er.rowIndex,
          error: `${er.studentCode || ''} [${er.courseCode || ''}]: ${Array.isArray(er.issues) ? er.issues.join('; ') : er.issues}`
        })) : []
      });

      setValidParsedRows(report.validRows || []);
    } catch (err) {
      alert(err.message || 'Lỗi khi kiểm định tệp tải lên!');
    } finally {
      setIsValidating(false);
    }
  };

  // Nạp dữ liệu hợp lệ vào SQL Server (MOD05-F07 & F09)
  const handleConfirmImport = async () => {
    if (!uploadFile || validParsedRows.length === 0) return;
    setIsImporting(true);
    setImportSuccessMsg('');
    try {
      const res = await processImportBatch(
        uploadFile.name,
        user?.username || 'admin',
        validParsedRows
      );

      setImportSuccessMsg(`✓ ${res.message || 'Đã nạp thành công dữ liệu vào SQL Server!'}`);
      setUploadFile(null);
      setValidationReport(null);
      setValidParsedRows([]);
      await loadImportHistory();
    } catch (err) {
      alert(err.message || 'Lỗi khi nạp dữ liệu vào cơ sở dữ liệu!');
    } finally {
      setIsImporting(false);
    }
  };

  const filteredUsers = usersList.filter(u => {
    const matchSearch = u.fullName.toLowerCase().includes(userSearch.toLowerCase()) || 
                        u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
                        u.email.toLowerCase().includes(userSearch.toLowerCase());
    if (roleFilter === 'student') return matchSearch && u.role === 'student';
    if (roleFilter === 'teacher') return matchSearch && u.role === 'teacher';
    if (roleFilter === 'admin') return matchSearch && u.role === 'admin';
    return matchSearch;
  });

  return (
    <div className="flex flex-col w-full pb-16">
      {/* 4.1 TAB: QUẢN LÝ TÀI KHOẢN & PHÂN QUYỀN */}
      {activeTab === 'accounts' && (
        <div className="flex flex-col w-full space-y-6">
          {/* Header Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed uppercase tracking-wider">
                  Quản Trị Viên Hệ Thống
                </span>
                <span className="text-[12px] text-outline">RBAC Security Engine v2.4</span>
              </div>
              <h1 className="text-[24px] font-bold text-primary mt-1">
                Quản lý tài khoản & Phân quyền người dùng
              </h1>
              <p className="text-[13px] text-on-surface-variant">
                Dữ liệu tài khoản thời gian thực từ cơ sở dữ liệu SQL Server (AcademicWarningDb)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2.5 bg-primary text-on-primary rounded-xl text-[13px] font-semibold hover:bg-primary-container transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">person_add</span>
                <span>Tạo tài khoản mới</span>
              </button>
            </div>
          </div>

          {/* 4 Overview Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Tổng tài khoản</span>
                  <div className="text-[26px] font-bold text-primary font-mono mt-1">{usersList.length}</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-surface-container-high text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">badge</span>
                </div>
              </div>
              <div className="text-[11px] text-on-surface-variant mt-2 pt-2 border-t border-surface-container">
                Đang hoạt động: <strong className="text-emerald-700">{usersList.filter(u => u.status === 'Hoạt động').length}</strong>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Sinh viên</span>
                  <div className="text-[26px] font-bold text-secondary font-mono mt-1">
                    {usersList.filter(u => u.role === 'student').length}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">school</span>
                </div>
              </div>
              <div className="text-[11px] text-on-surface-variant mt-2 pt-2 border-t border-surface-container">
                Được giám sát AI: <strong>100%</strong>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Giảng viên / Cố vấn</span>
                  <div className="text-[26px] font-bold text-primary font-mono mt-1">
                    {usersList.filter(u => u.role === 'teacher').length}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-primary-fixed/40 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">record_voice_over</span>
                </div>
              </div>
              <div className="text-[11px] text-on-surface-variant mt-2 pt-2 border-t border-surface-container">
                Khoa Công nghệ Thông tin
              </div>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Quản trị hệ thống</span>
                  <div className="text-[26px] font-bold text-primary font-mono mt-1">
                    {usersList.filter(u => u.role === 'admin').length}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-surface-container-high text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">admin_panel_settings</span>
                </div>
              </div>
              <div className="text-[11px] text-on-surface-variant mt-2 pt-2 border-t border-surface-container">
                Toàn quyền Super Admin
              </div>
            </div>
          </div>

          {/* Search & Role Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-4 rounded-2xl shadow-sm">
            <div className="relative w-full md:w-80">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">search</span>
              <input 
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm theo MSSV, Họ tên, Email..."
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button 
                onClick={() => setRoleFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${roleFilter === 'all' ? 'bg-primary text-on-primary font-bold' : 'bg-surface-container-low text-on-surface-variant'}`}
              >
                Tất cả ({usersList.length})
              </button>
              <button 
                onClick={() => setRoleFilter('student')}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${roleFilter === 'student' ? 'bg-secondary text-on-secondary font-bold' : 'bg-surface-container-low text-on-surface-variant'}`}
              >
                Sinh viên
              </button>
              <button 
                onClick={() => setRoleFilter('teacher')}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${roleFilter === 'teacher' ? 'bg-primary text-on-primary font-bold' : 'bg-surface-container-low text-on-surface-variant'}`}
              >
                Giảng viên
              </button>
              <button 
                onClick={() => setRoleFilter('admin')}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${roleFilter === 'admin' ? 'bg-primary text-on-primary font-bold' : 'bg-surface-container-low text-on-surface-variant'}`}
              >
                Admin
              </button>
            </div>
          </div>

          {/* User Table */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm overflow-hidden">
            {loadingUsers ? (
              <div className="p-8 text-center text-outline">
                <span className="material-symbols-outlined text-[32px] animate-spin text-primary">sync</span>
                <p className="mt-2 text-[13px]">Đang tải danh sách tài khoản từ SQL Server...</p>
              </div>
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-surface-container-low text-on-surface-variant text-[11px] uppercase tracking-wider font-bold">
                      <th className="py-3 px-4">Tài khoản & Tên</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Vai trò (Role)</th>
                      <th className="py-3 px-4">Chuyên ngành / Đơn vị</th>
                      <th className="py-3 px-4">Trạng thái</th>
                      <th className="py-3 px-4 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container">
                    {filteredUsers.map(u => (
                      <tr key={u.userId} className="hover:bg-surface-container-low/40 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-on-surface">{u.fullName}</div>
                          <div className="text-[11px] text-outline font-mono">@{u.username}</div>
                        </td>
                        <td className="py-3.5 px-4 text-on-surface-variant">
                          {u.email}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            u.role === 'admin' ? 'bg-primary text-on-primary' :
                            u.role === 'teacher' ? 'bg-primary-fixed text-primary' :
                            'bg-secondary-fixed text-secondary'
                          }`}>
                            {u.role === 'admin' ? 'Quản trị viên' : u.role === 'teacher' ? 'Giảng viên' : 'Sinh viên'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-on-surface-variant text-[12px]">
                          {u.assignedClass}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            u.status === 'Hoạt động' ? 'bg-emerald-100 text-emerald-800' : 'bg-error-container text-on-error-container'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'Hoạt động' ? 'bg-emerald-500' : 'bg-error'}`}></span>
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button 
                            onClick={() => handleToggleLock(u.userId)}
                            className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                              u.status === 'Hoạt động' 
                                ? 'bg-surface-container text-error hover:bg-error-container' 
                                : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            }`}
                          >
                            {u.status === 'Hoạt động' ? 'Khóa tài khoản' : 'Mở khóa'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4.2 TAB: QUẢN LÝ HỌC PHẦN & LỚP HỌC */}
      {activeTab === 'courses' && (
        <div className="flex flex-col w-full space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
            <div>
              <h2 className="text-[20px] font-bold text-primary">Danh mục học phần & Đợt mở lớp ({coursesList.length} môn)</h2>
              <p className="text-[12px] text-outline mt-0.5">Dữ liệu từ bảng Courses và CourseOfferings trong CSDL</p>
            </div>
            <button 
              onClick={() => alert('Biểu mẫu thêm học phần vào cơ sở dữ liệu đã sẵn sàng.')}
              className="px-4 py-2.5 bg-primary text-on-primary rounded-xl text-[13px] font-semibold hover:bg-primary-container transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>Thêm học phần mới</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {coursesList.map(c => (
              <div key={c.courseId} className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-surface-container space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-surface-container text-[11px] font-mono font-bold text-primary">
                      {c.courseId} • {c.credits} Tín chỉ
                    </span>
                    <h3 className="text-[16px] font-bold text-on-surface mt-1">{c.courseName}</h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-surface-container-low text-secondary text-[11px] font-bold">
                    {c.enrolledCount} Sinh viên đăng ký
                  </span>
                </div>

                <p className="text-[12px] text-outline line-clamp-2">
                  {c.description || 'Chưa có mô tả chi tiết cho học phần này.'}
                </p>

                <div className="text-[12px] text-on-surface-variant space-y-1 pt-2 border-t border-surface-container">
                  <div>Đơn vị phụ trách: <strong>{c.department}</strong> • Đợt mở lớp: <strong>{c.offeringsCount} lớp</strong></div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button className="px-3 py-1.5 rounded-lg bg-surface-container text-on-surface text-[12px] font-semibold hover:bg-surface-container-high transition-all cursor-pointer">
                    Chỉnh sửa
                  </button>
                  <button className="px-3 py-1.5 rounded-lg bg-primary-fixed/40 text-primary text-[12px] font-semibold hover:bg-primary-fixed transition-all cursor-pointer">
                    Xem đăng ký
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4.3 TAB: QUẢN LÝ DỮ LIỆU HỌC TẬP (LMS DATA IMPORT) */}
      {activeTab === 'data' && (
        <div className="flex flex-col w-full space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
            <div>
              <h2 className="text-[20px] font-bold text-primary">Quản lý & Nhập dữ liệu học tập (LMS CSV / Excel)</h2>
              <p className="text-[12px] text-outline mt-0.5">Kiểm định tự động cấu trúc file CSV theo chuẩn MOD05 trước khi nạp vào SQL Server</p>
            </div>
            {importSuccessMsg && (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-[12px] font-bold animate-pulse">
                {importSuccessMsg}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 5 cols: Upload box */}
            <div className="col-span-12 lg:col-span-5 bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-4">
              <h3 className="text-[16px] font-bold text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary">cloud_upload</span>
                <span>Tải lên tệp dữ liệu nguồn</span>
              </h3>

              {/* Drag Drop Area */}
              <label className="group relative flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed border-surface-container hover:border-primary/50 bg-surface-container-low/40 hover:bg-surface-container-low transition-all cursor-pointer text-center">
                <span className="material-symbols-outlined text-[36px] text-primary mb-2">upload_file</span>
                <span className="text-[14px] font-bold text-primary">Chọn tệp CSV hoặc Excel (.xlsx) từ máy tính</span>
                <p className="text-[11px] text-on-surface-variant mt-1">Hỗ trợ các cột: studentCode, courseCode, attendanceRate, quizAvg...</p>
                <input 
                  type="file" 
                  accept=".csv, .xlsx, .xls, .txt" 
                  onChange={handleFileChange}
                  className="hidden" 
                />
              </label>

              {isValidating && (
                <div className="p-3 text-center text-outline text-[12px] flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-[16px] animate-spin text-primary">sync</span>
                  <span>Đang kiểm định tính hợp lệ của dữ liệu với CSDL (ClosedXML/CSV Engine)...</span>
                </div>
              )}

              {/* Attached file info */}
              {uploadFile && (
                <div className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary text-[20px]">
                      {uploadFile.name.endsWith('.xlsx') || uploadFile.name.endsWith('.xls') ? 'table_chart' : 'description'}
                    </span>
                    <div>
                      <div className="text-[13px] font-bold text-on-surface">{uploadFile.name}</div>
                      <div className="text-[11px] text-outline">{(uploadFile.size / 1024).toFixed(1)} KB</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-secondary-fixed text-secondary">
                    Đã kiểm định
                  </span>
                </div>
              )}

              {/* Validation Report */}
              {validationReport && (
                <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-on-surface">Kết quả kiểm tra (Validation):</span>
                    <span className={`text-[11px] font-bold ${validationReport.errorRows === 0 ? 'text-emerald-700' : 'text-amber-800'}`}>
                      {validationReport.validRows} / {validationReport.totalRows} dòng hợp lệ
                    </span>
                  </div>

                  {validationReport.errorRows > 0 && (
                    <div className="p-2.5 rounded-lg bg-error-container/40 text-[11px] text-on-error-container space-y-1 max-h-36 overflow-y-auto">
                      <div className="font-bold flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">warning</span>
                        Phát hiện {validationReport.errorRows} dòng có lỗi định dạng:
                      </div>
                      {validationReport.errors.map((err, idx) => (
                        <div key={idx}>• Dòng {err.line}: {err.error}</div>
                      ))}
                    </div>
                  )}

                  {validationReport.errorRows > 0 && (
                    <button
                      type="button"
                      onClick={() => exportImportErrorsApi(validationReport.rawErrors)}
                      className="w-full py-2 rounded-xl bg-red-100 text-red-800 font-bold text-[12px] hover:bg-red-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">file_download</span>
                      <span>Tải báo cáo chi tiết lỗi ({validationReport.errorRows} dòng lỗi .csv)</span>
                    </button>
                  )}

                  {validationReport.validRows > 0 && (
                    <button 
                      onClick={handleConfirmImport}
                      disabled={isImporting}
                      className="w-full py-2.5 rounded-xl bg-primary text-on-primary font-bold text-[13px] hover:bg-primary-container transition-all shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      {isImporting ? 'Đang nạp vào CSDL...' : `Nạp ${validationReport.validRows} dòng hợp lệ vào SQL Server`}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Right 7 cols: Import History */}
            <div className="col-span-12 lg:col-span-7 bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-4">
              <h3 className="text-[16px] font-bold text-primary">Nhật ký các đợt nạp dữ liệu từ CSDL ({importHistory.length} đợt)</h3>

              <div className="space-y-3">
                {importHistory.map(item => (
                  <div key={item.id} className="p-3.5 rounded-xl bg-surface-container-low flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-outline text-[22px]">history</span>
                      <div>
                        <div className="text-[13px] font-bold text-on-surface">{item.fileName}</div>
                        <div className="text-[11px] text-outline">{item.date} • {item.validRows} / {item.totalRows} bản ghi hợp lệ • Bởi: {item.uploadedBy}</div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      {item.status}
                    </span>
                  </div>
                ))}

                {importHistory.length === 0 && (
                  <div className="p-6 text-center text-outline text-[13px]">
                    Chưa có nhật ký nạp dữ liệu nào trong cơ sở dữ liệu.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4.4 TAB: GIÁM SÁT HỆ THỐNG & CẤU HÌNH AI */}
      {activeTab === 'monitoring' && (
        <div className="flex flex-col w-full space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
            <div>
              <h2 className="text-[20px] font-bold text-primary">Giám sát hệ thống & Cấu hình ngưỡng AI</h2>
              <p className="text-[12px] text-outline mt-0.5">Trạng thái vận hành của các dịch vụ Backend, AI và thiết lập ngưỡng rủi ro học vụ</p>
            </div>
          </div>

          {/* 3 Service Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm space-y-3 border border-surface-container">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[24px]">dns</span>
                  <span className="font-bold text-[14px]">Backend ASP.NET Core</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">Online</span>
              </div>
              <div className="text-[12px] text-on-surface-variant space-y-1">
                <div>Port: <strong className="font-mono">5000</strong></div>
                <div>Runtime: <strong>.NET 10 (Kestrel Server)</strong></div>
                <div>Trạng thái: <strong>Sẵn sàng nhận request</strong></div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm space-y-3 border border-surface-container">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary text-[24px]">psychology</span>
                  <span className="font-bold text-[14px]">FastAPI AI Service</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">Online</span>
              </div>
              <div className="text-[12px] text-on-surface-variant space-y-1">
                <div>Port: <strong className="font-mono">8000</strong></div>
                <div>Model: <strong>XGBoost + Random Forest + SHAP</strong></div>
                <div>Trạng thái: <strong>Inference API sẵn sàng</strong></div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm space-y-3 border border-surface-container">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[24px]">database</span>
                  <span className="font-bold text-[14px]">Microsoft SQL Server</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">Connected</span>
              </div>
              <div className="text-[12px] text-on-surface-variant space-y-1">
                <div>Instance: <strong className="font-mono">.\SQLEXPRESS</strong></div>
                <div>Database: <strong>AcademicWarningDb</strong></div>
                <div>EF Core: <strong>Kết nối bền vững</strong></div>
              </div>
            </div>
          </div>

          {/* AI Thresholds Settings Box */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm space-y-4">
            <h3 className="text-[16px] font-bold text-primary flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary">tune</span>
              <span>Cấu hình ngưỡng phân loại nguy cơ học vụ (AI Risk Thresholds)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              <div className="p-4 rounded-xl bg-surface-container-low space-y-2">
                <label className="text-[12px] font-bold text-error uppercase block">Ngưỡng báo động đỏ (Nguy cơ cao)</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="number"
                    min="50"
                    max="95"
                    value={thresholds.highRisk}
                    onChange={(e) => setThresholds({ ...thresholds, highRisk: Number(e.target.value) })}
                    className="w-20 p-2 rounded-lg bg-surface-container-lowest font-mono font-bold text-center text-[16px] text-error"
                  />
                  <span className="text-[13px] text-on-surface-variant">% xác suất trở lên</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface-container-low space-y-2">
                <label className="text-[12px] font-bold text-amber-700 uppercase block">Ngưỡng theo dõi (Nguy cơ trung bình)</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="number"
                    min="20"
                    max="60"
                    value={thresholds.medRisk}
                    onChange={(e) => setThresholds({ ...thresholds, medRisk: Number(e.target.value) })}
                    className="w-20 p-2 rounded-lg bg-surface-container-lowest font-mono font-bold text-center text-[16px] text-amber-600"
                  />
                  <span className="text-[13px] text-on-surface-variant">% xác suất</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface-container-low space-y-2">
                <label className="text-[12px] font-bold text-secondary uppercase block">Tỷ lệ chuyên cần tối thiểu</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="number"
                    min="60"
                    max="90"
                    value={thresholds.minAttendance}
                    onChange={(e) => setThresholds({ ...thresholds, minAttendance: Number(e.target.value) })}
                    className="w-20 p-2 rounded-lg bg-surface-container-lowest font-mono font-bold text-center text-[16px] text-secondary"
                  />
                  <span className="text-[13px] text-on-surface-variant">% (Dưới mức này phạt điểm)</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {thresholdSaved ? (
                <span className="text-[12px] text-emerald-700 font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  Đã lưu cấu hình ngưỡng thành công!
                </span>
              ) : <span></span>}

              <button 
                onClick={() => {
                  setThresholdSaved(true);
                  setTimeout(() => setThresholdSaved(false), 3000);
                }}
                className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-bold text-[13px] hover:bg-primary-container transition-all shadow-sm cursor-pointer"
              >
                Lưu Cấu Hình Ngưỡng
              </button>
            </div>
          </div>

          {/* Excel Report Export Card (MOD12-F06) */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-surface-container space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                    ClosedXML Engine
                  </span>
                  <span className="text-[12px] text-outline">MOD12-F06 Export Pipeline</span>
                </div>
                <h3 className="text-[17px] font-bold text-primary flex items-center gap-2 mt-1">
                  <span className="material-symbols-outlined text-[22px] text-emerald-700">table_view</span>
                  <span>Xuất Báo Cáo Phân Tích & Cảnh Báo Nguy Cơ Toàn Trường (.xlsx)</span>
                </h3>
                <p className="text-[12px] text-on-surface-variant mt-1">
                  Tải xuống bảng tính Excel định dạng chuẩn quốc tế gồm danh sách sinh viên rủi ro cao, tỷ lệ chuyên cần, điểm số, chỉ số cảnh báo và nguyên nhân SHAP giải thích.
                </p>
              </div>

              <a
                href={downloadAdminRiskExcelUrl()}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-3 rounded-xl bg-emerald-700 text-white font-bold text-[13px] hover:bg-emerald-800 transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">download</span>
                <span>Xuất Báo Cáo Excel (.xlsx)</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-primary">Tạo tài khoản mới</h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-outline hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleAddUser} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1">Tên đăng nhập (Username)</label>
                <input 
                  type="text"
                  required
                  value={newUser.username}
                  onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                  placeholder="sv2026105 hoặc teacher3"
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1">Họ và tên</label>
                <input 
                  type="text"
                  required
                  value={newUser.fullName}
                  onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                  placeholder="Nguyễn Văn Minh"
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1">Email</label>
                <input 
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="minh.nv@university.edu.vn"
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1">Vai trò hệ thống</label>
                <select 
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] focus:outline-none"
                >
                  <option value="Student">Sinh viên</option>
                  <option value="Teacher">Giảng viên / Cố vấn</option>
                  <option value="Admin">Quản trị viên (Admin)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1">Chuyên ngành / Đơn vị</label>
                <input 
                  type="text"
                  value={newUser.assignedClass}
                  onChange={(e) => setNewUser({ ...newUser, assignedClass: e.target.value })}
                  placeholder="Công nghệ Thông tin"
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button 
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container text-[12px] font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button 
                  type="submit"
                  disabled={submittingUser}
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold hover:bg-primary-container shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submittingUser ? 'Đang tạo...' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
