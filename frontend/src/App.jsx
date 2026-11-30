import React, { useState, useEffect } from 'react';
import { changePasswordApi, fetchStudentNotifications } from './services/api';
import LoginView from './pages/LoginView';
import StudentPortal from './pages/StudentPortal';
import TeacherPortal from './pages/TeacherPortal';
import AdminPortal from './pages/AdminPortal';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('user_session');
    return saved ? JSON.parse(saved) : {
      id: 4,
      username: 'sv2026101',
      fullName: 'Nguyễn Văn An',
      email: 'sv2026101@student.edu.vn',
      role: 'student',
      studentId: 'SV2026101',
      className: 'CNTT-K18A'
    };
  });

  // Current tab for each role
  const [studentTab, setStudentTab] = useState('overview');
  const [teacherTab, setTeacherTab] = useState('dashboard');
  const [adminTab, setAdminTab] = useState('accounts');

  // Dynamic unread notifications count for student
  const [studentUnreadCount, setStudentUnreadCount] = useState(0);

  useEffect(() => {
    if (currentUser?.role === 'student') {
      const username = currentUser.username || currentUser.studentId || 'sv2026101';
      fetchStudentNotifications(username, true)
        .then(res => setStudentUnreadCount(res.unreadCount || 0))
        .catch(() => setStudentUnreadCount(0));
    }
  }, [currentUser]);

  // Change Password Modal State (MOD01 / MOD02)
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordStatus, setPasswordStatus] = useState({ loading: false, error: '', success: '' });

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData);
    localStorage.setItem('user_session', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('user_session');
    localStorage.removeItem('token');
  };

  // Chỉ cho phép switch role trong môi trường development
  const isDev = import.meta.env.DEV;

  // Switch role — CHỈ DÙNG CHO DEMO/DEVELOPMENT. KHÔNG dùng cho production.
  const handleSwitchRole = (role) => {
    if (import.meta.env.PROD) {
      console.warn('[Security] Switch role bị vô hiệu hóa trong production.');
      return;
    }
    if (role === 'student') {
      const studentUser = {
        id: 4,
        username: 'sv2026101',
        fullName: 'Nguyễn Văn An',
        email: 'sv2026101@student.edu.vn',
        role: 'student',
        studentId: 'SV2026101',
        className: 'CNTT-K18A'
      };
      setCurrentUser(studentUser);
      localStorage.setItem('user_session', JSON.stringify(studentUser));
    } else if (role === 'teacher') {
      const teacherUser = {
        id: 2,
        username: 'teacher1',
        fullName: 'TS. Trần Đức Minh',
        email: 'minh.td@university.edu.vn',
        role: 'teacher'
      };
      setCurrentUser(teacherUser);
      localStorage.setItem('user_session', JSON.stringify(teacherUser));
    } else if (role === 'admin') {
      const adminUser = {
        id: 1,
        username: 'admin',
        fullName: 'Ban Quản Trị Hệ Thống',
        email: 'admin@university.edu.vn',
        role: 'admin'
      };
      setCurrentUser(adminUser);
      localStorage.setItem('user_session', JSON.stringify(adminUser));
    }
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordStatus({ loading: true, error: '', success: '' });

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordStatus({ loading: false, error: 'Mật khẩu xác nhận không khớp!', success: '' });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordStatus({ loading: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự!', success: '' });
      return;
    }

    try {
      await changePasswordApi(currentUser.username, passwordForm.oldPassword, passwordForm.newPassword);
      setPasswordStatus({
        loading: false,
        error: '',
        success: '✓ Đổi mật khẩu thành công! Hãy ghi nhớ mật khẩu mới của bạn.'
      });
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordStatus({ loading: false, error: '', success: '' });
      }, 2000);
    } catch (err) {
      setPasswordStatus({
        loading: false,
        error: err.message || 'Lỗi khi đổi mật khẩu.',
        success: ''
      });
    }
  };

  if (!currentUser) {
    return <LoginView onLogin={handleLoginSuccess} />;
  }

  // Lấy thông tin tiêu đề và icon của Tab hiện tại để hiển thị trên thanh Header
  const getActiveTabInfo = () => {
    if (currentUser?.role === 'student') {
      switch (studentTab) {
        case 'courses':
          return { title: 'Chi tiết học phần', icon: 'menu_book', subtitle: 'Danh sách môn học & Tình trạng điểm số' };
        case 'pathway':
          return { title: 'Lộ trình học tập', icon: 'alt_route', subtitle: 'Kế hoạch hành động & Nhiệm vụ phục hồi cá nhân hóa' };
        case 'history':
          return { title: 'Thông báo & Lịch sử', icon: 'notifications_active', subtitle: 'Nhật ký cảnh báo học vụ' };
        case 'overview':
        default:
          return { title: 'Dashboard — Tổng quan', icon: 'dashboard', subtitle: 'Học kỳ 2 • 2024 - 2025' };
      }
    } else if (currentUser?.role === 'teacher') {
      switch (teacherTab) {
        case 'students':
          return { title: 'Quản lý DS Sinh viên', icon: 'group', subtitle: 'Lọc nguy cơ AI & Can thiệp học tập' };
        case 'analysis':
          return { title: 'Phân tích & What-If', icon: 'tune', subtitle: 'Mô phỏng can thiệp & Phân rã nguyên nhân TreeSHAP' };
        case 'advising':
          return { title: 'Sổ tay Cố vấn học vụ', icon: 'assignment', subtitle: 'Ghi chú tư vấn & Biên bản cam kết' };
        case 'dashboard':
        default:
          return { title: 'Dashboard Giảng viên', icon: 'monitoring', subtitle: 'Giám sát tổng quan rủi ro học phần' };
      }
    } else if (currentUser?.role === 'admin') {
      switch (adminTab) {
        case 'courses':
          return { title: 'Học phần & Lớp học', icon: 'school', subtitle: 'Danh mục môn học & Phân công giảng dạy' };
        case 'data':
          return { title: 'Quản lý dữ liệu LMS', icon: 'upload_file', subtitle: 'Nạp log tương tác Moodle/Canvas & Kiểm định MOD05' };
        case 'monitoring':
          return { title: 'Giám sát & Cấu hình AI', icon: 'speed', subtitle: 'Hiệu năng Benchmark mô hình XGBoost & Random Forest' };
        case 'accounts':
        default:
          return { title: 'Tài khoản & Phân quyền', icon: 'manage_accounts', subtitle: 'Quản trị tài khoản người dùng & Phân quyền RBAC' };
      }
    }
    return { title: 'Bảng Điều Khiển', icon: 'dashboard', subtitle: 'Hệ thống quản lý học vụ' };
  };

  const currentTabInfo = getActiveTabInfo();

  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface min-h-screen">
      {/* SIDEBAR NAVIGATION (STITCH THEME) */}
      <aside className="fixed left-0 top-0 h-screen w-72 bg-surface-container-lowest z-50 flex flex-col justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-r border-surface-container">
        <div className="flex flex-col">
          {/* Logo & Brand */}
          <div className="h-16 px-6 flex items-center gap-3 border-b border-surface-container">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-on-primary shadow-sm">
              <span className="material-symbols-outlined text-[22px]">auto_awesome</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[18px] font-bold text-primary leading-tight tracking-tight">Academic Sentinel</span>
              <span className="text-[10px] text-outline tracking-wider uppercase font-bold">Early Warning System</span>
            </div>
          </div>

          {/* Current Semester Badge */}
          <div className="px-4 py-3">
            <div className="p-2.5 rounded-xl bg-surface-container-low flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-secondary"></span>
                <span className="text-[12px] text-on-surface font-bold">Kỳ 2 • 2024-2025</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-bold">Hiện tại</span>
            </div>
          </div>

          {/* Navigation Links based on active role */}
          <nav className="flex flex-col gap-1 px-4 mt-2">
            {currentUser.role === 'student' && (
              <>
                <button
                  type="button"
                  onClick={() => setStudentTab('overview')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    studentTab === 'overview'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">dashboard</span>
                  <span className="text-[14px]">Dashboard — Tổng quan</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStudentTab('course-detail')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    studentTab === 'course-detail'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">menu_book</span>
                  <span className="text-[14px]">Chi tiết học phần</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStudentTab('pathway')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    studentTab === 'pathway'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">alt_route</span>
                  <span className="text-[14px]">Lộ trình học tập</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStudentTab('history')}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    studentTab === 'history'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[20px]">notifications_active</span>
                    <span className="text-[14px]">Thông báo & Lịch sử</span>
                  </div>
                  {studentUnreadCount > 0 && (
                    <span className="px-2 py-0.5 text-[10px] rounded-full bg-error-container text-on-error-container font-bold">
                      {studentUnreadCount} mới
                    </span>
                  )}
                </button>
              </>
            )}

            {currentUser.role === 'teacher' && (
              <>
                <button
                  type="button"
                  onClick={() => setTeacherTab('dashboard')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    teacherTab === 'dashboard'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">monitoring</span>
                  <span className="text-[14px]">Dashboard Giảng viên</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTeacherTab('students')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    teacherTab === 'students'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">group</span>
                  <span className="text-[14px]">Quản lý DS Sinh viên</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTeacherTab('analysis')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    teacherTab === 'analysis'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">tune</span>
                  <span className="text-[14px]">Phân tích & What-If</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTeacherTab('advising')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    teacherTab === 'advising'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">assignment</span>
                  <span className="text-[14px]">Sổ tay Cố vấn học vụ</span>
                </button>
              </>
            )}

            {currentUser.role === 'admin' && (
              <>
                <button
                  type="button"
                  onClick={() => setAdminTab('accounts')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    adminTab === 'accounts'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">manage_accounts</span>
                  <span className="text-[14px]">Tài khoản & Phân quyền</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminTab('courses')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    adminTab === 'courses'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">school</span>
                  <span className="text-[14px]">Học phần & Lớp học</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminTab('data')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    adminTab === 'data'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">upload_file</span>
                  <span className="text-[14px]">Quản lý dữ liệu LMS</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminTab('monitoring')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left cursor-pointer ${
                    adminTab === 'monitoring'
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">speed</span>
                  <span className="text-[14px]">Giám sát & Cấu hình AI</span>
                </button>
              </>
            )}
          </nav>
        </div>

        {/* User Card & Logout at bottom of sidebar */}
        <div className="p-4 bg-surface-container-low border-t border-surface-container">
          <div className="p-2.5 rounded-xl bg-surface-container-lowest flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-on-primary font-bold text-[13px] shrink-0">
                {currentUser.fullName ? currentUser.fullName.substring(0, 2).toUpperCase() : 'US'}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[13px] font-bold text-on-surface truncate">{currentUser.fullName}</span>
                <span className="text-[11px] text-outline truncate">
                  {currentUser.role === 'student' ? (currentUser.className || 'Sinh viên') : currentUser.role === 'teacher' ? 'Giảng viên' : 'Quản trị viên'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => {
                  setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
                  setPasswordStatus({ loading: false, error: '', success: '' });
                  setShowPasswordModal(true);
                }}
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer"
                title="Đổi mật khẩu bảo mật"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">key</span>
              </button>
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container transition-colors cursor-pointer"
                title="Đăng xuất"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN LAYOUT (OFFSET LEFT 72) */}
      <div className="pl-72">
        {/* TOP FIXED HEADER */}
        <header className="fixed top-0 left-72 right-0 h-16 bg-surface/90 backdrop-blur-xl z-40 flex items-center justify-between px-8 border-b border-surface-container shadow-xs">
          {/* Header Active Tab Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[20px]">{currentTabInfo.icon}</span>
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-on-surface text-[16px] tracking-tight leading-tight">
                {currentTabInfo.title}
              </span>
              <span className="text-[11px] text-outline font-medium">
                {currentTabInfo.subtitle}
              </span>
            </div>
          </div>

          {/* Quick Role Switcher & System Indicators */}
          <div className="flex items-center gap-4">
            {/* Direct Switch Role Buttons (Extremely convenient for review/demo) */}
            {isDev && (
            <div className="flex items-center bg-surface-container-low p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => handleSwitchRole('student')}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                  currentUser.role === 'student'
                    ? 'bg-surface-container-lowest text-primary font-bold shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Sinh viên
              </button>
              <button
                type="button"
                onClick={() => handleSwitchRole('teacher')}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                  currentUser.role === 'teacher'
                    ? 'bg-surface-container-lowest text-primary font-bold shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Giảng viên
              </button>
              <button
                type="button"
                onClick={() => handleSwitchRole('admin')}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                  currentUser.role === 'admin'
                    ? 'bg-surface-container-lowest text-primary font-bold shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Admin
              </button>
            </div>
            )}

          </div>
        </header>

        {/* MAIN BODY AREA */}
        <main className="w-full pt-20 px-8 bg-surface min-h-screen">
          {currentUser.role === 'student' && (
            <StudentPortal 
              user={currentUser} 
              activeTab={studentTab} 
              onTabChange={setStudentTab} 
              unreadNotifCount={studentUnreadCount}
              onUnreadCountChange={setStudentUnreadCount}
            />
          )}

          {currentUser.role === 'teacher' && (
            <TeacherPortal 
              user={currentUser} 
              activeTab={teacherTab} 
              onTabChange={setTeacherTab} 
            />
          )}

          {currentUser.role === 'admin' && (
            <AdminPortal 
              user={currentUser} 
              activeTab={adminTab} 
              onTabChange={setAdminTab} 
            />
          )}
        </main>
      </div>

      {/* CHANGE PASSWORD MODAL (MOD01 / MOD02) */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 border border-surface-container animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">lock_reset</span>
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-primary">Đổi Mật Khẩu Tài Khoản</h3>
                  <p className="text-[11px] text-outline">Bảo mật HMAC-SHA256 & JWT Authentication</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="text-outline hover:text-on-surface p-1 rounded-lg transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleChangePasswordSubmit} className="space-y-4 pt-1">
              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1.5">
                  Mật khẩu hiện tại
                </label>
                <input
                  type="password"
                  required
                  value={passwordForm.oldPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                  placeholder="Nhập mật khẩu đang sử dụng"
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] border border-surface-container focus:outline-none focus:ring-1 focus:ring-primary font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1.5">
                  Mật khẩu mới (Tối thiểu 6 ký tự)
                </label>
                <input
                  type="password"
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  placeholder="Nhập mật khẩu mới"
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] border border-surface-container focus:outline-none focus:ring-1 focus:ring-primary font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1.5">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] border border-surface-container focus:outline-none focus:ring-1 focus:ring-primary font-mono"
                />
              </div>

              {passwordStatus.error && (
                <div className="p-3 rounded-xl bg-error-container text-on-error-container text-[12px] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] shrink-0">error</span>
                  <span>{passwordStatus.error}</span>
                </div>
              )}

              {passwordStatus.success && (
                <div className="p-3 rounded-xl bg-emerald-100 text-emerald-800 text-[12px] font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] shrink-0">check_circle</span>
                  <span>{passwordStatus.success}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 rounded-xl text-[13px] font-semibold text-outline hover:bg-surface-container-high transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={passwordStatus.loading}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container transition-all shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {passwordStatus.loading ? (
                    <>
                      <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                      <span>Đang cập nhật...</span>
                    </>
                  ) : (
                    <span>Cập nhật mật khẩu</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
