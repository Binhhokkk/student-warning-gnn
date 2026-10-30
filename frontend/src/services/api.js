/**
 * API Service Centralizer
 * Kết nối ASP.NET Core Web API (Port 5000)
 */
export const API_BASE_URL = 'http://localhost:5000/api';

// ============================================================================
// 1. AUTHENTICATION & PROFILE
// ============================================================================

export function getAuthHeaders(includeContentType = true) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const headers = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

export async function loginApi(username, password) {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Đăng nhập không thành công!');
  }
  const data = await res.json();
  if (data.token) {
    localStorage.setItem('token', data.token);
  }
  return data;
}

export async function changePasswordApi(username, oldPassword, newPassword) {
  const res = await fetch(`${API_BASE_URL}/auth/change-password`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ username, oldPassword, newPassword })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Đổi mật khẩu thất bại!');
  }
  return res.json();
}

// ============================================================================
// 2. STUDENT PORTAL APIS
// ============================================================================

export async function fetchStudentDashboard(studentId) {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/dashboard`);
  if (!res.ok) throw new Error('Không thể tải dữ liệu học tập của sinh viên.');
  return res.json();
}

export async function fetchStudentAssessment(studentId, courseId, algorithm = 'xgboost') {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/assessment/${courseId}?algorithm=${algorithm}`);
  if (!res.ok) throw new Error('Không thể tải phân tích AI cho học phần.');
  return res.json();
}

export async function updateProgressApi(studentId, courseId, taskId, isCompleted) {
  const res = await fetch(`${API_BASE_URL}/student/progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, courseId, taskId, isCompleted })
  });
  if (!res.ok) throw new Error('Không thể lưu tiến độ học tập.');
  return res.json();
}

export async function fetchStudentLearningPlan(studentId, courseId) {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/learning-plan/${courseId}`);
  if (!res.ok) throw new Error('Không thể tải lộ trình học tập.');
  return res.json();
}

export async function fetchStudentNotifications(username, unreadOnly = false) {
  const params = new URLSearchParams();
  if (username) params.append('username', username);
  if (unreadOnly) params.append('unreadOnly', 'true');
  const res = await fetch(`${API_BASE_URL}/notifications?${params.toString()}`);
  if (!res.ok) throw new Error('Không thể tải danh sách thông báo.');
  return res.json();
}

export async function markNotificationAsRead(id) {
  const res = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
    method: 'PUT'
  });
  if (!res.ok) throw new Error('Không thể cập nhật trạng thái thông báo.');
  return res.json();
}

export async function markAllNotificationsAsRead(username) {
  const res = await fetch(`${API_BASE_URL}/notifications/mark-all-read?username=${username}`, {
    method: 'PUT'
  });
  if (!res.ok) throw new Error('Không thể đánh dấu đã đọc tất cả thông báo.');
  return res.json();
}

export async function requestSupportApi(studentId, courseId, reason, contactPreference = 'Meeting') {
  const res = await fetch(`${API_BASE_URL}/student/request-support`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, courseId, reason, contactPreference })
  });
  if (!res.ok) throw new Error('Không thể gửi yêu cầu hỗ trợ.');
  return res.json();
}

// ============================================================================
// 3. TEACHER PORTAL APIS
// ============================================================================

export async function fetchTeacherCourses(teacherUsername) {
  const res = await fetch(`${API_BASE_URL}/teacher/${teacherUsername}/courses`);
  if (!res.ok) throw new Error('Không thể tải danh sách học phần giảng dạy.');
  return res.json();
}

export async function fetchCourseStudents(teacherUsername, courseId, algorithm = 'xgboost') {
  const res = await fetch(`${API_BASE_URL}/teacher/${teacherUsername}/course/${courseId}/students?algorithm=${algorithm}`);
  if (!res.ok) throw new Error('Không thể tải danh sách sinh viên lớp học phần.');
  return res.json();
}

export async function fetchAdvisingLogs(studentId = null) {
  const url = studentId ? `${API_BASE_URL}/teacher/advising?studentId=${studentId}` : `${API_BASE_URL}/teacher/advising`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Không thể tải nhật ký tư vấn học vụ.');
  return res.json();
}

