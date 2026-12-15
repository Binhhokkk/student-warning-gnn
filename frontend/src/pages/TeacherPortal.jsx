import React, { useState, useEffect, useMemo } from 'react';
import { 
  fetchTeacherCourses, 
  fetchCourseStudents, 
  fetchAdvisingLogs, 
  createAdvisingLog, 
  simulateInterventionApi,
  downloadTeacherRiskExcelUrl,
  fetchStudentLearningPlan
} from '../services/api';

export default function TeacherPortal({ user, activeTab, onTabChange }) {
  const teacherUsername = user?.username || 'teacher1';
  
  // Courses state
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('IT3011');
  const [selectedClass, setSelectedClass] = useState('all');
  const [availableClasses, setAvailableClasses] = useState([]);
  
  // Students and filter state
  const [students, setStudents] = useState([]);
  const [distribution, setDistribution] = useState({ high: 0, medium: 0, low: 0, highPct: 0, medPct: 0, lowPct: 0 });
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [sortBy, setSortBy] = useState('risk-desc');
  const [selectedStudent, setSelectedStudent] = useState(null);

  // What-If Simulation State
  const [whatIfAttendance, setWhatIfAttendance] = useState(75);
  const [whatIfQuiz, setWhatIfQuiz] = useState(4.2);
  const [whatIfMissing, setWhatIfMissing] = useState(1);
  const [simulatedRisk, setSimulatedRisk] = useState(78);
  const [simulating, setSimulating] = useState(false);

  // Advising Log State
  const [advisingLogs, setAdvisingLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [submittingLog, setSubmittingLog] = useState(false);
  const [logSuccessMessage, setLogSuccessMessage] = useState('');

  const [newLog, setNewLog] = useState({
    studentId: '',
    type: 'Gặp trực tiếp',
    note: ''
  });

  // 1. Tải danh sách học phần phụ trách từ CSDL
  useEffect(() => {
    async function loadCourses() {
      try {
        const data = await fetchTeacherCourses(teacherUsername);
        if (data.courses && data.courses.length > 0) {
          setCourses(data.courses);
          // Nếu khóa học hiện tại không có trong danh sách, chọn môn đầu tiên
          const currentCourse = data.courses.find(c => c.courseId === selectedCourse) || data.courses[0];
          setSelectedCourse(currentCourse.courseId);
          if (currentCourse.classes) {
            setAvailableClasses(currentCourse.classes);
          }
        }
      } catch (err) {
        console.error('Lỗi tải danh mục môn học:', err);
      }
    }
    loadCourses();
  }, [teacherUsername]);

  // Cập nhật danh sách các lớp tương ứng khi thay đổi môn học
  useEffect(() => {
    if (selectedCourse === 'all') {
      const allCls = [];
      const seen = new Set();
      courses.forEach(c => {
        (c.classes || []).forEach(cl => {
          if (!seen.has(cl.classCode)) {
            seen.add(cl.classCode);
            allCls.push(cl);
          }
        });
      });
      setAvailableClasses(allCls);
    } else {
      const courseObj = courses.find(c => c.courseId === selectedCourse);
      if (courseObj && courseObj.classes) {
        setAvailableClasses(courseObj.classes);
      } else {
        setAvailableClasses([]);
      }
    }
    setSelectedClass('all'); // Reset về xem tất cả lớp của môn đó
  }, [selectedCourse, courses]);

  // 2. Tải danh sách sinh viên & dự báo AI theo học phần và lớp đã chọn
  useEffect(() => {
    async function loadStudents() {
      if (!selectedCourse) return;
      setLoadingStudents(true);
      try {
        const data = await fetchCourseStudents(teacherUsername, selectedCourse, selectedClass);
        if (data.students) {
          const mapped = data.students.map((s, idx) => {
            const riskPct = Math.round(s.riskScore * 100);
            const level = s.riskLevel === 'Cao' || s.riskLevel === 'High' ? 'danger' :
                          (s.riskLevel === 'Trung bình' || s.riskLevel === 'Medium' ? 'warning' : 'safe');
            
            return {
              enrollmentId: s.enrollmentId || `${s.studentId}-${s.courseId}-${s.classCode || idx}`,
              id: s.studentId,
              name: s.fullName,
              class: s.className || s.classCode,
              classCode: s.classCode,
              email: s.email,
              courseId: s.courseId || selectedCourse,
              courseName: s.courseName || '',
              risk: riskPct,
              riskScore: s.riskScore,
              level: level,
              midterm: s.metrics?.quizScore ? Math.round(s.metrics.quizScore * 10) / 10 : 7.0,
              attendanceRate: s.metrics?.attendanceRate || 85,
              attendance: `${s.metrics?.attendanceRate || 85}%`,
              quiz: `${s.metrics?.quizScore || 7.0}`,
              lmsDays: s.metrics?.activeDays || 15,
              missing: s.metrics?.assignmentMissing || 0,
              mainFactor: s.riskFactors && s.riskFactors.length > 0 ? (s.riskFactors[0].description || s.riskFactors[0].label) : 'Chuyên cần và tương tác LMS',
              status: s.status,
              rawMetrics: s.metrics
            };
          });

          // Mặc định sắp xếp theo mức nguy cơ giảm dần (ưu tiên các trường hợp khẩn cấp lên đầu)
          mapped.sort((a, b) => b.risk - a.risk);

          setStudents(mapped);
          if (data.distribution) {
            setDistribution(data.distribution);
          }
          if (mapped.length > 0) {
            setSelectedStudent(mapped[0]);
            setNewLog(prev => ({ ...prev, studentId: mapped[0].id }));
            setSimulatedRisk(mapped[0].risk);
          } else {
            setSelectedStudent(null);
          }
        }
      } catch (err) {
        console.error('Lỗi tải sinh viên lớp:', err);
      } finally {
        setLoadingStudents(false);
      }
    }
    loadStudents();
  }, [selectedCourse, selectedClass, teacherUsername]);

  // 3. Tải lịch sử tư vấn từ CSDL
  useEffect(() => {
    async function loadLogs() {
      setLoadingLogs(true);
      try {
        const data = await fetchAdvisingLogs();
        if (data.logs) {
          setAdvisingLogs(data.logs.map(l => ({
            id: l.logId,
            studentId: l.studentId,
            studentName: l.studentName || l.studentId,
            date: new Date(l.createdAt).toLocaleDateString('vi-VN'),
            type: l.contactType,
            note: l.notes,
            status: l.status
          })));
        }
      } catch (err) {
        console.error('Lỗi tải nhật ký tư vấn:', err);
      } finally {
        setLoadingLogs(false);
      }
    }
    loadLogs();
  }, [activeTab]);

  // Load real-time learning plan & tasks progress for selectedStudent
  const [studentPlan, setStudentPlan] = useState(null);
  const [planCourseFilter, setPlanCourseFilter] = useState('all');
  const [loadingPlan, setLoadingPlan] = useState(false);

  useEffect(() => {
    async function loadStudentPlan() {
      if (!selectedStudent || !selectedCourse) return;
      setLoadingPlan(true);
      try {
        const data = await fetchStudentLearningPlan(selectedStudent.id, selectedCourse);
        setStudentPlan(data);
        if (data?.isMultiCourse && data?.courseSummaries?.length > 0) {
          const defaultCode =
            data.courseSummaries.find(c => c.courseCode === selectedStudent.courseId)?.courseCode ||
            data.courseSummaries[0].courseCode;
          setPlanCourseFilter(defaultCode);
        } else {
          setPlanCourseFilter('all');
        }
      } catch (err) {
        setStudentPlan(null);
      } finally {
        setLoadingPlan(false);
      }
    }
    loadStudentPlan();
  }, [selectedStudent, selectedCourse]);

  // Run What-If simulation with real backend API
  const handleSimulate = async (att, qz, miss) => {
    setSimulating(true);
    try {
      const payload = {
        student_id: selectedStudent?.id || 'SV2026101',
        course_code: selectedCourse || 'IT3011',
        attendance_rate: att / 100.0,
        quiz_score: qz,
        assignments_completed: Math.max(0, 4 - miss),
        total_assignments: 4,
        current_risk: selectedStudent?.risk || 99
      };

      const res = await simulateInterventionApi(payload);
      if (res && (res.new_risk_percentage !== undefined || res.simulated_risk !== undefined)) {
        setSimulatedRisk(Math.round(res.new_risk_percentage || res.simulated_risk));
      } else {
        const base = selectedStudent ? selectedStudent.risk : 55;
        const curAtt = parseFloat(selectedStudent?.attendance) || 85;
        const curQuiz = parseFloat(selectedStudent?.quiz) || 7.0;
        const curMiss = selectedStudent?.missing !== undefined ? selectedStudent.missing : 1;
        const deltaAtt = (att - curAtt) * 0.8;
        const deltaQuiz = (qz - curQuiz) * 5.5;
        const deltaMiss = (curMiss - miss) * 16.0;
        const est = base - deltaAtt - deltaQuiz - deltaMiss;
        setSimulatedRisk(Math.max(12, Math.min(99, Math.round(est))));
      }
    } catch {
      const base = selectedStudent ? selectedStudent.risk : 55;
      const curAtt = parseFloat(selectedStudent?.attendance) || 85;
      const curQuiz = parseFloat(selectedStudent?.quiz) || 7.0;
      const curMiss = selectedStudent?.missing !== undefined ? selectedStudent.missing : 1;
      const deltaAtt = (att - curAtt) * 0.8;
      const deltaQuiz = (qz - curQuiz) * 5.5;
      const deltaMiss = (curMiss - miss) * 16.0;
      const est = base - deltaAtt - deltaQuiz - deltaMiss;
      setSimulatedRisk(Math.max(12, Math.min(99, Math.round(est))));
    } finally {
      setSimulating(false);
    }
  };

  // Áp dụng các kịch bản mẫu nhanh
  const applyPresetScenario = (type) => {
    if (!selectedStudent) return;
    if (type === 'min_pass') {
      // Kịch bản vừa đủ qua môn: chuyên cần 75%, bù 2 bài nợ, quiz 6.0
      setWhatIfAttendance(75);
      setWhatIfQuiz(6.0);
      setWhatIfMissing(1);
      handleSimulate(75, 6.0, 1);
    } else if (type === 'positive') {
      // Kịch bản tích cực: chuyên cần 90%, nộp đủ bài tập, quiz 8.0
      setWhatIfAttendance(90);
      setWhatIfQuiz(8.0);
      setWhatIfMissing(0);
      handleSimulate(90, 8.0, 0);
    } else {
      // Reset về ban đầu
      const origAtt = parseFloat(selectedStudent.attendance) || 65;
      const origQuiz = parseFloat(selectedStudent.quiz) || 4.2;
      const origMiss = selectedStudent.missing || 3;
      setWhatIfAttendance(origAtt);
      setWhatIfQuiz(origQuiz);
      setWhatIfMissing(origMiss);
      setSimulatedRisk(selectedStudent.risk);
    }
  };

  const handleAddLog = async (e) => {
    e.preventDefault();
    if (!newLog.note.trim() || !newLog.studentId) return;

    setSubmittingLog(true);
    setLogSuccessMessage('');
    try {
      const payload = {
        studentId: newLog.studentId,
        courseId: selectedCourse,
        lecturerUsername: teacherUsername,
        contactType: newLog.type,
        notes: newLog.note.trim(),
        status: 'Đang theo dõi'
      };

      await createAdvisingLog(payload);

      // Refresh list
      const refreshed = await fetchAdvisingLogs();
      if (refreshed.logs) {
        setAdvisingLogs(refreshed.logs.map(l => ({
          id: l.logId,
          studentId: l.studentId,
          studentName: l.studentName || l.studentId,
          date: new Date(l.createdAt).toLocaleDateString('vi-VN'),
          type: l.contactType,
          note: l.notes,
          status: l.status
        })));
      }

      setLogSuccessMessage('✓ Đã lưu thành công buổi tư vấn vào cơ sở dữ liệu!');
      setNewLog({ studentId: students[0]?.id || '', type: 'Gặp trực tiếp', note: '' });
      setTimeout(() => setLogSuccessMessage(''), 4000);
    } catch (err) {
      alert(err.message || 'Không thể lưu nhật ký tư vấn!');
    } finally {
      setSubmittingLog(false);
    }
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = students.filter(s => {
      const matchSearch = !q ||
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.courseId && s.courseId.toLowerCase().includes(q)) ||
        (s.class && s.class.toLowerCase().includes(q));

      if (!matchSearch) return false;
      if (riskFilter === 'danger') return s.level === 'danger';
      if (riskFilter === 'warning') return s.level === 'warning';
      if (riskFilter === 'safe') return s.level === 'safe';
      return true;
    });

    return list.slice().sort((a, b) => {
      if (sortBy === 'risk-desc') return b.risk - a.risk;
      if (sortBy === 'risk-asc') return a.risk - b.risk;
      if (sortBy === 'score-asc') return a.midterm - b.midterm;
      if (sortBy === 'score-desc') return b.midterm - a.midterm;
      if (sortBy === 'attendance-asc') return a.attendanceRate - b.attendanceRate;
      if (sortBy === 'attendance-desc') return b.attendanceRate - a.attendanceRate;
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name, 'vi');
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name, 'vi');
      if (sortBy === 'id-asc') return a.id.localeCompare(b.id);
      if (sortBy === 'course-asc') return (a.courseId || '').localeCompare(b.courseId || '');
      return b.risk - a.risk;
    });
  }, [students, searchQuery, riskFilter, sortBy]);

  const selectedCourseObj = courses.find(c => c.courseId === selectedCourse);

  return (
    <div className="flex flex-col w-full pb-16">
      {/* 3.1 TAB: DASHBOARD GIẢNG VIÊN */}
      {activeTab === 'dashboard' && (
        <div className="flex flex-col w-full space-y-6">
          {/* Header Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed uppercase tracking-wider">
                  Kỳ 2 • 2024-2025
                </span>
                <span className="text-[12px] text-outline">Đồng bộ Hệ thống: Vừa xong</span>
              </div>
              <h1 className="text-[24px] font-bold text-primary mt-1">
                {selectedCourse === 'all' ? 'Tổng quan giám sát toàn diện & Rủi ro học vụ' : 'Tổng quan giám sát học phần & Rủi ro học vụ'}
              </h1>
              <p className="text-[13px] text-on-surface-variant">
                Giảng viên: <strong className="text-on-surface">{user?.fullName || 'TS. Trần Đức Minh'}</strong> • {
                  selectedCourse === 'all' ? (
                    <span>Tổng hợp: <strong className="text-secondary font-bold">Tất cả {courses.length} học phần phụ trách</strong></span>
                  ) : (
                    <span>Lớp học phần: <strong>{selectedCourseObj ? `${selectedCourseObj.courseId} - ${selectedCourseObj.courseName}` : selectedCourse}</strong></span>
                  )
                }
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-outline uppercase tracking-wider mb-1">Môn học</span>
                <select 
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="px-4 py-2.5 rounded-xl bg-surface-container-low text-[13px] font-bold text-primary border-none cursor-pointer focus:outline-none shadow-sm"
                >
                  <option value="all">🌐 Tất cả các môn ({courses.length} môn)</option>
                  {courses.length > 0 ? (
                    courses.map(c => (
                      <option key={c.courseId} value={c.courseId}>
                        {c.courseId} — {c.courseName}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="IT3011">IT3011 — Cấu trúc dữ liệu & Giải thuật</option>
                      <option value="IT3020">IT3020 — Toán rời rạc & Đồ thị</option>
                      <option value="IT2030">IT2030 — Lập trình hướng đối tượng</option>
                    </>
                  )}
                </select>
              </div>

              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-outline uppercase tracking-wider mb-1">Lớp học phần</span>
                <select 
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="px-4 py-2.5 rounded-xl bg-surface-container-low text-[13px] font-bold text-secondary border-none cursor-pointer focus:outline-none shadow-sm"
                >
                  <option value="all">Tất cả các lớp</option>
                  {availableClasses.map(cls => (
                    <option key={cls.classCode || cls.classId} value={cls.classCode}>
                      Lớp {cls.classCode} ({cls.className})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-surface-container-lowest rounded-2xl shadow-sm border-t-4 border-error flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Nguy cơ rớt cao</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-[28px] font-bold text-error font-mono">{distribution.high}</span>
                    <span className="text-[12px] text-outline">SV ({distribution.highPct}%)</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-error-container text-on-error-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">warning</span>
                </div>
              </div>
              <div className="mt-4 pt-2 border-t border-surface-container flex items-center justify-between text-[11px] text-error font-semibold">
                <span>Cần can thiệp gấp</span>
                <span>Báo động đỏ</span>
              </div>
            </div>

            <div className="p-5 bg-surface-container-lowest rounded-2xl shadow-sm border-t-4 border-amber-500 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Nguy cơ trung bình</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-[28px] font-bold text-amber-600 font-mono">{distribution.medium}</span>
                    <span className="text-[12px] text-outline">SV ({distribution.medPct}%)</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">notification_important</span>
                </div>
              </div>
              <div className="mt-4 pt-2 border-t border-surface-container flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>Khuyến nghị theo dõi</span>
                <span className="text-primary font-semibold">Tập trung Quiz</span>
              </div>
            </div>

            <div className="p-5 bg-surface-container-lowest rounded-2xl shadow-sm border-t-4 border-emerald-500 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Vùng an toàn</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-[28px] font-bold text-emerald-600 font-mono">{distribution.low}</span>
                    <span className="text-[12px] text-outline">SV ({distribution.lowPct}%)</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">check_circle</span>
                </div>
              </div>
              <div className="mt-4 pt-2 border-t border-surface-container flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>Tiến độ ổn định</span>
                <span className="text-emerald-700 font-semibold">Tự học tốt</span>
              </div>
            </div>

            <div className="p-5 bg-surface-container-lowest rounded-2xl shadow-sm border-t-4 border-primary flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Tổng số sinh viên</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-[28px] font-bold text-primary font-mono">{students.length}</span>
                    <span className="text-[12px] text-outline">Đã nạp</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-surface-container-high text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">groups</span>
                </div>
              </div>
              <div className="mt-4 pt-2 border-t border-surface-container flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>{selectedCourse === 'all' ? 'Phạm vi giám sát' : 'Học phần hiện tại'}</span>
                <span className="text-secondary font-semibold">
                  {selectedCourse === 'all' ? `Tổng hợp ${courses.length} môn` : selectedCourse}
                </span>
              </div>
            </div>
          </div>

          {/* Charts & Urgent Students Overview */}
          <div className="grid grid-cols-12 gap-6 items-start">
            {/* Left 7 cols: Score distribution */}
            <div className="col-span-12 lg:col-span-7 bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-bold text-primary">Phân bố nguy cơ học vụ (AI Inference)</h3>
                  <p className="text-[12px] text-outline mt-0.5">Mô hình XGBoost phân tích dữ liệu thực tế thời gian thực</p>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                  {students.length} Sinh viên
                </span>
              </div>

              {/* Visual Distribution Bars */}
              <div className="space-y-3 pt-3">
                <div>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="font-semibold text-error">Nguy cơ cao (Báo động đỏ) — {distribution.high} SV</span>
                    <span className="font-bold text-error font-mono">{distribution.highPct}%</span>
                  </div>
                  <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden">
                    <div className="bg-error h-full rounded-full transition-all duration-700" style={{ width: `${distribution.highPct}%` }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="font-semibold text-amber-700">Nguy cơ trung bình (Cần lưu ý) — {distribution.medium} SV</span>
                    <span className="font-bold text-amber-600 font-mono">{distribution.medPct}%</span>
                  </div>
                  <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full transition-all duration-700" style={{ width: `${distribution.medPct}%` }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="font-semibold text-emerald-700">Vùng an toàn — {distribution.low} SV</span>
                    <span className="font-bold text-emerald-600 font-mono">{distribution.lowPct}%</span>
                  </div>
                  <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full transition-all duration-700" style={{ width: `${distribution.lowPct}%` }}></div>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-surface-container text-[12px]">
                <button 
                  onClick={() => onTabChange('students')}
                  className="text-secondary font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">groups</span>
                  <span>Mở danh sách chi tiết sinh viên lớp</span>
                </button>
              </div>
            </div>

            {/* Right 5 cols: Top Urgent Students */}
            <div className="col-span-12 lg:col-span-5 bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-bold text-primary flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-error">emergency</span>
                  <span>Sinh viên báo động đỏ tuần này</span>
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-error-container text-on-error-container">
                  Cần can thiệp
                </span>
              </div>

              <div className="space-y-3">
                {students.filter(s => s.level === 'danger').sort((a, b) => b.risk - a.risk).slice(0, 4).map(st => (
                  <div 
                    key={st.enrollmentId || `${st.id}-${st.courseId}`}
                    onClick={() => { setSelectedStudent(st); onTabChange('analysis'); }}
                    className="p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-all flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-error text-on-error flex items-center justify-center font-bold text-[12px]">
                        {st.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-[13px] font-bold text-on-surface">{st.name}</div>
                        <div className="text-[11px] text-outline font-mono">{st.id} • {st.class}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-[11px] font-bold">
                        {st.risk}% rủi ro
                      </span>
                      <div className="text-[11px] text-outline mt-0.5">CC: {st.attendance}</div>
                    </div>
                  </div>
                ))}

                {students.filter(s => s.level === 'danger').length === 0 && (
                  <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-[13px] text-center font-semibold">
                    🎉 Không có sinh viên nào trong vùng nguy cơ cao ở môn này!
                  </div>
                )}
              </div>

              <button 
                onClick={() => onTabChange('students')}
                className="w-full py-2 rounded-xl bg-surface-container text-primary font-semibold text-[13px] hover:bg-surface-container-high transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Xem Tất Cả {students.length} Sinh Viên</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3.2 TAB: QUẢN LÝ DANH SÁCH SINH VIÊN */}
      {activeTab === 'students' && (
        <div className="flex flex-col w-full space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
            <div>
              <h2 className="text-[20px] font-bold text-primary">
                {selectedCourse === 'all' ? `Danh sách sinh viên tất cả ${courses.length} học phần phụ trách` : `Danh sách sinh viên lớp ${selectedCourse}`}
              </h2>
              <p className="text-[12px] text-outline mt-0.5">Tìm kiếm, lọc nguy cơ AI và điều hướng phân tích can thiệp</p>
            </div>
            
            {/* Search Input & Excel Export */}
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative w-full md:w-72">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">search</span>
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo MSSV, Họ tên..."
                  className="w-full h-10 pl-10 pr-4 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <a
                href={downloadTeacherRiskExcelUrl(teacherUsername, selectedCourse, selectedClass)}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
                title="Xuất bảng điểm và nguy cơ học vụ ra tệp Excel (.xlsx)"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                <span>Xuất Excel</span>
              </a>
            </div>
          </div>

          {/* Filter Pills & Sorting Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[12px] text-on-surface-variant font-semibold mr-1">Mức nguy cơ:</span>
              <button 
                type="button"
                onClick={() => setRiskFilter('all')}
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${riskFilter === 'all' ? 'bg-primary text-on-primary font-bold shadow-xs' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}`}
              >
                Tất cả ({students.length})
              </button>
              <button 
                type="button"
                onClick={() => setRiskFilter('danger')}
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${riskFilter === 'danger' ? 'bg-error text-on-error font-bold shadow-xs' : 'bg-surface-container text-error hover:bg-surface-container-high'}`}
              >
                <span className="w-2 h-2 rounded-full bg-error"></span>
                Nguy cơ cao ({students.filter(s => s.level === 'danger').length})
              </button>
              <button 
                type="button"
                onClick={() => setRiskFilter('warning')}
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${riskFilter === 'warning' ? 'bg-amber-600 text-white font-bold shadow-xs' : 'bg-surface-container text-amber-700 hover:bg-surface-container-high'}`}
              >
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                Nguy cơ TB ({students.filter(s => s.level === 'warning').length})
              </button>
              <button 
                type="button"
                onClick={() => setRiskFilter('safe')}
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${riskFilter === 'safe' ? 'bg-emerald-600 text-white font-bold shadow-xs' : 'bg-surface-container text-emerald-700 hover:bg-surface-container-high'}`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                An toàn ({students.filter(s => s.level === 'safe').length})
              </button>
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-on-surface-variant font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-outline">sort</span>
                <span>Sắp xếp theo:</span>
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-surface-container-low text-[12px] font-bold text-on-surface border border-surface-container focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer shadow-xs"
              >
                <option value="risk-desc">🚨 Mức nguy cơ cao nhất (Mặc định)</option>
                <option value="risk-asc">🛡️ Mức nguy cơ thấp nhất (An toàn)</option>
                <option value="score-asc">📉 Điểm QT thấp nhất</option>
                <option value="score-desc">📈 Điểm QT cao nhất</option>
                <option value="attendance-asc">⏳ Tỷ lệ chuyên cần thấp nhất</option>
                <option value="name-asc">👤 Họ tên sinh viên (A → Z)</option>
                <option value="name-desc">👤 Họ tên sinh viên (Z → A)</option>
                <option value="id-asc">🔤 Mã sinh viên (Tăng dần)</option>
                {selectedCourse === 'all' && <option value="course-asc">📚 Mã học phần (A → Z)</option>}
              </select>
            </div>
          </div>

          {/* Student Table */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm overflow-hidden border border-surface-container/60">
            {loadingStudents ? (
              <div className="p-8 text-center text-outline">
                <span className="material-symbols-outlined text-[32px] animate-spin text-primary">sync</span>
                <p className="mt-2 text-[13px]">Đang tải dữ liệu và chạy phân tích AI...</p>
              </div>
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-surface-container-low text-on-surface-variant text-[11px] uppercase tracking-wider font-bold select-none">
                      <th 
                        onClick={() => setSortBy(prev => prev === 'name-asc' ? 'name-desc' : 'name-asc')}
                        className="py-3 px-4 cursor-pointer hover:text-primary transition-colors"
                        title="Nhấn để đổi chiều sắp xếp theo Họ tên"
                      >
                        <div className="flex items-center gap-1">
                          <span>Sinh viên</span>
                          {sortBy.startsWith('name') && (
                            <span className="material-symbols-outlined text-[14px] text-primary">
                              {sortBy === 'name-asc' ? 'arrow_upward' : 'arrow_downward'}
                            </span>
                          )}
                        </div>
                      </th>
                      {selectedCourse === 'all' && (
                        <th 
                          onClick={() => setSortBy('course-asc')}
                          className="py-3 px-4 cursor-pointer hover:text-primary transition-colors"
                          title="Sắp xếp theo mã môn học"
                        >
                          <div className="flex items-center gap-1">
                            <span>Học phần</span>
                            {sortBy === 'course-asc' && (
                              <span className="material-symbols-outlined text-[14px] text-primary">arrow_upward</span>
                            )}
                          </div>
                        </th>
                      )}
                      <th 
                        onClick={() => setSortBy(prev => prev === 'risk-desc' ? 'risk-asc' : 'risk-desc')}
                        className="py-3 px-4 cursor-pointer hover:text-primary transition-colors"
                        title="Nhấn để đổi chiều sắp xếp theo Nguy cơ AI"
                      >
                        <div className="flex items-center gap-1">
                          <span>Mức nguy cơ (AI)</span>
                          {sortBy.startsWith('risk') && (
                            <span className="material-symbols-outlined text-[14px] text-primary">
                              {sortBy === 'risk-desc' ? 'arrow_downward' : 'arrow_upward'}
                            </span>
                          )}
                        </div>
                      </th>
                      <th 
                        onClick={() => setSortBy(prev => prev === 'score-asc' ? 'score-desc' : 'score-asc')}
                        className="py-3 px-4 text-center cursor-pointer hover:text-primary transition-colors"
                        title="Nhấn để đổi chiều sắp xếp theo Điểm QT"
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span>Điểm QT</span>
                          {sortBy.startsWith('score') && (
                            <span className="material-symbols-outlined text-[14px] text-primary">
                              {sortBy === 'score-asc' ? 'arrow_upward' : 'arrow_downward'}
                            </span>
                          )}
                        </div>
                      </th>
                      <th 
                        onClick={() => setSortBy(prev => prev === 'attendance-asc' ? 'attendance-desc' : 'attendance-asc')}
                        className="py-3 px-4 cursor-pointer hover:text-primary transition-colors"
                        title="Nhấn để đổi chiều sắp xếp theo Chuyên cần"
                      >
                        <div className="flex items-center gap-1">
                          <span>Chuyên cần</span>
                          {sortBy.startsWith('attendance') && (
                            <span className="material-symbols-outlined text-[14px] text-primary">
                              {sortBy === 'attendance-asc' ? 'arrow_upward' : 'arrow_downward'}
                            </span>
                          )}
                        </div>
                      </th>
                      <th className="py-3 px-4">Quiz LMS</th>
                      <th className="py-3 px-4">Yếu tố ảnh hưởng chính</th>
                      <th className="py-3 px-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container">
                    {filteredStudents.length > 0 ? (
                      filteredStudents.map((st, index) => (
                        <tr 
                          key={st.enrollmentId ? `enr-${st.enrollmentId}` : `${st.id}-${st.courseId || selectedCourse}-${st.classCode || index}`} 
                          className="hover:bg-surface-container-low/40 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-on-surface">{st.name}</div>
                            <div className="text-[11px] text-outline font-mono">{st.id} • {st.class}</div>
                          </td>
                          {selectedCourse === 'all' && (
                            <td className="py-3.5 px-4 font-semibold text-[12px] text-primary">
                              <span className="px-2 py-0.5 rounded bg-primary-fixed text-primary text-[11px] font-bold">
                                {st.courseId}
                              </span>
                              <div className="text-[11px] text-outline font-normal truncate max-w-[140px] mt-0.5">
                                {st.courseName}
                              </div>
                            </td>
                          )}
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              st.level === 'danger' ? 'bg-error-container text-on-error-container' :
                              st.level === 'warning' ? 'bg-amber-100 text-amber-800' :
                              'bg-emerald-100 text-emerald-800'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${st.level === 'danger' ? 'bg-error' : st.level === 'warning' ? 'bg-amber-600' : 'bg-emerald-600'}`}></span>
                              {st.risk}% Nguy cơ
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold font-mono text-[14px]">
                            {st.midterm}
                          </td>
                          <td className="py-3.5 px-4 font-semibold">
                            {st.attendance}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold">
                            {st.quiz} / 10
                          </td>
                          <td className="py-3.5 px-4 text-on-surface-variant text-[12px]">
                            {st.mainFactor}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button 
                              type="button"
                              onClick={() => { 
                                setSelectedStudent(st); 
                                if (st.courseId) setSelectedCourse(st.courseId);
                                onTabChange('analysis'); 
                              }}
                              className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[12px] font-semibold hover:bg-primary-container transition-all cursor-pointer shadow-xs"
                            >
                              Phân tích & What-If
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={selectedCourse === 'all' ? 8 : 7} className="py-12 text-center text-outline">
                          <span className="material-symbols-outlined text-[36px] text-outline/50 mb-1">search_off</span>
                          <p className="text-[13px] font-semibold">Không tìm thấy sinh viên nào phù hợp với bộ lọc hiện tại.</p>
                          <p className="text-[12px] text-outline/80 mt-1">Hãy thử xóa từ khóa tìm kiếm hoặc chọn bộ lọc &quot;Tất cả&quot;.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3.3 TAB: PHÂN TÍCH CHUYÊN SÂU & MÔ PHỎNG WHAT-IF */}
      {activeTab === 'analysis' && selectedStudent && (
        <div className="flex flex-col w-full space-y-6">
          {/* Header Context for Selected Student */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center font-bold text-[18px]">
                {selectedStudent.name.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[20px] font-bold text-primary">{selectedStudent.name}</h2>
                  <span className="px-2 py-0.5 rounded bg-surface-container font-mono text-[11px] font-bold text-on-surface-variant">
                    {selectedStudent.id}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-surface-container text-[11px] text-outline">
                    Lớp {selectedStudent.class}
                  </span>
                </div>
                <p className="text-[12px] text-on-surface-variant mt-0.5">
                  Email: {selectedStudent.email} • Môn học: <strong>{selectedCourse} - {selectedCourseObj?.courseName}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => {
                  setNewLog(prev => ({ ...prev, studentId: selectedStudent.id }));
                  onTabChange('advising');
                }}
                className="px-4 py-2 rounded-xl bg-secondary text-on-secondary font-semibold text-[13px] hover:opacity-95 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <span className="material-symbols-outlined text-[16px]">edit_note</span>
                <span>Ghi Sổ Tư Vấn</span>
              </button>
              <button 
                onClick={() => onTabChange('students')}
                className="px-3 py-2 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high text-[12px] font-semibold transition-all cursor-pointer"
              >
                Quay lại DS
              </button>
            </div>
          </div>

          {/* WHAT-IF SIMULATOR CARD */}
          <div className="bg-gradient-to-br from-surface-container-lowest via-surface-container-low to-surface-container-lowest p-6 rounded-2xl shadow-sm border border-secondary/20 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-bold text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-[22px] text-secondary">tune</span>
                  <span>Mô phỏng can thiệp What-If (Realtime AI Simulator)</span>
                </h3>
                <p className="text-[12px] text-outline mt-0.5">
                  Điều chỉnh giả định các chỉ số hành vi học tập để dự đoán ngay xác suất rủi ro qua mô hình AI
                </p>
              </div>
              
              {/* Presets Button Group */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-outline font-semibold mr-1">Kịch bản nhanh:</span>
                <button 
                  type="button"
                  onClick={() => applyPresetScenario('min_pass')}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100 text-amber-900 hover:bg-amber-200 transition-all cursor-pointer shadow-xs"
                >
                  ⚡ Vừa đủ qua môn (75%)
                </button>
                <button 
                  type="button"
                  onClick={() => applyPresetScenario('positive')}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-900 hover:bg-emerald-200 transition-all cursor-pointer shadow-xs"
                >
                  🌟 Tích cực (Khá/Giỏi)
                </button>
                <button 
                  type="button"
                  onClick={() => applyPresetScenario('reset')}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-surface-container text-on-surface hover:bg-surface-container-high transition-all cursor-pointer"
                  title="Đặt lại mức hiện tại"
                >
                  ↺ Đặt lại
                </button>
              </div>
            </div>

            {/* Sliders Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm space-y-2 border border-surface-container">
                <div className="flex justify-between text-[13px] font-semibold">
                  <span>Tỷ lệ chuyên cần giả định:</span>
                  <span className="text-primary font-bold font-mono">{whatIfAttendance}%</span>
                </div>
                <input 
                  type="range"
                  min="50"
                  max="100"
                  value={whatIfAttendance}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setWhatIfAttendance(val);
                    handleSimulate(val, whatIfQuiz, whatIfMissing);
                  }}
                  className="w-full accent-primary cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-outline">
                  <span>Mức hiện tại: <strong>{selectedStudent.attendance}</strong></span>
                  <span>
                    {whatIfAttendance > parseFloat(selectedStudent.attendance) ? (
                      <span className="text-emerald-600 font-bold">+{whatIfAttendance - parseFloat(selectedStudent.attendance)}% (Tăng)</span>
                    ) : whatIfAttendance < parseFloat(selectedStudent.attendance) ? (
                      <span className="text-error font-bold">-{parseFloat(selectedStudent.attendance) - whatIfAttendance}% (Vắng thêm)</span>
                    ) : (
                      <span className="text-outline">Giữ nguyên</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm space-y-2 border border-surface-container">
                <div className="flex justify-between text-[13px] font-semibold">
                  <span>Điểm Quiz ôn tập thêm:</span>
                  <span className="text-secondary font-bold font-mono">{whatIfQuiz} / 10</span>
                </div>
                <input 
                  type="range"
                  min="3.0"
                  max="10.0"
                  step="0.5"
                  value={whatIfQuiz}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setWhatIfQuiz(val);
                    handleSimulate(whatIfAttendance, val, whatIfMissing);
                  }}
                  className="w-full accent-secondary cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-outline">
                  <span>Mức hiện tại: <strong>{selectedStudent.quiz} / 10</strong></span>
                  <span>
                    {whatIfQuiz > parseFloat(selectedStudent.quiz) ? (
                      <span className="text-emerald-600 font-bold">+{(whatIfQuiz - parseFloat(selectedStudent.quiz)).toFixed(1)}đ (Tăng)</span>
                    ) : whatIfQuiz < parseFloat(selectedStudent.quiz) ? (
                      <span className="text-error font-bold">-{(parseFloat(selectedStudent.quiz) - whatIfQuiz).toFixed(1)}đ (Giảm)</span>
                    ) : (
                      <span className="text-outline">Giữ nguyên</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm space-y-2 border border-surface-container">
                <div className="flex justify-between text-[13px] font-semibold">
                  <span>Số bài tập nợ chưa nộp:</span>
                  <span className={`font-bold font-mono ${whatIfMissing === 0 ? 'text-emerald-600' : whatIfMissing >= 2 ? 'text-error' : 'text-amber-600'}`}>
                    {whatIfMissing === 0 ? '✓ Đã nộp đủ 0 bài nợ' : `${whatIfMissing} bài nợ`}
                  </span>
                </div>
                <input 
                  type="range"
                  min="0"
                  max="3"
                  value={whatIfMissing}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setWhatIfMissing(val);
                    handleSimulate(whatIfAttendance, whatIfQuiz, val);
                  }}
                  className="w-full accent-error cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-outline">
                  <span>Mức hiện tại: <strong>{selectedStudent.missing} bài thiếu</strong></span>
                  <span>
                    {whatIfMissing < selectedStudent.missing ? (
                      <span className="text-emerald-600 font-bold">✓ Bù {selectedStudent.missing - whatIfMissing} bài (Giảm nợ)</span>
                    ) : whatIfMissing > selectedStudent.missing ? (
                      <span className="text-error font-bold">⚠️ Tăng thêm {whatIfMissing - selectedStudent.missing} bài nợ</span>
                    ) : (
                      <span className="text-outline">Giữ nguyên</span>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Simulation Result Comparison */}
            <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 border border-surface-container">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[11px] text-outline font-bold uppercase">Nguy cơ hiện tại</span>
                  <div className="text-[28px] font-bold text-error font-mono">{selectedStudent.risk}%</div>
                </div>

                <div className="flex flex-col items-center">
                  <span className={`material-symbols-outlined text-[24px] ${selectedStudent.risk > simulatedRisk ? 'text-emerald-600' : selectedStudent.risk < simulatedRisk ? 'text-error' : 'text-outline'}`}>
                    {selectedStudent.risk > simulatedRisk ? 'trending_down' : selectedStudent.risk < simulatedRisk ? 'trending_up' : 'trending_flat'}
                  </span>
                  {selectedStudent.risk > simulatedRisk && (
                    <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full mt-0.5">
                      Giảm {selectedStudent.risk - simulatedRisk}%
                    </span>
                  )}
                  {selectedStudent.risk < simulatedRisk && (
                    <span className="text-[11px] font-bold text-error bg-error-container px-2 py-0.5 rounded-full mt-0.5">
                      Tăng +{simulatedRisk - selectedStudent.risk}%
                    </span>
                  )}
                  {selectedStudent.risk === simulatedRisk && (
                    <span className="text-[11px] font-medium text-outline px-2 py-0.5 mt-0.5">
                      Không đổi
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-[11px] text-secondary font-bold uppercase">Dự đoán sau can thiệp</span>
                  <div className="text-[28px] font-bold font-mono flex items-center gap-2">
                    <span className={simulatedRisk < 35 ? "text-emerald-600" : simulatedRisk < 65 ? "text-amber-600" : "text-error"}>
                      {simulatedRisk}%
                    </span>
                    {simulating && <span className="text-[11px] text-secondary animate-pulse">Đang tính...</span>}
                  </div>
                </div>
              </div>

              {/* Action buttons & feedback */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full md:w-auto justify-end">
                <div className="text-[12px] text-on-surface-variant max-w-xs">
                  {simulatedRisk > selectedStudent.risk ? (
                    <span className="text-error font-bold flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[18px]">emergency</span>
                      Cảnh báo: Rủi ro tăng mạnh do chỉ số học tập sa sút!
                    </span>
                  ) : simulatedRisk < 35 ? (
                    <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[18px]">check_circle</span>
                      Kịch bản rất tốt! Sinh viên chuyển về diện An toàn.
                    </span>
                  ) : simulatedRisk < 65 ? (
                    <span className="text-amber-700 font-bold flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[18px]">trending_down</span>
                      Chuyển sang Nguy cơ Trung bình. Cần duy trì nhịp độ.
                    </span>
                  ) : (
                    <span className="text-error font-bold flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[18px]">warning</span>
                      Vẫn ở vùng nguy cơ cao. Cần kéo chuyên cần &gt; 80% và bù hết bài tập.
                    </span>
                  )}
                </div>

                <button 
                  type="button"
                  onClick={() => {
                    setNewLog(prev => ({
                      ...prev,
                      studentId: selectedStudent.id,
                      note: `[Kịch bản can thiệp What-If]: Đặt mục tiêu nâng Chuyên cần lên ${whatIfAttendance}%, bù bài tập thiếu (còn ${whatIfMissing} bài), Quiz đạt ${whatIfQuiz}đ để giảm rủi ro từ ${selectedStudent.risk}% xuống ${simulatedRisk}%.`
                    }));
                    onTabChange('advising');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold hover:bg-primary-container transition-all cursor-pointer shadow-xs flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[16px]">bookmark_add</span>
                  <span>Lưu vào Sổ tư vấn</span>
                </button>
              </div>
            </div>
          </div>

          {/* SECTION 2: SHAP XAI DECOMPOSITION & CURRENT PERFORMANCE SUMMARY */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 cols: SHAP Explainability Breakdown */}
            <div className="col-span-12 lg:col-span-7 bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-surface-container space-y-4">
              <div className="flex items-center justify-between border-b border-surface-container pb-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[22px]">psychology</span>
                  <h3 className="text-[16px] font-bold text-primary">Phân rã nguyên nhân AI (XAI / SHAP Values)</h3>
                </div>
                <span className="text-[11px] font-semibold text-outline">XGBoost Feature Attribution</span>
              </div>

              <div className="space-y-3">
                {/* Factor 1: Missing Assignments */}
                <div className="p-3.5 rounded-xl bg-error-container/30 border border-error/20 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-on-surface flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-error text-[18px]">assignment_late</span>
                      Số lượng bài kiểm tra / bài tập chưa nộp
                    </span>
                    <span className="text-[12px] font-bold text-error bg-error/10 px-2 py-0.5 rounded-full">+35% Rủi ro</span>
                  </div>
                  <div className="w-full bg-surface-container h-1.5 rounded-full overflow-hidden">
                    <div className="bg-error h-full rounded-full" style={{ width: '85%' }}></div>
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    Mới hoàn thành 1/4 bài kiểm tra. Thiếu các cột điểm đánh giá quá trình quan trọng.
                  </p>
                </div>

                {/* Factor 2: Attendance & LMS Days */}
                <div className="p-3.5 rounded-xl bg-error-container/20 border border-error/20 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-on-surface flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-error text-[18px]">event_busy</span>
                      Tỷ lệ chuyên cần & Tương tác LMS
                    </span>
                    <span className="text-[12px] font-bold text-error bg-error/10 px-2 py-0.5 rounded-full">+28% Rủi ro</span>
                  </div>
                  <div className="w-full bg-surface-container h-1.5 rounded-full overflow-hidden">
                    <div className="bg-error h-full rounded-full" style={{ width: '70%' }}></div>
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    Chuyên cần chỉ đạt {selectedStudent.attendance} (vắng 3 buổi), thời gian hoạt động trực tuyến dưới 10 ngày.
                  </p>
                </div>

                {/* Factor 3: Quiz Score */}
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-on-surface flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-amber-700 text-[18px]">speed</span>
                      Điểm trung bình các bài Quiz & Thực hành
                    </span>
                    <span className="text-[12px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">+18% Rủi ro</span>
                  </div>
                  <div className="w-full bg-surface-container h-1.5 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full" style={{ width: '55%' }}></div>
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    Điểm số hiện tại ở mức {selectedStudent.quiz}/10, chưa đủ an toàn cho kỳ thi kết thúc học phần.
                  </p>
                </div>
              </div>
            </div>

            {/* Right 5 cols: Current Performance Gradebook */}
            <div className="col-span-12 lg:col-span-5 bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-surface-container space-y-4">
              <div className="flex items-center justify-between border-b border-surface-container pb-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary text-[22px]">bar_chart</span>
                  <h3 className="text-[16px] font-bold text-primary">Hồ sơ học tập thực tế</h3>
                </div>
                <span className="text-[11px] font-semibold text-secondary font-mono">{selectedCourse}</span>
              </div>

              <div className="divide-y divide-surface-container text-[13px]">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-on-surface-variant">Tỷ lệ chuyên cần trên lớp:</span>
                  <span className="font-bold font-mono text-error">{selectedStudent.attendance}</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-on-surface-variant">Điểm Quiz trung bình:</span>
                  <span className="font-bold font-mono text-amber-700">{selectedStudent.quiz} / 10</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-on-surface-variant">Số bài tập nợ chưa nộp:</span>
                  <span className="font-bold font-mono text-error">{selectedStudent.missing} bài</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-on-surface-variant">Số ngày hoạt động LMS:</span>
                  <span className="font-bold font-mono text-primary">{selectedStudent.lmsDays || 12} ngày</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-on-surface-variant">Trạng thái rủi ro AI:</span>
                  <span className="font-bold text-error uppercase text-[11px] px-2 py-0.5 rounded bg-error-container">
                    {selectedStudent.status || 'NGUY CƠ CAO'}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-surface-container-low rounded-xl text-[11px] text-outline flex items-start gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-secondary flex-shrink-0">info</span>
                <span>Dữ liệu được cập nhật tự động từ hệ thống LMS và phòng máy thực hành lúc 08:00 sáng nay.</span>
              </div>
            </div>
          </div>

          {/* CARD: TIẾN ĐỘ THỰC HIỆN LỘ TRÌNH PHỤC HỒI CỦA SINH VIÊN (LIVE TASK TRACKING) */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-surface-container space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-container pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-secondary-fixed/40 text-secondary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[26px]">checklist_rtl</span>
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-[17px] font-bold text-primary">Tiến độ Lộ trình Phục hồi Học tập của Sinh viên</h3>
                    {studentPlan && (
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        studentPlan.progressPercent === 100 
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                          : studentPlan.progressPercent >= 50 
                          ? 'bg-amber-100 text-amber-800' 
                          : 'bg-error-container text-error'
                      }`}>
                        {studentPlan.completedCount}/{studentPlan.totalTasks} nhiệm vụ ({studentPlan.progressPercent}%)
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-outline mt-0.5">
                    Đồng bộ thời gian thực từ cơ sở dữ liệu: Theo dõi các bài tập bù, quiz luyện tập và buổi phụ đạo mà {selectedStudent.name} đã hoàn thành
                  </p>
                </div>
              </div>

              {studentPlan?.tasks?.length > 0 && (
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-[11px] font-bold text-outline uppercase tracking-wider">Tiến độ hoàn thành</div>
                    <div className="text-[16px] font-bold font-mono text-primary">{studentPlan.progressPercent}%</div>
                  </div>
                  <div className="w-32 sm:w-40 bg-surface-container h-2.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        studentPlan.progressPercent === 100 ? 'bg-emerald-600' : 'bg-secondary'
                      }`} 
                      style={{ width: `${studentPlan.progressPercent}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Action Banner when Tasks are Completed */}
            {studentPlan && studentPlan.progressPercent === 100 && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-emerald-700 text-[24px]">verified</span>
                  <div>
                    <span className="text-[13px] font-bold text-emerald-900 block">
                      Sinh viên đã tích chọn hoàn tất 100% nhiệm vụ trong lộ trình!
                    </span>
                    <span className="text-[12px] text-emerald-700">
                      Sinh viên đã nộp bài Lab bù và hoàn thành bài Quiz. Giảng viên có thể kiểm tra bài nộp và cập nhật đánh giá vào Sổ tư vấn.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNewLog({
                      studentId: selectedStudent.id,
                      type: 'Đã hoàn thành lộ trình phục hồi',
                      note: `Sinh viên ${selectedStudent.name} (${selectedStudent.id}) đã hoàn thành 100% các nhiệm vụ học tập môn ${selectedCourse}. Giảng viên xác nhận tiến độ tích cực và sẵn sàng chấm điểm bài nộp bù.`
                    });
                    onTabChange('advising');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer shadow-xs"
                >
                  <span className="material-symbols-outlined text-[16px]">post_add</span>
                  <span>Ghi nhận vào Sổ tư vấn</span>
                </button>
              </div>
            )}

            {/* Danh sách tất cả học phần sinh viên tham gia -> chọn môn để xem nhiệm vụ của môn đó */}
            {studentPlan?.isMultiCourse && studentPlan?.courseSummaries?.length > 0 && (
              <div className="p-3.5 rounded-xl bg-surface-container-low/60 border border-surface-container space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-primary flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[17px]">menu_book</span>
                    <span>Chọn học phần sinh viên đang tham gia ({studentPlan.courseSummaries.length} môn):</span>
                  </span>
                  <select
                    value={planCourseFilter}
                    onChange={(e) => setPlanCourseFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-surface-container text-[12px] font-bold text-primary cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {studentPlan.courseSummaries.map(cs => (
                      <option key={cs.courseCode} value={cs.courseCode}>
                        {cs.courseCode} — {cs.courseName} ({cs.completedCount}/{cs.totalTasks} nhiệm vụ)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {studentPlan.courseSummaries.map(cs => {
                    const isSelected = planCourseFilter === cs.courseCode;
                    return (
                      <button
                        key={cs.courseCode}
                        type="button"
                        onClick={() => setPlanCourseFilter(cs.courseCode)}
                        className={`px-3 py-1.5 rounded-xl text-[12px] font-bold transition-all cursor-pointer border flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-primary text-on-primary border-primary shadow-xs'
                            : 'bg-surface-container-lowest text-on-surface-variant border-surface-container hover:bg-surface-container'
                        }`}
                      >
                        <span className="font-mono">{cs.courseCode}</span>
                        <span className="max-w-[160px] truncate font-medium opacity-90">{cs.courseName}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-surface-container text-primary'
                        }`}>
                          {cs.completedCount}/{cs.totalTasks}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tasks Grid */}
            {loadingPlan ? (
              <div className="py-8 text-center text-outline text-[13px]">
                <span className="material-symbols-outlined text-[24px] animate-spin text-primary">sync</span>
                <p className="mt-1">Đang tải dữ liệu tiến độ thực hiện từ CSDL...</p>
              </div>
            ) : (() => {
              const displayedTasks = studentPlan?.tasks
                ? (studentPlan.isMultiCourse
                    ? studentPlan.tasks.filter(t => t.courseCode === planCourseFilter)
                    : studentPlan.tasks)
                : [];
              if (displayedTasks.length === 0) {
                return (
                  <div className="py-6 text-center text-outline text-[13px] bg-surface-container-low/30 rounded-xl">
                    Chưa có lộ trình can thiệp nào được kích hoạt cho sinh viên này ở học phần {studentPlan?.isMultiCourse ? planCourseFilter : selectedCourse}.
                  </div>
                );
              }
              return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {displayedTasks.map((task) => (
                  <div 
                    key={task.id}
                    className={`p-3.5 rounded-xl border flex items-start gap-3 transition-all ${
                      task.completed 
                        ? 'bg-emerald-50/40 border-emerald-200' 
                        : 'bg-surface-container-low/40 border-surface-container'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      task.completed 
                        ? 'bg-emerald-600 text-white' 
                        : 'bg-surface-container text-outline'
                    }`}>
                      <span className="material-symbols-outlined text-[18px]">
                        {task.completed ? 'check_circle' : 'pending'}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {task.courseCode && (
                            <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-mono font-bold shrink-0">
                              {task.courseCode}
                            </span>
                          )}
                          <span className="text-[13px] font-bold truncate text-on-surface">
                            {task.title}
                          </span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          task.completed 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : task.priority === 'urgent'
                            ? 'bg-error-container text-error'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {task.completed ? '✓ Đã xong' : task.priority === 'urgent' ? 'Khẩn cấp' : 'Ưu tiên'}
                        </span>
                      </div>
                      <p className="text-[12px] text-on-surface-variant line-clamp-2">
                        {task.description}
                      </p>
                      <div className="flex items-center gap-3 text-[11px] text-outline pt-1">
                        <span>Hạn chót: {task.deadline}</span>
                        <span>•</span>
                        <span className="font-semibold text-secondary">{task.points}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* 3.4 TAB: THEO DÕI HỖ TRỢ HỌC TẬP (ADVISING LOGS) */}
      {activeTab === 'advising' && (
        <div className="flex flex-col w-full space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
            <div>
              <h2 className="text-[20px] font-bold text-primary">Sổ tay theo dõi hỗ trợ & Cố vấn học tập</h2>
              <p className="text-[12px] text-outline mt-0.5">Ghi chép các buổi tiếp xúc, kế hoạch can thiệp và theo dõi phản hồi sinh viên vào CSDL</p>
            </div>
            {logSuccessMessage && (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-[12px] font-bold animate-pulse">
                {logSuccessMessage}
              </span>
            )}
          </div>

          {/* Form Create New Log */}
          <form onSubmit={handleAddLog} className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-4">
            <h3 className="text-[16px] font-bold text-primary flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-secondary">edit_note</span>
              <span>Ghi nhận phiên hỗ trợ học tập mới</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1">Chọn sinh viên</label>
                <select 
                  value={newLog.studentId}
                  onChange={(e) => setNewLog({ ...newLog, studentId: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none"
                >
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.id}) — {s.class}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1">Hình thức can thiệp</label>
                <select 
                  value={newLog.type}
                  onChange={(e) => setNewLog({ ...newLog, type: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none"
                >
                  <option value="Gặp trực tiếp">Gặp trực tiếp (Văn phòng bộ môn)</option>
                  <option value="Email nhắc nhở">Email cảnh báo & đôn đốc</option>
                  <option value="Giới thiệu TA">Giới thiệu tham gia nhóm phụ đạo TA</option>
                  <option value="Gia hạn nộp bài">Gia hạn thời gian nộp bài bù</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-outline uppercase block mb-1">Nội dung trao đổi & Hướng giải quyết</label>
              <textarea 
                rows="3"
                value={newLog.note}
                onChange={(e) => setNewLog({ ...newLog, note: e.target.value })}
                placeholder="Nhập chi tiết nội dung trao đổi, khó khăn của sinh viên và hướng khắc phục..."
                className="w-full p-3 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none resize-none"
              ></textarea>
            </div>

            <div className="flex justify-end">
              <button 
                type="submit"
                disabled={submittingLog}
                className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-bold text-[13px] hover:bg-primary-container transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                {submittingLog ? 'Đang lưu vào CSDL...' : 'Lưu vào Sổ Cố Vấn'}
              </button>
            </div>
          </form>

          {/* Past Logs Table */}
          <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm space-y-4">
            <h3 className="text-[16px] font-bold text-primary">Lịch sử tư vấn & Can thiệp ({advisingLogs.length} bản ghi trong CSDL)</h3>
            
            {loadingLogs ? (
              <div className="p-4 text-center text-outline text-[13px]">Đang tải dữ liệu sổ tư vấn...</div>
            ) : (
              <div className="space-y-3">
                {advisingLogs.map(log => (
                  <div key={log.id} className="p-4 rounded-xl bg-surface-container-low flex flex-col gap-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[14px] text-primary">{log.studentName} ({log.studentId})</span>
                        <span className="px-2 py-0.5 rounded text-[11px] bg-surface-container font-semibold text-secondary">
                          {log.type}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary-fixed text-secondary">
                          {log.status || 'Đang hỗ trợ'}
                        </span>
                      </div>
                      <span className="text-[11px] text-outline font-mono">{log.date}</span>
                    </div>
                    <p className="text-[13px] text-on-surface-variant leading-relaxed">
                      {log.note}
                    </p>
                  </div>
                ))}

                {advisingLogs.length === 0 && (
                  <div className="p-6 text-center text-outline text-[13px]">
                    Chưa có buổi tư vấn nào được ghi nhận. Hãy tạo phiên tư vấn đầu tiên ở trên!
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
