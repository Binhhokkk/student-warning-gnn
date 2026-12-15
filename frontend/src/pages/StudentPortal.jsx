import React, { useState, useEffect } from 'react';
import { 
  fetchStudentDashboard,
  fetchStudentAssessment,
  fetchStudentLearningPlan, 
  updateProgressApi, 
  fetchStudentNotifications, 
  markNotificationAsRead, 
  markAllNotificationsAsRead,
  fetchAdvisingLogs 
} from '../services/api';

export default function StudentPortal({ 
  user, 
  activeTab, 
  onTabChange,
  unreadNotifCount: propUnreadCount,
  onUnreadCountChange
}) {
  const [loading, setLoading] = useState(false);
  const [courseFilter, setCourseFilter] = useState('all');
  const [selectedCourseId, setSelectedCourseId] = useState('IT3011');
  const [alertDismissed, setAlertDismissed] = useState(false);
  const [notificationFilter, setNotificationFilter] = useState('all');

  // Dynamic Learning Plan & Interactive Tasks for 2.3 Pathway
  const [learningPlan, setLearningPlan] = useState(null);
  const [pathwayCourseId, setPathwayCourseId] = useState('IT3011');
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [tasks, setTasks] = useState([]);

  // Notifications & Support Records for 2.4 History
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifCount, setLocalUnreadNotifCount] = useState(propUnreadCount ?? 0);

  const updateUnreadCount = (valOrFn) => {
    setLocalUnreadNotifCount(prev => {
      const nextVal = typeof valOrFn === 'function' ? valOrFn(prev) : valOrFn;
      if (onUnreadCountChange) onUnreadCountChange(nextVal);
      return nextVal;
    });
  };

  useEffect(() => {
    if (propUnreadCount !== undefined) {
      setLocalUnreadNotifCount(propUnreadCount);
    }
  }, [propUnreadCount]);

  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [advisingLogs, setAdvisingLogs] = useState([]);

  const [dashboardData, setDashboardData] = useState(null);
  const [courses, setCourses] = useState([]);
  const [highestRiskBanner, setHighestRiskBanner] = useState(null);
  const [assessmentData, setAssessmentData] = useState(null);
  const [loadingAssessment, setLoadingAssessment] = useState(false);

  // Load real student dashboard data
  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        const studentId = user?.studentId || user?.username || 'SV2026101';
        setLoading(true);
        const data = await fetchStudentDashboard(studentId);
        if (data) {
          setDashboardData(data.student);
          const list = data.courses || [];
          setCourses(list);
          setHighestRiskBanner(data.highestRiskBanner);
          if (list.length > 0) {
            // Tự động ưu tiên học phần có nguy cơ cao nhất cần can thiệp gấp
            const highRiskCourse = data.highestRiskBanner?.courseId || 
              (list.slice().sort((a, b) => (b.risk || 0) - (a.risk || 0))[0]?.id) || list[0].id;
            setSelectedCourseId(highRiskCourse);
            setPathwayCourseId(highRiskCourse);
          }
        }
      } catch (err) {
        console.error('Lỗi khi tải dữ liệu dashboard sinh viên:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStudentData();
  }, [user]);

  // Load AI assessment for selected course
  useEffect(() => {
    const fetchAssessment = async () => {
      if (!selectedCourseId) return;
      try {
        const studentId = user?.studentId || user?.username || 'SV2026101';
        setLoadingAssessment(true);
        const data = await fetchStudentAssessment(studentId, selectedCourseId);
        if (data) {
          setAssessmentData(data);
        }
      } catch (err) {
        console.error('Lỗi khi tải đánh giá AI:', err);
      } finally {
        setLoadingAssessment(false);
      }
    };
    fetchAssessment();
  }, [selectedCourseId, user]);

  // Load Dynamic Learning Plan from SQL Server
  useEffect(() => {
    const loadPlan = async () => {
      const studentId = user?.studentId || user?.username || 'SV2026101';
      const cId = pathwayCourseId || selectedCourseId || 'IT3011';
      setLoadingPlan(true);
      try {
        const data = await fetchStudentLearningPlan(studentId, cId);
        if (data && data.tasks) {
          setLearningPlan(data);
          setTasks(data.tasks);
        }
      } catch (err) {
        console.error('Lỗi khi tải lộ trình học tập cá nhân hóa:', err);
      } finally {
        setLoadingPlan(false);
      }
    };
    loadPlan();
  }, [user, pathwayCourseId, selectedCourseId]);

  // Load Notifications & Advising Logs from SQL Server
  const loadNotifications = async () => {
    const username = user?.username || user?.studentId || 'sv2026101';
    const studentId = user?.studentId || user?.username || 'SV2026101';
    setLoadingNotifications(true);
    try {
      const [notifData, logsData] = await Promise.all([
        fetchStudentNotifications(username).catch(() => ({ notifications: [], unreadCount: 0 })),
        fetchAdvisingLogs(studentId).catch(() => [])
      ]);
      setNotifications(notifData.notifications || []);
      updateUnreadCount(notifData.unreadCount || 0);
      setAdvisingLogs(Array.isArray(logsData) ? logsData : []);
    } catch (err) {
      console.error('Lỗi khi tải thông báo & tư vấn:', err);
    } finally {
      setLoadingNotifications(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user]);

  // Toggle completion of task & sync to PlanProgress table
  const toggleTask = async (taskId) => {
    const target = tasks.find(t => t.id === taskId || t.planItemId === taskId);
    if (!target) return;
    const newCompleted = !target.completed;

    // Optimistic UI update
    const updated = tasks.map(t => (t.id === taskId || t.planItemId === taskId) ? { ...t, completed: newCompleted } : t);
    setTasks(updated);

    try {
      const studentId = user?.studentId || user?.username || 'sv2026101';
      const cId = target.course || pathwayCourseId || selectedCourseId || 'IT3011';
      await updateProgressApi(studentId, cId, taskId.toString(), newCompleted);
    } catch (e) {
      console.error('Lỗi khi lưu trạng thái tiến độ vào CSDL:', e);
    }
  };

  // Mark notification as read
  const handleMarkAsRead = async (notifId, e) => {
    if (e) e.stopPropagation();
    try {
      await markNotificationAsRead(notifId);
      setNotifications(prev => prev.map(n => n.notificationId === notifId ? { ...n, isRead: true } : n));
      updateUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Lỗi đánh dấu đã đọc:', err);
    }
  };

  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    try {
      const username = user?.username || user?.studentId || 'sv2026101';
      await markAllNotificationsAsRead(username);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      updateUnreadCount(0);
    } catch (err) {
      console.error('Lỗi đánh dấu tất cả đã đọc:', err);
    }
  };

  const completedCount = tasks.filter(t => t.completed).length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const filteredCourses = courses.filter(c => {
    if (courseFilter === 'danger') return c.level === 'danger';
    if (courseFilter === 'warning') return c.level === 'warning';
    if (courseFilter === 'safe') return c.level === 'safe';
    return true;
  });

  return (
    <div className="flex flex-col w-full pb-16">
      {/* 2.1 TAB: DASHBOARD TỔNG QUAN */}
      {activeTab === 'overview' && (
        <div className="flex flex-col w-full space-y-6">
          {/* Top Hero Bar & Greeting */}
          <section className="w-full bg-surface-container-lowest rounded-2xl shadow-sm p-6 relative overflow-hidden">
            <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-gradient-to-br from-secondary/10 via-primary-container/5 to-transparent blur-2xl pointer-events-none"></div>
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6 relative z-10">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary-fixed text-on-primary-fixed uppercase tracking-wider">
                    Học kỳ 2 • 2024 - 2025
                  </span>
                  <span className="text-[12px] text-outline">Cập nhật 08:30 hôm nay</span>
                </div>
                <h1 className="text-[28px] font-bold text-primary tracking-tight">
                  Xin chào, {dashboardData?.fullName || user?.fullName || 'Nguyễn Văn An'}
                </h1>
                <p className="text-[14px] text-on-surface-variant flex items-center gap-2 flex-wrap">
                  <span>Khóa {dashboardData?.cohort || '2026'} — {dashboardData?.major || 'Công nghệ Thông tin'}</span>
                  <span className="inline-block w-1 h-1 rounded-full bg-outline-variant"></span>
                  <span>MSSV: <strong className="font-semibold text-on-surface">{dashboardData?.studentCode || user?.studentId || 'SV2026101'}</strong></span>
                  <span className="inline-block w-1 h-1 rounded-full bg-outline-variant"></span>
                  <span className="text-secondary text-[12px] font-bold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">verified</span> Hồ sơ học vụ chính thức
                  </span>
                </p>
              </div>

              {/* Quick Status and Report Download */}
              <div className="flex items-center gap-3 flex-wrap">
                <div className="px-4 py-2.5 rounded-xl bg-surface-container-low flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-secondary-container/20 text-secondary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">insights</span>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-outline uppercase tracking-wider">Trạng thái học vụ</div>
                    <div className={`text-[15px] font-bold ${dashboardData?.academicStatus?.includes('Cảnh báo') ? 'text-error' : 'text-secondary'}`}>
                      {dashboardData?.academicStatus || 'Bình thường'}
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => onTabChange('pathway')}
                  className="px-4 py-2.5 bg-primary text-on-primary rounded-xl text-[14px] font-semibold hover:bg-primary-container transition-all flex items-center gap-2 shadow-sm active:scale-95 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">alt_route</span>
                  <span>Xem Lộ Trình Phục Hồi</span>
                </button>
              </div>
            </div>

            {/* 4 KPI Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 bg-surface-container-low/50 -mx-6 -mb-6 px-6 pb-6 rounded-b-2xl">
              <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">GPA Tích Lũy</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-[26px] font-bold text-primary font-mono">{dashboardData?.gpa != null ? dashboardData.gpa.toFixed(2) : '3.24'}</span>
                    <span className="text-[12px] text-outline">/ 4.0</span>
                  </div>
                  <div className="text-[12px] text-secondary flex items-center gap-1 font-semibold">
                    <span className="material-symbols-outlined text-[14px]">trending_up</span>
                    <span>{dashboardData?.gpa >= 3.5 ? 'Xuất sắc' : (dashboardData?.gpa >= 3.0 ? 'Xếp loại Khá' : 'Cần kéo điểm')}</span>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-primary-fixed/40 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">grade</span>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Tín chỉ hoàn thành</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-[26px] font-bold text-on-surface font-mono">{dashboardData?.completedCredits || 90}</span>
                    <span className="text-[12px] text-outline">/ {dashboardData?.totalTargetCredits || 145} TC</span>
                  </div>
                  <div className="w-28 h-1.5 rounded-full bg-surface-container overflow-hidden mt-1">
                    <div 
                      className="h-full bg-secondary rounded-full" 
                      style={{ width: `${Math.round(((dashboardData?.completedCredits || 90) / (dashboardData?.totalTargetCredits || 145)) * 100)}%` }}
                    ></div>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-secondary-fixed/40 text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">school</span>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Tiến độ kỳ học</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-[26px] font-bold text-on-surface">Tuần {dashboardData?.currentWeek || 11}</span>
                    <span className="text-[12px] text-outline">/ {dashboardData?.totalWeeks || 16} ({Math.round(((dashboardData?.currentWeek || 11) / (dashboardData?.totalWeeks || 16)) * 100)}%)</span>
                  </div>
                  <div className="text-[12px] text-on-surface-variant flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">event_repeat</span>
                    <span>Giai đoạn Midterm & BTL</span>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-surface-container-high text-on-surface flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">timelapse</span>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Điểm rèn luyện</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-[26px] font-bold text-on-surface font-mono">{dashboardData?.trainingScore || 85}</span>
                    <span className="text-[12px] text-outline">/ 100</span>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-surface-container text-primary">
                    {dashboardData?.trainingRank || 'Xếp loại Tốt'}
                  </span>
                </div>
                <div className="w-11 h-11 rounded-xl bg-surface-variant text-primary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">workspace_premium</span>
                </div>
              </div>
            </div>
          </section>

          {/* CRITICAL AI EARLY WARNING ALERT BANNER */}
          {!alertDismissed && highestRiskBanner && (
            <section className={`w-full ${highestRiskBanner.level === 'danger' ? 'bg-error-container/30 border-error/20' : 'bg-amber-500/10 border-amber-500/20'} border rounded-2xl p-5 shadow-sm relative overflow-hidden transition-all`}>
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                <div className="flex items-start gap-4 max-w-4xl">
                  <div className={`w-11 h-11 rounded-xl ${highestRiskBanner.level === 'danger' ? 'bg-error text-on-error' : 'bg-amber-600 text-white'} flex items-center justify-center shrink-0 shadow-sm`}>
                    <span className="material-symbols-outlined text-[24px]">warning</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] ${highestRiskBanner.level === 'danger' ? 'bg-error text-on-error' : 'bg-amber-600 text-white'} font-bold`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                        CẢNH BÁO NGUY CƠ {highestRiskBanner.level === 'danger' ? 'CAO' : 'TRUNG BÌNH'} (AI PREDICTION)
                      </span>
                      <span className="text-[12px] text-on-surface font-semibold">
                        Môn: {highestRiskBanner.courseName} ({highestRiskBanner.courseId}) — Xác suất rớt {highestRiskBanner.riskPercent}%
                      </span>
                    </div>
                    <p className="text-[13px] text-on-surface leading-relaxed">
                      {highestRiskBanner.reason}. {highestRiskBanner.recommendation}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto justify-end">
                  <button 
                    onClick={() => { setSelectedCourseId(highestRiskBanner.courseId); onTabChange('course-detail'); }}
                    className={`px-4 py-2 rounded-xl ${highestRiskBanner.level === 'danger' ? 'bg-error text-on-error hover:bg-on-error-container' : 'bg-amber-600 text-white hover:bg-amber-700'} text-[13px] font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer`}
                  >
                    <span className="material-symbols-outlined text-[18px]">psychology</span>
                    <span>Xem Phân Tích AI</span>
                  </button>
                  <button 
                    onClick={() => setAlertDismissed(true)}
                    className="px-3 py-2 rounded-xl bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container text-[12px] font-semibold transition-all shadow-sm cursor-pointer"
                  >
                    Ẩn cảnh báo
                  </button>
                </div>
              </div>
            </section>
          )}

          {!alertDismissed && !highestRiskBanner && courses.length > 0 && (
            <section className="w-full bg-emerald-50 border border-emerald-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">verified</span>
                </div>
                <div>
                  <span className="text-[13px] font-bold text-emerald-900 block">Tiến độ học tập an toàn xuất sắc</span>
                  <span className="text-[12px] text-emerald-700">Tất cả các học phần trong học kỳ đều duy trì rủi ro ở mức rất thấp (&lt; 10%). Hãy tiếp tục phát huy!</span>
                </div>
              </div>
              <button onClick={() => setAlertDismissed(true)} className="text-[12px] text-emerald-800 hover:underline px-3 py-1 cursor-pointer">Ẩn</button>
            </section>
          )}

          {/* TWO COLUMN CONTENT AREA */}
          <div className="grid grid-cols-12 gap-6 w-full items-start">
            {/* LEFT 8 COLS: COURSE LIST */}
            <div className="col-span-12 lg:col-span-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-container-lowest p-4 rounded-2xl shadow-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[18px] font-bold text-primary">Danh sách học phần kỳ này</h2>
                    <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-primary text-[11px] font-bold">
                      {courses.length} môn • {courses.reduce((acc, c) => acc + (c.credits || 0), 0)} tín chỉ
                    </span>
                  </div>
                  <p className="text-[12px] text-outline mt-0.5">Theo dõi thời gian thực kết quả AI dự đoán rủi ro môn học</p>
                </div>

                {/* Filter Pill Group */}
                <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl overflow-x-auto">
                  <button 
                    onClick={() => setCourseFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${courseFilter === 'all' ? 'bg-surface-container-lowest text-primary shadow-sm font-bold' : 'text-on-surface-variant hover:text-on-surface'}`}
                  >
                    Tất cả ({courses.length})
                  </button>
                  <button 
                    onClick={() => setCourseFilter('danger')}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all flex items-center gap-1 cursor-pointer ${courseFilter === 'danger' ? 'bg-surface-container-lowest text-error shadow-sm font-bold' : 'text-on-surface-variant hover:text-on-surface'}`}
                  >
                    <span className="w-2 h-2 rounded-full bg-error"></span>
                    Nguy cơ cao ({courses.filter(c => c.level === 'danger').length})
                  </button>
                  <button 
                    onClick={() => setCourseFilter('warning')}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all flex items-center gap-1 cursor-pointer ${courseFilter === 'warning' ? 'bg-surface-container-lowest text-amber-600 shadow-sm font-bold' : 'text-on-surface-variant hover:text-on-surface'}`}
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    Nguy cơ TB ({courses.filter(c => c.level === 'warning').length})
                  </button>
                  <button 
                    onClick={() => setCourseFilter('safe')}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all flex items-center gap-1 cursor-pointer ${courseFilter === 'safe' ? 'bg-surface-container-lowest text-emerald-600 shadow-sm font-bold' : 'text-on-surface-variant hover:text-on-surface'}`}
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    An toàn ({courses.filter(c => c.level === 'safe').length})
                  </button>
                </div>
              </div>

              {/* Course Cards List */}
              <div className="space-y-3">
                {filteredCourses.map(course => (
                  <div 
                    key={course.id}
                    onClick={() => { setSelectedCourseId(course.id); onTabChange('course-detail'); }}
                    className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm hover:shadow-md transition-all relative overflow-hidden flex flex-col justify-between gap-3 cursor-pointer border border-transparent hover:border-primary/20"
                  >
                    <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${course.level === 'danger' ? 'bg-error' : course.level === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`}></div>
                    
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pl-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[16px] font-bold text-primary">{course.name}</span>
                          <span className="px-2 py-0.5 rounded bg-surface-container text-[11px] font-mono text-on-surface-variant font-semibold">
                            {course.code} • {course.credits} TC
                          </span>
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            course.level === 'danger' ? 'bg-error-container text-on-error-container' :
                            course.level === 'warning' ? 'bg-amber-100 text-amber-800' :
                            'bg-emerald-100 text-emerald-800'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${course.level === 'danger' ? 'bg-error' : course.level === 'warning' ? 'bg-amber-600' : 'bg-emerald-600'}`}></span>
                            {course.risk}% Nguy cơ
                          </span>
                        </div>
                        <p className="text-[12px] text-on-surface-variant">Giảng viên: {course.teacher} • Phòng {course.room}</p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="text-[11px] text-outline font-semibold">Điểm QT hiện tại</div>
                          <div className="text-[16px] font-bold text-on-surface font-mono">{course.midterm} / 10</div>
                        </div>
                        <span className="material-symbols-outlined text-outline text-[20px]">chevron_right</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-surface-container pl-2 text-[12px] text-on-surface-variant flex-wrap gap-2">
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] text-outline">fact_check</span>
                        <span>Chuyên cần: <strong className="text-on-surface font-semibold">{course.attendance}</strong></span>
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] text-outline">quiz</span>
                        <span>Quiz LMS: <strong className="text-on-surface font-semibold">{course.quiz}</strong></span>
                      </span>
                      <span className="flex items-center gap-1 text-outline text-[11px]">
                        <span className="material-symbols-outlined text-[14px]">sync</span>
                        <span>{course.updated}</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT 4 COLS: UPCOMING SCHEDULE & ADVISOR */}
            <div className="col-span-12 lg:col-span-4 space-y-4">
              {/* Upcoming Milestones */}
              <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[16px] font-bold text-primary flex items-center gap-2">
                    <span className="material-symbols-outlined text-[20px] text-secondary">calendar_clock</span>
                    <span>Lịch thi & Deadline tuần 11</span>
                  </h3>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface-container text-outline">Tuần 11</span>
                </div>

                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-error-container/25 border-l-4 border-error flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-error">
                      <span>IT3011 • HẠN CHÓT LAB 4</span>
                      <span>Chủ Nhật (23:59)</span>
                    </div>
                    <div className="text-[13px] font-bold text-on-surface">Cài đặt Cây AVL & Cân bằng xoay</div>
                    <div className="text-[11px] text-on-surface-variant">Trọng số 15% điểm quá trình</div>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50 border-l-4 border-amber-500 flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-800">
                      <span>MI2020 • BÀI KIỂM TRA ĐỘT XUẤT</span>
                      <span>Thứ Năm tới</span>
                    </div>
                    <div className="text-[13px] font-bold text-on-surface">Quiz 3: Biến ngẫu nhiên rời rạc</div>
                    <div className="text-[11px] text-on-surface-variant">Làm trực tiếp trên hệ thống LMS</div>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-container-low border-l-4 border-secondary flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-secondary">
                      <span>IT3080 • BÁO CÁO NHÓM</span>
                      <span>Thứ Hai tuần sau</span>
                    </div>
                    <div className="text-[13px] font-bold text-on-surface">Mô phỏng mạng Cisco Packet Tracer</div>
                    <div className="text-[11px] text-on-surface-variant">Nộp slide và file cấu hình topo</div>
                  </div>
                </div>
              </div>

              {/* Academic Advisor Contact */}
              <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-3">
                <h3 className="text-[16px] font-bold text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-primary">record_voice_over</span>
                  <span>Cố vấn học tập khoa</span>
                </h3>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low">
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary font-bold text-[14px]">
                    TM
                  </div>
                  <div>
                    <div className="text-[14px] font-bold text-on-surface">TS. Trần Đức Minh</div>
                    <div className="text-[11px] text-outline">Cố vấn học tập • Viện CNTT</div>
                  </div>
                </div>
                <p className="text-[12px] text-on-surface-variant leading-relaxed">
                  Lịch tư vấn trực tiếp: <strong>Thứ Tư (09:00 - 11:30)</strong> tại Văn phòng C1-205 hoặc qua Teams.
                </p>
                <button 
                  onClick={() => onTabChange('history')}
                  className="w-full py-2 rounded-xl bg-surface-container text-primary font-semibold text-[13px] hover:bg-surface-container-high transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">mail</span>
                  <span>Xem Lịch Sử Hẹn Tư Vấn</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2.2 TAB: CHI TIẾT HỌC PHẦN & DỰ ĐOÁN AI (XAI) */}
      {activeTab === 'course-detail' && (() => {
        const selectedCourse = courses.find(c => c.id === selectedCourseId) || courses[0];
        const currentRisk = selectedCourse ? selectedCourse.risk : 50;
        const currentLevel = selectedCourse ? selectedCourse.level : 'safe';
        const strokeOffset = 314.159 - (314.159 * currentRisk) / 100;
        const predictedFinal = selectedCourse 
          ? Math.max(2.5, Math.min(9.8, Math.round((selectedCourse.midterm * 0.95 + (100 - currentRisk) * 0.04) * 10) / 10))
          : 7.0;
        const gradeLetter = predictedFinal >= 8.5 ? 'Hạng A' : (predictedFinal >= 7.0 ? 'Hạng B' : (predictedFinal >= 5.5 ? 'Hạng C' : (predictedFinal >= 4.0 ? 'Hạng D' : 'Hạng F')));
        const targetFinal = currentRisk > 50 ? 6.5 : (currentRisk > 30 ? 7.5 : 8.5);

        return (
          <div className="flex flex-col w-full space-y-6">
            {/* Top Breadcrumb & Course Selector */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-secondary uppercase tracking-wider font-bold">Học kỳ 2 • 2024 - 2025</span>
                  <span className="text-outline-variant">•</span>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${currentLevel === 'danger' ? 'bg-error-container text-on-error-container' : (currentLevel === 'warning' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800')}`}>
                    {currentLevel === 'danger' ? 'Theo dõi nguy cơ cao' : (currentLevel === 'warning' ? 'Cần lưu ý điểm số' : 'Tiến độ rất an toàn')}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <select 
                    value={selectedCourseId}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="text-[20px] font-bold text-primary bg-transparent cursor-pointer focus:outline-none hover:text-secondary transition-colors"
                  >
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.name} ({c.risk}% nguy cơ)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-4 text-on-surface-variant flex-wrap text-[12px] pt-1">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-outline">person</span>
                    Giảng viên: <strong className="font-semibold text-on-surface">{selectedCourse?.teacher || 'TS. Trần Đức Minh'}</strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-outline">meeting_room</span>
                    Phòng: <strong className="font-semibold text-on-surface">{selectedCourse?.room || 'Phòng C1-303'}</strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-outline">military_tech</span>
                    Số tín chỉ: <strong className="font-semibold text-on-surface">{selectedCourse?.credits || 3} Tín chỉ</strong>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-container-low shadow-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-secondary animate-pulse"></span>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-outline font-bold uppercase">Đồng bộ Canvas LMS</span>
                    <span className="text-[12px] text-on-surface font-semibold">{selectedCourse?.updated || '10 phút trước'}</span>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setPathwayCourseId(selectedCourseId);
                    onTabChange('pathway');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-primary text-on-primary font-semibold text-[13px] hover:bg-primary-container transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">alt_route</span>
                  <span>Lộ Trình Cứu Vãn</span>
                </button>
              </div>
            </div>

            {/* HERO AI ANALYTICS & RISK PREDICTION CARD */}
            <div className="relative overflow-hidden bg-gradient-to-br from-surface-container-lowest via-surface-container-low to-surface-container-lowest rounded-2xl p-6 shadow-sm border border-surface-container">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-center">
                {/* Col 1: Risk Gauge (3 cols) */}
                <div className="lg:col-span-3 flex flex-col items-center text-center p-4 bg-surface-container-lowest rounded-xl shadow-sm border border-surface-container">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 120 120">
                      <circle className="text-surface-container stroke-current" cx="60" cy="60" fill="transparent" r="50" strokeWidth="10"></circle>
                      <circle 
                        className={`${currentLevel === 'danger' ? 'text-error' : (currentLevel === 'warning' ? 'text-amber-500' : 'text-emerald-500')} stroke-current transition-all duration-1000 ease-out`} 
                        cx="60" cy="60" fill="transparent" r="50" 
                        strokeDasharray="314.159" 
                        strokeDashoffset={strokeOffset} 
                        strokeLinecap="round" strokeWidth="10"
                      ></circle>
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className={`text-[32px] font-bold ${currentLevel === 'danger' ? 'text-error' : (currentLevel === 'warning' ? 'text-amber-600' : 'text-emerald-600')} leading-none font-mono`}>
                        {currentRisk}%
                      </span>
                      <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold mt-1">Nguy cơ rớt</span>
                    </div>
                  </div>
                  <div className={`mt-3 flex items-center gap-1.5 px-3 py-1 rounded-full ${currentLevel === 'danger' ? 'bg-error-container text-on-error-container' : (currentLevel === 'warning' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800')}`}>
                    <span className={`w-2 h-2 rounded-full ${currentLevel === 'danger' ? 'bg-error' : (currentLevel === 'warning' ? 'bg-amber-500' : 'bg-emerald-500')}`}></span>
                    <span className="text-[11px] font-bold">
                      {currentLevel === 'danger' ? 'Mức rủi ro: Báo động đỏ' : (currentLevel === 'warning' ? 'Mức rủi ro: Cần lưu ý' : 'Mức rủi ro: An toàn')}
                    </span>
                  </div>
                  <p className="text-[11px] text-outline mt-2 leading-relaxed">
                    {currentLevel === 'danger' 
                      ? 'Xác suất trượt môn cao nếu không có can thiệp trong 2 tuần tới.'
                      : (currentLevel === 'warning' ? 'Điểm số và tương tác ở mức trung bình, cần gia cố bài tập.' : 'Học tập rất tốt, giữ vững phong độ hiện tại!')}
                  </p>
                </div>

                {/* Col 2: Predicted Final Grade (3 cols) */}
                <div className="lg:col-span-3 flex flex-col justify-between h-full p-4 bg-surface-container-lowest rounded-xl shadow-sm border border-surface-container">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-outline font-bold uppercase tracking-wider">Dự báo AI cuối kỳ</span>
                    <span className={`material-symbols-outlined ${predictedFinal < 5 ? 'text-error' : 'text-secondary'} text-[20px]`}>
                      {predictedFinal < 5 ? 'trending_down' : 'trending_up'}
                    </span>
                  </div>
                  <div className="my-3 flex items-baseline gap-2">
                    <span className={`text-[36px] leading-tight ${predictedFinal < 5 ? 'text-error' : (predictedFinal < 7 ? 'text-amber-600' : 'text-secondary')} font-bold font-mono`}>
                      {predictedFinal}
                    </span>
                    <span className="text-[16px] text-outline font-medium">/ 10</span>
                    <span className={`ml-auto px-2 py-0.5 rounded-lg ${predictedFinal < 5 ? 'bg-error-container text-on-error-container' : 'bg-secondary-fixed text-secondary'} text-[11px] font-bold`}>
                      {gradeLetter}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-surface-container-low flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-on-surface-variant">Điểm quá trình hiện tại:</span>
                      <span className="font-bold text-on-surface font-mono">{selectedCourse?.midterm} / 10</span>
                    </div>
                    <span className={`text-[11px] ${predictedFinal < 5 ? 'text-error font-semibold' : 'text-on-surface-variant'}`}>
                      {predictedFinal < 5 ? 'Buộc học lại nếu không đạt tối thiểu 4.0' : 'Đạt yêu cầu qua môn'}
                    </span>
                  </div>
                </div>

                {/* Col 3: Target Threshold for Passing (3 cols) */}
                <div className="lg:col-span-3 flex flex-col justify-between h-full p-4 bg-surface-container-lowest rounded-xl shadow-sm border border-surface-container">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-outline font-bold uppercase tracking-wider">Mục tiêu thi cuối kỳ</span>
                    <span className="material-symbols-outlined text-secondary text-[20px]">flag</span>
                  </div>
                  <div className="my-3 flex items-baseline gap-2">
                    <span className="text-[36px] leading-tight text-secondary font-bold font-mono">{targetFinal}</span>
                    <span className="text-[16px] text-outline font-medium">/ 10</span>
                    <span className="ml-auto px-2 py-0.5 rounded-lg bg-secondary-fixed text-secondary text-[11px] font-bold">
                      {targetFinal >= 8.5 ? 'Hạng A' : (targetFinal >= 7.0 ? 'Hạng B' : 'Hạng C')}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-surface-container-low flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-on-surface-variant">Chuyên cần mục tiêu:</span>
                      <span className="font-bold text-secondary font-mono">&gt;= 85%</span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant">Hoàn thành đầy đủ bài Quiz & Lab</span>
                  </div>
                </div>

                {/* Col 4: Model Confidence (3 cols) */}
                <div className="lg:col-span-3 flex flex-col justify-between h-full p-4 bg-surface-container-lowest rounded-xl shadow-sm border border-surface-container">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-outline font-bold uppercase tracking-wider">Thuật toán Học máy XGBoost</span>
                    <span className="material-symbols-outlined text-primary text-[20px]">psychology</span>
                  </div>
                  <div className="my-3 flex flex-col gap-1">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[20px] font-bold text-primary">Độ tin cậy 92%</span>
                      <span className="text-[11px] text-outline font-mono">AUC: 0.94</span>
                    </div>
                    <p className="text-[11px] text-on-surface-variant mt-1 leading-relaxed">
                      Phân tích tổng hợp lịch sử tương tác Canvas LMS, chuyên cần và bài thi học phần.
                    </p>
                  </div>
                  <div className="text-[11px] text-outline flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">info</span>
                    <span>Đã kiểm định SHAP giá trị giải thích</span>
                  </div>
                </div>
              </div>
            </div>

            {/* TWO COLUMN DEEP DIVE: SHAP ATTRIBUTION & LMS RECORD */}
            <div className="grid grid-cols-12 gap-6 w-full items-start">
              {/* SHAP WATERFALL & FACTORS (7 COLS) */}
              <div className="col-span-12 lg:col-span-7 bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[16px] font-bold text-primary flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px] text-primary">account_tree</span>
                      <span>Yếu tố AI giải thích nguy cơ (SHAP Feature Attribution)</span>
                    </h3>
                    <p className="text-[12px] text-outline mt-0.5">Mức độ ảnh hưởng của từng tiêu chí đến việc tăng/giảm nguy cơ trượt môn</p>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-surface-container text-primary">
                    Explainable AI
                  </span>
                </div>

                <div className="space-y-3 pt-2">
                  {assessmentData?.prediction?.risk_factors && assessmentData.prediction.risk_factors.length > 0 ? (
                    assessmentData.prediction.risk_factors.map((factor, idx) => (
                      <div key={idx}>
                        <div className="flex items-center justify-between text-[12px] mb-1">
                          <span className={`font-semibold flex items-center gap-1 ${factor.shap_value > 0 ? 'text-error' : 'text-emerald-700'}`}>
                            <span className="material-symbols-outlined text-[16px]">
                              {factor.shap_value > 0 ? 'warning' : 'check_circle'}
                            </span>
                            {factor.description || factor.label}
                          </span>
                          <span className={`font-bold font-mono ${factor.shap_value > 0 ? 'text-error' : 'text-emerald-600'}`}>
                            {factor.shap_value > 0 ? `+${factor.shap_value.toFixed(2)}` : factor.shap_value.toFixed(2)} SHAP
                          </span>
                        </div>
                        <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${factor.shap_value > 0 ? 'bg-error' : 'bg-emerald-500'}`} 
                            style={{ width: `${Math.min(100, Math.max(15, Math.abs(factor.shap_value) * 20))}%` }}
                          ></div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <>
                      <div>
                        <div className="flex items-center justify-between text-[12px] mb-1">
                          <span className="font-semibold text-on-surface">Chuyên cần trên lớp</span>
                          <span className="font-bold text-secondary font-mono">{selectedCourse?.attendance}</span>
                        </div>
                        <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
                          <div className="bg-secondary h-full rounded-full" style={{ width: selectedCourse?.attendance || '85%' }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-[12px] mb-1">
                          <span className="font-semibold text-on-surface">Điểm trung bình Quiz</span>
                          <span className="font-bold text-secondary font-mono">{selectedCourse?.quiz}</span>
                        </div>
                        <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
                          <div className="bg-primary h-full rounded-full" style={{ width: '70%' }}></div>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-surface-container-low text-[12px] text-on-surface-variant flex items-start gap-2">
                  <span className="material-symbols-outlined text-secondary text-[18px] shrink-0 mt-0.5">lightbulb</span>
                  <p>
                    <strong>Lời khuyên hệ thống:</strong> {selectedCourse?.warning || 'Duy trì tham gia học tập đầy đủ trên lớp và nộp bài đúng hạn.'}
                  </p>
                </div>
              </div>

              {/* LMS DETAILED LOGS & ASSESSMENTS (5 COLS) */}
              <div className="col-span-12 lg:col-span-5 bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-4">
                <h3 className="text-[16px] font-bold text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-secondary">analytics</span>
                  <span>Dữ liệu học tập chi tiết (LMS Logs)</span>
                </h3>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-outline text-[18px]">event_available</span>
                      <span className="text-[13px] text-on-surface">Tỷ lệ chuyên cần trên lớp</span>
                    </div>
                    <span className={`font-bold font-mono ${currentLevel === 'danger' ? 'text-error' : 'text-on-surface'}`}>
                      {selectedCourse?.attendance || '85%'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-outline text-[18px]">quiz</span>
                      <span className="text-[13px] text-on-surface">Điểm trung bình Quiz LMS</span>
                    </div>
                    <span className="font-bold text-primary font-mono">{selectedCourse?.quiz || '7.0/10'}</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-outline text-[18px]">grade</span>
                      <span className="text-[13px] text-on-surface">Điểm quá trình / Giữa kỳ</span>
                    </div>
                    <span className="font-bold text-on-surface font-mono">{selectedCourse?.midterm || 7.0} / 10</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-outline text-[18px]">mouse</span>
                      <span className="text-[13px] text-on-surface">Tổng số clicks Canvas LMS</span>
                    </div>
                    <span className="font-bold text-secondary font-mono">{selectedCourse?.totalClicks || 120} clicks</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-outline text-[18px]">calendar_view_week</span>
                      <span className="text-[13px] text-on-surface">Số ngày hoạt động LMS</span>
                    </div>
                    <span className="font-bold text-on-surface font-mono">{selectedCourse?.activeDays || 20} ngày</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-outline text-[18px]">pending_actions</span>
                      <span className="text-[13px] text-on-surface">Số bài tập chưa nộp</span>
                    </div>
                    <span className={`font-bold font-mono ${selectedCourse?.missingAssignments > 0 ? 'text-error' : 'text-emerald-600'}`}>
                      {selectedCourse?.missingAssignments || 0} bài
                    </span>
                  </div>
                </div>

                <button 
                  onClick={() => {
                    setPathwayCourseId(selectedCourseId);
                    onTabChange('pathway');
                  }}
                  className="w-full py-2.5 rounded-xl bg-primary text-on-primary font-bold text-[13px] hover:bg-primary-container transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">assignment_turned_in</span>
                  <span>Chuyển Sang Lộ Trình Ôn Tập</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2.3 TAB: LỘ TRÌNH HỌC TẬP CÁ NHÂN HÓA */}
      {activeTab === 'pathway' && (
        <div className="flex flex-col w-full space-y-6">
          {/* Top Breadcrumb & Status Pill Bar */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-on-surface-variant text-[12px]">
              <span className="flex items-center gap-1 hover:text-primary transition-colors cursor-pointer" onClick={() => onTabChange('overview')}>
                <span className="material-symbols-outlined text-[16px]">home</span>
                Kỳ 2 • 2024-2025
              </span>
              <span className="material-symbols-outlined text-[14px] text-outline">chevron_right</span>
              <span className="text-on-surface font-bold">Lộ trình học tập cá nhân hóa</span>
              <span className="ml-2 px-2 py-0.5 rounded-full bg-secondary-container/10 text-secondary text-[11px] font-bold">
                AI Adaptive Engine v2.4
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${courses.some(c => c.level === 'danger') ? 'bg-error-container text-on-error-container' : 'bg-secondary-container/20 text-secondary'} text-[11px] font-bold shadow-sm`}>
                <span className={`w-2 h-2 rounded-full ${courses.some(c => c.level === 'danger') ? 'bg-error animate-pulse' : 'bg-secondary'}`}></span>
                {courses.filter(c => c.level === 'danger' || c.level === 'warning').length} Môn diện cảnh báo can thiệp
              </span>
            </div>
          </div>

          {/* Course Selector Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[12px] font-bold text-outline uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">menu_book</span>
              Học phần:
            </span>
            {courses.map(c => {
              const isSelected = pathwayCourseId === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setPathwayCourseId(c.id)}
                  className={`px-3.5 py-2 rounded-xl text-[12px] font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                    isSelected 
                      ? 'bg-primary text-on-primary shadow-sm ring-2 ring-primary/20' 
                      : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container-low border border-surface-container'
                  }`}
                >
                  <span>{c.name} ({c.id})</span>
                  <span className={`w-2 h-2 rounded-full ${
                    c.level === 'danger' ? 'bg-error animate-ping' : c.level === 'warning' ? 'bg-amber-500' : 'bg-secondary'
                  }`}></span>
                </button>
              );
            })}
          </div>

          {/* 1. Planner Hero Header */}
          <section className="relative overflow-hidden rounded-2xl bg-surface-container-lowest p-6 shadow-sm border border-surface-container">
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex-1 max-w-3xl">
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2.5 py-1 rounded-lg bg-primary-container text-on-primary text-[11px] font-bold flex items-center gap-1 shadow-sm">
                    <span className="material-symbols-outlined text-[14px]">psychology</span>
                    Kế hoạch AI đề xuất
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-surface-container text-[11px] text-on-surface-variant font-semibold">
                    Thời hạn: {learningPlan?.endDate ? new Date(learningPlan.endDate).toLocaleDateString('vi-VN') : '4 tuần tới'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-secondary-container/20 text-secondary text-[10px] font-bold">
                    Trạng thái: {learningPlan?.status || 'Active'}
                  </span>
                </div>
                <h1 className="text-[26px] font-bold text-primary tracking-tight mb-2">
                  {learningPlan?.planName || `Lộ trình phục hồi học tập - ${pathwayCourseId}`}
                </h1>
                <p className="text-[13px] text-on-surface-variant flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-secondary text-[18px]">verified</span>
                  <span>Đang theo dõi học phần: <strong className="text-on-surface font-semibold">{courses.find(c => c.id === pathwayCourseId)?.name || pathwayCourseId}</strong></span>
                </p>

                <div className="mt-4 p-3.5 rounded-xl bg-surface-container-low flex items-start gap-3 max-w-2xl">
                  <div className="w-8 h-8 rounded-lg bg-secondary text-on-secondary flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <span className="material-symbols-outlined text-[18px]">flag</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-secondary font-bold uppercase tracking-wider">Mục tiêu cứu môn</span>
                    <p className="text-[12px] text-on-surface mt-0.5 leading-relaxed">
                      Kéo nguy cơ rớt môn của học phần <strong>{pathwayCourseId}</strong> từ mức <strong className="text-error font-bold">{courses.find(c => c.id === pathwayCourseId)?.risk || 78}%</strong> về ngưỡng An toàn (<strong className="text-secondary font-bold">&lt; 30%</strong>) thông qua các nhiệm vụ bù đắp điểm quá trình và ôn luyện kiến thức hổng.
                    </p>
                  </div>
                </div>
              </div>

              {/* Progress Widget & Actions */}
              <div className="lg:w-96 flex flex-col gap-3 shrink-0">
                <div className="p-4 rounded-xl bg-surface-container-low flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-on-surface">Tiến độ hoàn thành</span>
                      <span className="px-2 py-0.5 rounded-full bg-secondary text-on-secondary text-[11px] font-bold">
                        {completedCount} / {tasks.length}
                      </span>
                    </div>
                    <div className="text-[20px] font-bold text-primary font-mono">
                      {progressPercent}%
                    </div>
                  </div>
                  <div className="w-full h-3 bg-surface-container-lowest rounded-full overflow-hidden p-0.5 relative">
                    <div className="h-full bg-gradient-to-r from-secondary to-secondary-container rounded-full transition-all duration-700 ease-out" style={{ width: `${progressPercent}%` }}></div>
                  </div>
                  <div className="flex items-center justify-between pt-1 text-[11px] text-on-surface-variant">
                    <span>Huy hiệu tiếp theo: <strong className="text-on-surface">Vượt sóng Midterm</strong></span>
                    <span className="text-secondary font-bold">+{completedCount * 50} XP</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Interactive Checklist Section */}
          <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-[16px] font-bold text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary text-[20px]">checklist</span>
                  Danh sách nhiệm vụ & bài tập cần làm
                </h3>
                <p className="text-[12px] text-outline mt-0.5">Tích chọn để đánh dấu hoàn thành — Dữ liệu được đồng bộ trực tiếp vào cơ sở dữ liệu SQL Server</p>
              </div>
              <span className="text-[12px] text-secondary font-bold bg-secondary-container/10 px-3 py-1 rounded-full">
                {completedCount} đã xong • {tasks.length - completedCount} còn lại
              </span>
            </div>

            {loadingPlan ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-3">
                <span className="material-symbols-outlined animate-spin text-primary text-[32px]">sync</span>
                <p className="text-[13px] text-outline">Đang tải lộ trình học tập từ cơ sở dữ liệu...</p>
              </div>
            ) : tasks.length === 0 ? (
              <div className="py-12 text-center text-outline">
                <span className="material-symbols-outlined text-[40px] text-outline/50 mb-2">task</span>
                <p className="text-[14px]">Chưa có nhiệm vụ phục hồi nào cho học phần này.</p>
              </div>
            ) : (
              <div className="space-y-3 pt-2">
                {tasks.map(task => (
                  <div 
                    key={task.id || task.planItemId}
                    onClick={() => toggleTask(task.id || task.planItemId)}
                    className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4 cursor-pointer ${
                      task.completed 
                        ? 'bg-surface-container-low/60 border-surface-container opacity-75' 
                        : 'bg-surface-container-lowest border-surface-container hover:border-primary/40 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input 
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => {}}
                        className="mt-1 w-5 h-5 rounded cursor-pointer accent-secondary shrink-0"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[14px] font-semibold ${task.completed ? 'line-through text-outline' : 'text-on-surface'}`}>
                            {task.title}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-surface-container font-bold text-on-surface-variant">
                            {task.course}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            task.priority === 'urgent' ? 'bg-error-container text-on-error-container' :
                            task.priority === 'high' ? 'bg-amber-100 text-amber-800' :
                            'bg-surface-container text-on-surface-variant'
                          }`}>
                            {task.priority === 'urgent' ? 'Khẩn cấp' : task.priority === 'high' ? 'Ưu tiên cao' : 'Thường'}
                          </span>
                        </div>
                        {task.description && (
                          <p className="text-[12px] text-on-surface-variant leading-relaxed">
                            {task.description}
                          </p>
                        )}
                        <div className="flex items-center gap-3 text-[12px] text-outline flex-wrap pt-0.5">
                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">schedule</span>
                            Hạn chót: {task.deadline || (task.dueDate ? new Date(task.dueDate).toLocaleDateString('vi-VN') : 'Trong tuần')}
                          </span>
                          <span>•</span>
                          <span className="text-secondary font-semibold">{task.category || 'Nhiệm vụ'}</span>
                          {task.resource && (
                            <>
                              <span>•</span>
                              <a
                                href={task.resource.resourceUrl || '#'}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-primary font-bold hover:underline flex items-center gap-1"
                              >
                                <span className="material-symbols-outlined text-[14px]">link</span>
                                <span>{task.resource.title}</span>
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="text-[12px] font-bold text-primary shrink-0 self-start bg-primary-fixed/30 px-2.5 py-1 rounded-lg">
                      {task.points || '+10 XP'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2.4 TAB: THÔNG BÁO & LỊCH SỬ CẢNH BÁO */}
      {activeTab === 'history' && (
        <div className="flex flex-col w-full space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[20px] font-bold text-primary">Thông báo & Lịch sử can thiệp học vụ</h2>
                {unreadNotifCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-error text-on-error">
                    {unreadNotifCount} mới
                  </span>
                )}
              </div>
              <p className="text-[12px] text-outline mt-0.5">Theo dõi dòng thời gian các lần hệ thống AI phát hiện nguy cơ và cố vấn liên hệ từ SQL Server</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {unreadNotifCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="px-3 py-1.5 rounded-lg text-[12px] font-bold bg-secondary/10 text-secondary hover:bg-secondary/20 transition-all flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">done_all</span>
                  <span>Đọc tất cả</span>
                </button>
              )}
              <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl">
                <button 
                  onClick={() => setNotificationFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${notificationFilter === 'all' ? 'bg-surface-container-lowest text-primary shadow-sm font-bold' : 'text-on-surface-variant'}`}
                >
                  Tất cả ({notifications.length})
                </button>
                <button 
                  onClick={() => setNotificationFilter('warning')}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${notificationFilter === 'warning' ? 'bg-surface-container-lowest text-error shadow-sm font-bold' : 'text-on-surface-variant'}`}
                >
                  Cảnh báo AI ({notifications.filter(n => n.type === 'Warning').length})
                </button>
                <button 
                  onClick={() => setNotificationFilter('advisor')}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${notificationFilter === 'advisor' ? 'bg-surface-container-lowest text-secondary shadow-sm font-bold' : 'text-on-surface-variant'}`}
                >
                  Cố vấn ({notifications.filter(n => n.type === 'Advisor').length})
                </button>
                <button 
                  onClick={() => setNotificationFilter('reminder')}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${notificationFilter === 'reminder' ? 'bg-surface-container-lowest text-amber-700 shadow-sm font-bold' : 'text-on-surface-variant'}`}
                >
                  Nhắc nhở ({notifications.filter(n => n.type === 'TaskReminder').length})
                </button>
              </div>
            </div>
          </div>

          {/* Dynamic Timeline Notifications */}
          <div className="space-y-4">
            {loadingNotifications ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-3 bg-surface-container-lowest rounded-2xl">
                <span className="material-symbols-outlined animate-spin text-primary text-[32px]">sync</span>
                <p className="text-[13px] text-outline">Đang đồng bộ thông báo từ hệ thống...</p>
              </div>
            ) : notifications.filter(n => {
              if (notificationFilter === 'warning') return n.type === 'Warning';
              if (notificationFilter === 'advisor') return n.type === 'Advisor';
              if (notificationFilter === 'reminder') return n.type === 'TaskReminder';
              return true;
            }).length === 0 ? (
              <div className="bg-surface-container-lowest p-8 rounded-2xl text-center text-outline">
                <span className="material-symbols-outlined text-[40px] text-outline/40 mb-2">notifications_off</span>
                <p className="text-[14px]">Không có thông báo nào trong danh mục này.</p>
              </div>
            ) : (
              notifications
                .filter(n => {
                  if (notificationFilter === 'warning') return n.type === 'Warning';
                  if (notificationFilter === 'advisor') return n.type === 'Advisor';
                  if (notificationFilter === 'reminder') return n.type === 'TaskReminder';
                  return true;
                })
                .map(notif => {
                  const isWarning = notif.type === 'Warning';
                  const isAdvisor = notif.type === 'Advisor';
                  const isReminder = notif.type === 'TaskReminder';

                  const borderColor = isWarning ? 'border-error' : isAdvisor ? 'border-secondary' : isReminder ? 'border-amber-500' : 'border-emerald-500';
                  const iconName = isWarning ? 'warning' : isAdvisor ? 'forum' : isReminder ? 'alarm' : 'check_circle';
                  const iconBg = isWarning ? 'bg-error-container text-on-error-container' : isAdvisor ? 'bg-secondary-fixed text-secondary' : isReminder ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800';

                  return (
                    <div 
                      key={notif.notificationId}
                      onClick={() => { if (!notif.isRead) handleMarkAsRead(notif.notificationId); }}
                      className={`bg-surface-container-lowest p-5 rounded-2xl shadow-sm border-l-4 ${borderColor} space-y-3 transition-all ${!notif.isRead ? 'ring-1 ring-primary/20 cursor-pointer hover:bg-surface-container-low/40' : 'opacity-90'}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <span className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center shrink-0 shadow-sm`}>
                            <span className="material-symbols-outlined text-[20px]">{iconName}</span>
                          </span>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[14px] font-bold text-on-surface">{notif.title}</span>
                              {!notif.isRead && (
                                <span className="w-2 h-2 rounded-full bg-error animate-pulse"></span>
                              )}
                            </div>
                            <div className="text-[11px] text-outline">
                              {new Date(
                                typeof notif.createdAt === 'string' && !/[zZ]|[+-]\d{2}:\d{2}$/.test(notif.createdAt)
                                  ? `${notif.createdAt}Z`
                                  : notif.createdAt
                              ).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} • {notif.type}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            !notif.isRead ? 'bg-primary-fixed text-on-primary-fixed' : 'bg-surface-container text-outline'
                          }`}>
                            {!notif.isRead ? 'Chưa đọc' : 'Đã xem'}
                          </span>
                          {!notif.isRead && (
                            <button
                              onClick={(e) => handleMarkAsRead(notif.notificationId, e)}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-surface-container hover:bg-surface-container-high transition-all text-on-surface-variant cursor-pointer"
                              title="Đánh dấu đã đọc"
                            >
                              Đã đọc
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-[13px] text-on-surface-variant leading-relaxed">
                        {notif.message}
                      </p>

                      <div className="flex items-center gap-3 pt-2 border-t border-surface-container text-[12px]">
                        {(isWarning || isReminder || notif.type === 'Success') && (
                          <button 
                            onClick={(e) => {
                              if (!notif.isRead) {
                                handleMarkAsRead(notif.notificationId, e);
                              } else {
                                e.stopPropagation();
                              }
                              const combinedText = `${notif.title || ''} ${notif.message || ''}`.toUpperCase();
                              const matchedCourse = courses.find(c =>
                                combinedText.includes(`(${(c.code || c.id || '').toUpperCase()})`) ||
                                combinedText.includes((c.code || c.id || '').toUpperCase())
                              );
                              if (matchedCourse) {
                                setPathwayCourseId(matchedCourse.id);
                                setSelectedCourseId(matchedCourse.id);
                              }
                              onTabChange('pathway');
                            }}
                            className="text-secondary font-bold hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">alt_route</span>
                            <span>{notif.type === 'Success' ? 'Xem lộ trình duy trì' : 'Mở lộ trình khắc phục'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
            )}

            {/* Advisor Meeting Records (SupportRecords) Section */}
            {advisingLogs.length > 0 && (
              <div className="mt-8 space-y-3">
                <h3 className="text-[16px] font-bold text-primary flex items-center gap-2 pt-2">
                  <span className="material-symbols-outlined text-secondary text-[20px]">assignment_ind</span>
                  Sổ ghi chép tư vấn học vụ từ Giảng viên & Cố vấn
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {advisingLogs.map((log) => (
                    <div key={log.logId} className="bg-surface-container-lowest p-4 rounded-xl border border-surface-container flex flex-col gap-2 shadow-sm">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-secondary-container/20 text-secondary">
                            {log.contactType || 'Tư vấn trực tiếp'}
                          </span>
                          <span className="text-[12px] font-bold text-on-surface">Cố vấn: {log.lecturerUsername || 'Giảng viên'}</span>
                        </div>
                        <span className="text-[11px] text-outline font-mono">
                          {log.createdAt ? new Date(log.createdAt).toLocaleDateString('vi-VN') : 'Kỳ này'}
                        </span>
                      </div>
                      <p className="text-[13px] text-on-surface italic">
                        "{log.notes}"
                      </p>
                      {log.actionPlan && (
                        <div className="p-2.5 rounded-lg bg-surface-container-low text-[12px] text-on-surface flex items-start gap-2">
                          <span className="material-symbols-outlined text-secondary text-[16px] mt-0.5">flag</span>
                          <span><strong>Kế hoạch hành động:</strong> {log.actionPlan}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