export async function createAdvisingLog(payload) {
  const res = await fetch(`${API_BASE_URL}/teacher/advising`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Không thể lưu nhật ký tư vấn học vụ.');
  return res.json();
}

export async function simulateInterventionApi(payload) {
  const res = await fetch(`${API_BASE_URL}/teacher/simulate-intervention`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Lỗi khi mô phỏng can thiệp What-If.');
  return res.json();
}

export async function updateStudentMetricsApi(payload) {
  const res = await fetch(`${API_BASE_URL}/teacher/update-record`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Không thể cập nhật chỉ số học tập.');
  return res.json();
}

// ============================================================================
// 4. ADMIN PORTAL APIS
// ============================================================================

export async function fetchAdminUsers(search = '', role = '', isActive = null) {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (role && role !== 'all') params.append('role', role);
  if (isActive !== null) params.append('isActive', isActive);

  const res = await fetch(`${API_BASE_URL}/admin/users?${params.toString()}`);
  if (!res.ok) throw new Error('Không thể tải danh sách người dùng.');
  return res.json();
}

export async function createAdminUser(payload) {
  const res = await fetch(`${API_BASE_URL}/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Không thể tạo tài khoản người dùng.');
  }
  return res.json();
}

export async function toggleAdminUserLock(userId) {
  const res = await fetch(`${API_BASE_URL}/admin/users/toggle-lock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId })
  });
  if (!res.ok) throw new Error('Không thể đổi trạng thái khóa tài khoản.');
  return res.json();
}

export async function fetchAdminCourses() {
  const res = await fetch(`${API_BASE_URL}/admin/courses`);
  if (!res.ok) throw new Error('Không thể tải danh mục học phần.');
  return res.json();
}

export async function createAdminCourse(payload) {
  const res = await fetch(`${API_BASE_URL}/admin/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Không thể tạo học phần.');
  }
  return res.json();
}

export async function fetchAdminClasses() {
  const res = await fetch(`${API_BASE_URL}/admin/classes`);
  if (!res.ok) throw new Error('Không thể tải danh mục lớp học.');
  return res.json();
}

export async function fetchAdminOfferings() {
  const res = await fetch(`${API_BASE_URL}/admin/offerings`);
  if (!res.ok) throw new Error('Không thể tải danh sách phân công mở lớp.');
  return res.json();
}

export async function fetchImportHistory() {
  const res = await fetch(`${API_BASE_URL}/admin/data-batches/history`);
  if (!res.ok) throw new Error('Không thể tải lịch sử nhập dữ liệu.');
  return res.json();
}

export async function validateBatchRows(fileName, rows) {
  const res = await fetch(`${API_BASE_URL}/admin/data-batches/validate-rows`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName, rows })
  });
  if (!res.ok) throw new Error('Không thể kiểm tra tệp dữ liệu.');
  return res.json();
}

export async function processImportBatch(fileName, uploadedBy, validRows) {
  const res = await fetch(`${API_BASE_URL}/admin/data-batches/process-import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName, uploadedBy, validRows })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Không thể nhập dữ liệu vào cơ sở dữ liệu.');
  }
  return res.json();
}

export async function fetchAdminRiskSummary(semester = '') {
  const url = semester ? `${API_BASE_URL}/admin/reports/risk-summary?semester=${semester}` : `${API_BASE_URL}/admin/reports/risk-summary`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Không thể tải báo cáo thống kê nguy cơ.');
  return res.json();
}

export async function fetchAdminAtRiskStudents() {
  const res = await fetch(`${API_BASE_URL}/admin/reports/at-risk-students`);
  if (!res.ok) throw new Error('Không thể tải danh sách sinh viên nguy cơ cao.');
  return res.json();
}

export async function uploadDataBatchFileApi(file) {
  const formData = new FormData();
  formData.append('file', file);
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}/admin/data-batches/upload`, {
    method: 'POST',
    headers,
    body: formData
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Lỗi khi tải lên và kiểm tra tệp dữ liệu!');
  }
  return res.json();
}

export async function exportImportErrorsApi(errors) {
  const res = await fetch(`${API_BASE_URL}/admin/data-batches/export-errors`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(errors)
  });
  if (!res.ok) throw new Error('Không thể tải báo cáo lỗi.');
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Bao_cao_loi_du_lieu_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadAdminRiskExcelUrl() {
  return `${API_BASE_URL}/admin/reports/export-excel`;
}

export function downloadTeacherRiskExcelUrl(teacherUsername, courseId) {
  return `${API_BASE_URL}/teacher/${teacherUsername}/course/${courseId}/export-excel`;
}

