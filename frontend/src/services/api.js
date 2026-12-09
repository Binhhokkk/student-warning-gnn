/**
 * API Service Centralizer
 * Kết nối ASP.NET Core Web API
 * Tự động nhận diện biến môi trường VITE_API_BASE_URL khi deploy lên web (Vercel/Render)
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// ============================================================================
// HELPER: Auth Headers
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

/** Helper chung cho tất cả API call có xác thực */
async function authFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(options.method !== undefined && options.method !== 'GET'),
      ...(options.headers || {})
    }
  });
  return res;
}

// ============================================================================
// 1. AUTHENTICATION & PROFILE
// ============================================================================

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
  const res = await authFetch(`${API_BASE_URL}/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/dashboard`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải dữ liệu học tập của sinh viên.');
  return res.json();
}

export async function fetchStudentAssessment(studentId, courseId, algorithm = 'xgboost') {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/assessment/${courseId}?algorithm=${algorithm}`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải phân tích AI cho học phần.');
  return res.json();
}

export async function updateProgressApi(studentId, courseId, taskId, isCompleted) {
  const res = await authFetch(`${API_BASE_URL}/student/progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, courseId, taskId, isCompleted })
  });
  if (!res.ok) throw new Error('Không thể lưu tiến độ học tập.');
  return res.json();
}

export async function fetchStudentLearningPlan(studentId, courseId) {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/learning-plan/${courseId}`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải lộ trình học tập.');
  return res.json();
}

export async function fetchStudentNotifications(username, unreadOnly = false) {
  const params = new URLSearchParams();
  if (username) params.append('username', username);
  if (unreadOnly) params.append('unreadOnly', 'true');
  const res = await fetch(`${API_BASE_URL}/notifications?${params.toString()}`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải danh sách thông báo.');
  return res.json();
}

export async function markNotificationAsRead(id) {
  const res = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
    method: 'PUT',
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể cập nhật trạng thái thông báo.');
  return res.json();
}

export async function markAllNotificationsAsRead(username) {
  const res = await fetch(`${API_BASE_URL}/notifications/mark-all-read?username=${username}`, {
    method: 'PUT',
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể đánh dấu đã đọc tất cả thông báo.');
  return res.json();
}

export async function requestSupportApi(studentId, courseId, reason, contactPreference = 'Meeting') {
  const res = await fetch(`${API_BASE_URL}/student/request-support`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ studentId, courseId, reason, contactPreference })
  });
  if (!res.ok) throw new Error('Không thể gửi yêu cầu hỗ trợ.');
  return res.json();
}

// ============================================================================
// 3. TEACHER PORTAL APIS
// ============================================================================

export async function fetchTeacherCourses(teacherUsername) {
  const res = await fetch(`${API_BASE_URL}/teacher/${teacherUsername}/courses`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải danh sách học phần giảng dạy.');
  return res.json();
}

export async function fetchCourseStudents(teacherUsername, courseId, classCode = 'all', algorithm = 'xgboost') {
  const params = new URLSearchParams();
  if (algorithm) params.append('algorithm', algorithm);
  if (classCode && classCode !== 'all') params.append('classCode', classCode);
  
  const res = await fetch(`${API_BASE_URL}/teacher/${teacherUsername}/course/${courseId}/students?${params.toString()}`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải danh sách sinh viên lớp học phần.');
  return res.json();
}

export async function fetchCourseClasses(teacherUsername, courseId) {
  const res = await fetch(`${API_BASE_URL}/teacher/${teacherUsername}/course/${courseId}/classes`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải danh sách lớp của học phần.');
  return res.json();
}

export async function fetchAdvisingLogs(studentId = null) {
  const url = studentId
    ? `${API_BASE_URL}/teacher/advising?studentId=${studentId}`
    : `${API_BASE_URL}/teacher/advising`;
  const res = await fetch(url, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải nhật ký tư vấn học vụ.');
  return res.json();
}

export async function createAdvisingLog(payload) {
  const res = await authFetch(`${API_BASE_URL}/teacher/advising`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Không thể lưu nhật ký tư vấn học vụ.');
  return res.json();
}

export async function simulateInterventionApi(payload) {
  const res = await authFetch(`${API_BASE_URL}/teacher/simulate-intervention`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Lỗi khi mô phỏng can thiệp What-If.');
  return res.json();
}

export async function updateStudentMetricsApi(payload) {
  const res = await authFetch(`${API_BASE_URL}/teacher/update-record`, {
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

  const res = await fetch(`${API_BASE_URL}/admin/users?${params.toString()}`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải danh sách người dùng.');
  return res.json();
}

export async function createAdminUser(payload) {
  const res = await authFetch(`${API_BASE_URL}/admin/users`, {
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

export async function importAdminUsersExcel(formData) {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_BASE_URL}/admin/users/import-excel`, {
    method: 'POST',
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    body: formData
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Không thể nhập danh sách tài khoản từ tệp Excel.');
  }
  return res.json();
}

export async function downloadUserTemplateExcel() {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_BASE_URL}/admin/users/template-excel`, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {}
  });
  if (!res.ok) throw new Error('Không thể tải file mẫu Excel.');
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Mau_Nhap_Tai_Khoan_AcademicSentinel.xlsx';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export async function toggleAdminUserLock(userId) {
  const res = await authFetch(`${API_BASE_URL}/admin/users/toggle-lock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId })
  });
  if (!res.ok) throw new Error('Không thể đổi trạng thái khóa tài khoản.');
  return res.json();
}

export async function assignAdminUserRole(userId, roleName) {
  const res = await authFetch(`${API_BASE_URL}/admin/users/${userId}/role`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roleName })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Không thể cập nhật phân quyền người dùng.');
  }
  return res.json();
}

export async function createSeparateFacultyAccount(userId, customUsername = '', department = '') {
  const res = await authFetch(`${API_BASE_URL}/admin/users/${userId}/create-faculty-account`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customUsername, department })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Không thể tạo tài khoản công tác giảng dạy.');
  }
  return res.json();
}

export async function fetchAdminCourses() {
  const res = await fetch(`${API_BASE_URL}/admin/courses`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải danh mục học phần.');
  return res.json();
}

export async function fetchAdminCourseDetails(courseCode) {
  const res = await fetch(`${API_BASE_URL}/admin/courses/${encodeURIComponent(courseCode)}/details`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Không thể tải thông tin chi tiết học phần.');
  }
  return res.json();
}

export async function updateAdminCourse(courseCode, payload) {
  const res = await authFetch(`${API_BASE_URL}/admin/courses/${encodeURIComponent(courseCode)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Không thể cập nhật thông tin học phần.');
  }
  return res.json();
}

export async function createAdminCourse(payload) {
  const res = await authFetch(`${API_BASE_URL}/admin/courses`, {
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

export async function fetchSystemHealth() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${API_BASE_URL}/health`, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error('Backend HTTP error');
    return await res.json();
  } catch {
    return {
      status: 'Unhealthy',
      timestamp: new Date().toISOString(),
      components: {
        backendApi: { status: 'Down', runtime: '.NET 10 (Kestrel Server)' },
        database: { status: 'Disconnected' },
        aiService: { status: 'Offline' }
      }
    };
  }
}

export async function fetchAdminClasses() {
  const res = await fetch(`${API_BASE_URL}/admin/classes`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải danh mục lớp học.');
  return res.json();
}

export async function fetchAdminTeachers() {
  const res = await fetch(`${API_BASE_URL}/admin/teachers`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải danh sách giảng viên.');
  return res.json();
}

export async function fetchAdminStudents() {
  const res = await fetch(`${API_BASE_URL}/admin/students`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải danh sách sinh viên.');
  return res.json();
}

export async function fetchAdminOfferings() {
  const res = await fetch(`${API_BASE_URL}/admin/offerings`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải danh sách phân công mở lớp.');
  return res.json();
}

export async function createAdminClass(payload) {
  const res = await authFetch(`${API_BASE_URL}/admin/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Không thể tạo lớp học mới.');
  return data;
}

export async function createAdminOffering(payload) {
  const res = await authFetch(`${API_BASE_URL}/admin/offerings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Không thể mở lớp & phân công giảng viên.');
  return data;
}

export async function fetchImportHistory() {
  const res = await fetch(`${API_BASE_URL}/admin/data-batches/history`, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải lịch sử nhập dữ liệu.');
  return res.json();
}

export async function validateBatchRows(fileName, rows) {
  const res = await authFetch(`${API_BASE_URL}/admin/data-batches/validate-rows`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName, rows })
  });
  if (!res.ok) throw new Error('Không thể kiểm tra tệp dữ liệu.');
  return res.json();
}

export async function processImportBatch(fileName, uploadedBy, validRows) {
  const res = await authFetch(`${API_BASE_URL}/admin/data-batches/process-import`, {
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
  const url = semester
    ? `${API_BASE_URL}/admin/reports/risk-summary?semester=${semester}`
    : `${API_BASE_URL}/admin/reports/risk-summary`;
  const res = await fetch(url, {
    headers: getAuthHeaders(false)
  });
  if (!res.ok) throw new Error('Không thể tải báo cáo thống kê nguy cơ.');
  return res.json();
}

export async function fetchAdminAtRiskStudents() {
  const res = await fetch(`${API_BASE_URL}/admin/reports/at-risk-students`, {
    headers: getAuthHeaders(false)
  });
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
  const res = await authFetch(`${API_BASE_URL}/admin/data-batches/export-errors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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

export function downloadTeacherRiskExcelUrl(teacherUsername, courseId, classCode = 'all') {
  const qs = classCode && classCode !== 'all' ? `?classCode=${encodeURIComponent(classCode)}` : '';
  return `${API_BASE_URL}/teacher/${teacherUsername}/course/${courseId}/export-excel${qs}`;
}
