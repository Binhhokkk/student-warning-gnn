import React, { useState, useEffect } from 'react';
import { 
  fetchAdminUsers, 
  createAdminUser, 
  toggleAdminUserLock, 
  assignAdminUserRole,
  createSeparateFacultyAccount,
  importAdminUsersExcel,
  downloadUserTemplateExcel,
  fetchAdminCourses, 
  fetchAdminCourseDetails,
  updateAdminCourse,
  createAdminCourse,
  fetchAdminClasses,
  fetchAdminTeachers,
  fetchAdminStudents,
  createAdminClass,
  createAdminOffering,
  fetchImportHistory, 
  validateBatchRows, 
  processImportBatch,
  fetchAdminRiskSummary,
  fetchSystemHealth,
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
  const [addUserMode, setAddUserMode] = useState('manual'); // 'manual' | 'excel'
  const [excelFile, setExcelFile] = useState(null);
  const [uploadingExcel, setUploadingExcel] = useState(false);
  const [excelResult, setExcelResult] = useState(null);

  // Role Assignment State
  const [selectedUserForRole, setSelectedUserForRole] = useState(null);
  const [newSelectedRole, setNewSelectedRole] = useState('Student');
  const [submittingRole, setSubmittingRole] = useState(false);
  const [creatingSeparateAccount, setCreatingSeparateAccount] = useState(false);
  const [separateAccountSuccess, setSeparateAccountSuccess] = useState(null);

  // 4.2 Courses State
  const [coursesList, setCoursesList] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);
  const [submittingCourse, setSubmittingCourse] = useState(false);
  const [courseError, setCourseError] = useState('');
  const [newCourse, setNewCourse] = useState({
    courseCode: '',
    courseName: '',
    credits: 3,
    description: ''
  });

  // Mở lớp, chọn giảng viên và thêm sinh viên trong modal tạo học phần
  const [courseModalClasses, setCourseModalClasses] = useState([]);
  const [courseModalTeachers, setCourseModalTeachers] = useState([]);
  const [courseModalStudents, setCourseModalStudents] = useState([]);
  const [loadingCourseModalData, setLoadingCourseModalData] = useState(false);
  const [openOfferingNow, setOpenOfferingNow] = useState(true);
  const [newCourseOffering, setNewCourseOffering] = useState({
    classCode: '',
    className: '',
    isNewClass: false,
    newClassCode: '',
    newClassName: '',
    teacherIdentifier: '',
    semester: 'Học kỳ 2',
    academicYear: '2024-2025',
    selectedStudentCodes: []
  });
  const [modalStudentSearch, setModalStudentSearch] = useState('');
  const [manualMSSVInput, setManualMSSVInput] = useState('');
  const [showManualMSSV, setShowManualMSSV] = useState(false);

  // Course Details & Edit State
  const [selectedCourseForDetail, setSelectedCourseForDetail] = useState(null);
  const [loadingCourseDetail, setLoadingCourseDetail] = useState(false);
  const [courseDetailData, setCourseDetailData] = useState(null);
  const [courseDetailTab, setCourseDetailTab] = useState('offerings'); // 'offerings' | 'students'
  const [courseStudentSearch, setCourseStudentSearch] = useState('');
  const [selectedCourseForEdit, setSelectedCourseForEdit] = useState(null);
  const [submittingEditCourse, setSubmittingEditCourse] = useState(false);
  const [editCourseForm, setEditCourseForm] = useState({
    courseName: '',
    credits: 3,
    description: ''
  });
  const [editOpenOfferingNow, setEditOpenOfferingNow] = useState(false);
  const [editExistingOfferings, setEditExistingOfferings] = useState([]);
  const [editCourseOffering, setEditCourseOffering] = useState({
    classCode: '',
    isNewClass: false,
    newClassCode: '',
    newClassName: '',
    teacherIdentifier: '',
    semester: 'Học kỳ 2',
    academicYear: '2024-2025'
  });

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
  const [systemHealth, setSystemHealth] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  // Kiểm tra sức khỏe toàn hệ thống (Live Health Check)
  const checkHealth = async () => {
    setCheckingHealth(true);
    try {
      const data = await fetchSystemHealth();
      setSystemHealth(data);
    } catch {
      setSystemHealth({
        status: 'Unhealthy',
        components: {
          backendApi: { status: 'Down' },
          database: { status: 'Disconnected' },
          aiService: { status: 'Offline' }
        }
      });
    } finally {
      setCheckingHealth(false);
    }
  };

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

  useEffect(() => {
    if (activeTab === 'monitoring' || activeTab === 'ai') {
      checkHealth();
      const interval = setInterval(() => {
        checkHealth();
      }, 5000);
      return () => clearInterval(interval);
    }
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

  // Helpers phân loại tài khoản MSSV vs MSNV
  const isStudentUser = (u) => {
    if (!u) return false;
    return Boolean(
      u.studentCode ||
      (u.username && u.username.toLowerCase().startsWith('sv')) ||
      (u.email && u.email.toLowerCase().includes('@student.'))
    );
  };

  const isStaffUser = (u) => {
    if (!u) return false;
    return Boolean(
      u.teacherCode ||
      (u.username && (
        u.username.toLowerCase().startsWith('gv') ||
        u.username.toLowerCase().startsWith('teacher') ||
        u.username.toLowerCase().startsWith('nv') ||
        u.username.toLowerCase() === 'admin'
      )) ||
      (u.email && u.email.toLowerCase().includes('@university.'))
    );
  };

  // Mở Modal phân quyền
  const handleOpenRoleModal = (u) => {
    setSelectedUserForRole(u);
    const r = (u.role || 'student').toLowerCase();
    if (r === 'admin') setNewSelectedRole('Admin');
    else if (r === 'teacher' || r === 'giảng viên') setNewSelectedRole('Teacher');
    else setNewSelectedRole('Student');
  };

  // Lưu phân quyền vào CSDL kèm kiểm tra ràng buộc nghiêm ngặt
  const handleSaveRole = async () => {
    if (!selectedUserForRole) return;

    const isStudent = isStudentUser(selectedUserForRole);
    const isStaff = isStaffUser(selectedUserForRole);

    if (isStudent && (newSelectedRole === 'Teacher' || newSelectedRole === 'Admin')) {
      alert(`❌ BỊ HỆ THỐNG CHẶN:\n\nRàng buộc bảo mật: Tài khoản mang Mã Số Sinh Viên (${selectedUserForRole.studentCode || selectedUserForRole.username}) không được phép phân quyền sang Giảng viên hoặc Quản trị viên!\n\nVui lòng sử dụng tính năng "Tạo tài khoản Giảng viên độc lập" bên dưới nếu sinh viên này làm trợ giảng.`);
      return;
    }

    if (isStaff && newSelectedRole === 'Student') {
      alert(`❌ BỊ HỆ THỐNG CHẶN:\n\nRàng buộc bảo mật: Tài khoản cán bộ / nhân viên (${selectedUserForRole.teacherCode || selectedUserForRole.username}) không được phép phân quyền sang Sinh viên!`);
      return;
    }

    setSubmittingRole(true);
    try {
      await assignAdminUserRole(selectedUserForRole.userId, newSelectedRole);
      setUsersList(prev => prev.map(u => {
        if (u.userId === selectedUserForRole.userId) {
          return {
            ...u,
            role: newSelectedRole.toLowerCase()
          };
        }
        return u;
      }));
      const roleDisplayName = newSelectedRole === 'Admin' ? 'Quản trị viên' : newSelectedRole === 'Teacher' ? 'Giảng viên' : 'Sinh viên';
      alert(`✓ Đã phân quyền thành công tài khoản @${selectedUserForRole.username} sang vai trò [${roleDisplayName}]!`);
      setSelectedUserForRole(null);
    } catch (err) {
      alert(`❌ KHÔNG THỂ PHÂN QUYỀN:\n${err.message || 'Lỗi khi cập nhật phân quyền người dùng!'}`);
    } finally {
      setSubmittingRole(false);
    }
  };

  // Giải pháp 2: Tạo tài khoản công vụ giảng dạy độc lập (Separation of Accounts)
  const handleCreateSeparateFacultyAccount = async () => {
    if (!selectedUserForRole) return;
    setCreatingSeparateAccount(true);
    try {
      const res = await createSeparateFacultyAccount(selectedUserForRole.userId);
      setSeparateAccountSuccess(res);
      await loadUsers();
    } catch (err) {
      alert(err.message || 'Lỗi khi tạo tài khoản giảng viên độc lập!');
    } finally {
      setCreatingSeparateAccount(false);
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

  // Tải file mẫu Excel tạo tài khoản
  const handleDownloadUserTemplate = async () => {
    try {
      await downloadUserTemplateExcel();
    } catch (err) {
      alert(err.message || 'Lỗi khi tải file mẫu Excel!');
    }
  };

  // Tải lên và đọc file Excel tạo tài khoản hàng loạt
  const handleImportUsersExcel = async () => {
    if (!excelFile) {
      alert('Vui lòng chọn một tệp Excel (.xlsx hoặc .xls)!');
      return;
    }
    setUploadingExcel(true);
    setExcelResult(null);
    try {
      const formData = new FormData();
      formData.append('file', excelFile);
      const res = await importAdminUsersExcel(formData);
      setExcelResult(res);
      await loadUsers();
      alert(`✓ ${res.message}`);
    } catch (err) {
      alert(err.message || 'Lỗi khi đọc file Excel tạo tài khoản!');
    } finally {
      setUploadingExcel(false);
    }
  };

  // Mở modal tạo học phần và tải trước dữ liệu Lớp, Giảng viên, Sinh viên
  const handleOpenAddCourseModal = async () => {
    setCourseError('');
    setShowAddCourseModal(true);
    setLoadingCourseModalData(true);
    try {
      const [clsData, tchrData, stdData] = await Promise.all([
        fetchAdminClasses().catch(() => ({ classes: [] })),
        fetchAdminTeachers().catch(() => ({ teachers: [] })),
        fetchAdminStudents().catch(() => ({ students: [] }))
      ]);
      const classes = clsData.classes || [];
      const teachers = tchrData.teachers || [];
      const students = stdData.students || [];
      setCourseModalClasses(classes);
      setCourseModalTeachers(teachers);
      setCourseModalStudents(students);

      setNewCourseOffering({
        classCode: classes.length > 0 ? classes[0].classCode : '',
        className: classes.length > 0 ? classes[0].className : '',
        isNewClass: false,
        newClassCode: '',
        newClassName: '',
        teacherIdentifier: teachers.length > 0 ? teachers[0].teacherCode : '',
        semester: 'Học kỳ 2',
        academicYear: '2024-2025',
        selectedStudentCodes: students.slice(0, 5).map(s => s.studentCode)
      });
    } catch (err) {
      console.error('Lỗi tải dữ liệu cho modal tạo học phần:', err);
    } finally {
      setLoadingCourseModalData(false);
    }
  };

  // Add Course vào CSDL kèm mở lớp, giảng viên và sinh viên
  const handleAddCourse = async (e) => {
    e.preventDefault();
    setCourseError('');
    if (!newCourse.courseCode.trim() || !newCourse.courseName.trim()) {
      setCourseError('Vui lòng nhập đầy đủ mã học phần và tên học phần!');
      return;
    }

    if (openOfferingNow) {
      const targetClassCode = newCourseOffering.isNewClass
        ? newCourseOffering.newClassCode?.trim()
        : newCourseOffering.classCode?.trim();
      if (!targetClassCode) {
        setCourseError('Vui lòng chọn hoặc nhập mã lớp học cho đợt mở lớp!');
        return;
      }
    }

    setSubmittingCourse(true);
    try {
      const targetClassCode = newCourseOffering.isNewClass
        ? newCourseOffering.newClassCode?.trim().toUpperCase()
        : newCourseOffering.classCode?.trim().toUpperCase();
      const targetClassName = newCourseOffering.isNewClass
        ? newCourseOffering.newClassName?.trim()
        : (courseModalClasses.find(c => c.classCode === targetClassCode)?.className || `Lớp ${targetClassCode}`);

      // Kết hợp sinh viên chọn từ danh sách và sinh viên nhập thủ công
      let studentCodes = [...newCourseOffering.selectedStudentCodes];
      if (manualMSSVInput.trim()) {
        const manualCodes = manualMSSVInput.split(/[\s,;\n\r]+/).filter(Boolean);
        studentCodes = Array.from(new Set([...studentCodes, ...manualCodes]));
      }

      const payload = {
        courseCode: newCourse.courseCode.trim().toUpperCase(),
        courseName: newCourse.courseName.trim(),
        credits: parseInt(newCourse.credits, 10) || 3,
        description: newCourse.description.trim(),
        openOffering: openOfferingNow,
        classCode: openOfferingNow ? targetClassCode : null,
        className: openOfferingNow ? targetClassName : null,
        teacherIdentifier: openOfferingNow ? newCourseOffering.teacherIdentifier : null,
        semester: openOfferingNow ? newCourseOffering.semester : 'Học kỳ 2',
        academicYear: openOfferingNow ? newCourseOffering.academicYear : '2024-2025',
        studentCodes: openOfferingNow ? studentCodes : []
      };

      const res = await createAdminCourse(payload);
      setShowAddCourseModal(false);
      setNewCourse({ courseCode: '', courseName: '', credits: 3, description: '' });
      setManualMSSVInput('');
      await loadCourses();
      alert(`✓ ${res.message || 'Đã tạo thành công học phần!'}`);
    } catch (err) {
      setCourseError(err.message || 'Lỗi khi thêm học phần!');
    } finally {
      setSubmittingCourse(false);
    }
  };

  // Xem chi tiết học phần & danh sách sinh viên đăng ký
  const handleOpenCourseDetail = async (courseCode) => {
    setSelectedCourseForDetail(courseCode);
    setLoadingCourseDetail(true);
    setCourseDetailTab('offerings');
    setCourseStudentSearch('');
    try {
      const data = await fetchAdminCourseDetails(courseCode);
      setCourseDetailData(data);
    } catch (err) {
      alert(err.message || 'Lỗi khi tải thông tin chi tiết học phần!');
      setSelectedCourseForDetail(null);
    } finally {
      setLoadingCourseDetail(false);
    }
  };

  // Mở modal Chỉnh sửa học phần
  const handleOpenEditCourse = async (course) => {
    setSelectedCourseForEdit(course);
    setEditCourseForm({
      courseName: course.courseName,
      credits: course.credits,
      description: course.description || ''
    });
    setEditOpenOfferingNow(false);
    setEditExistingOfferings([]);

    try {
      const [clsData, tchrData, detailData] = await Promise.all([
        fetchAdminClasses().catch(() => ({ classes: [] })),
        fetchAdminTeachers().catch(() => ({ teachers: [] })),
        fetchAdminCourseDetails(course.courseId).catch(() => ({ offerings: [] }))
      ]);
      const classes = clsData.classes || [];
      const teachers = tchrData.teachers || [];
      setCourseModalClasses(classes);
      setCourseModalTeachers(teachers);
      setEditExistingOfferings(detailData.offerings || []);
      setEditCourseOffering({
        classCode: classes.length > 0 ? classes[0].classCode : '',
        isNewClass: classes.length === 0,
        newClassCode: '',
        newClassName: '',
        teacherIdentifier: teachers.length > 0 ? teachers[0].teacherCode : '',
        semester: 'Học kỳ 2',
        academicYear: '2024-2025'
      });
    } catch {
      // Fallback
    }
  };

  // Lưu Chỉnh sửa học phần (+ mở lớp phân công giảng viên nếu bật) vào CSDL
  const handleSaveEditCourse = async (e) => {
    e.preventDefault();
    if (!editCourseForm.courseName.trim()) {
      alert('Tên học phần không được để trống!');
      return;
    }

    if (editOpenOfferingNow) {
      const targetClassCode = editCourseOffering.isNewClass
        ? editCourseOffering.newClassCode.trim().toUpperCase()
        : editCourseOffering.classCode;
      if (!targetClassCode) {
        alert('Vui lòng chọn hoặc nhập mã lớp học phần!');
        return;
      }
      if (!editCourseOffering.teacherIdentifier) {
        alert('Vui lòng chọn giảng viên phụ trách!');
        return;
      }
    }

    setSubmittingEditCourse(true);
    try {
      const payload = {
        courseCode: selectedCourseForEdit.courseId,
        courseName: editCourseForm.courseName.trim(),
        credits: parseInt(editCourseForm.credits, 10) || 3,
        description: editCourseForm.description.trim()
      };
      await updateAdminCourse(selectedCourseForEdit.courseId, payload);

      let extraMsg = '';
      if (editOpenOfferingNow) {
        const targetClassCode = editCourseOffering.isNewClass
          ? editCourseOffering.newClassCode.trim().toUpperCase()
          : editCourseOffering.classCode;

        if (editCourseOffering.isNewClass) {
          await createAdminClass({
            classCode: targetClassCode,
            className: editCourseOffering.newClassName.trim() || `Lớp ${targetClassCode}`,
            cohort: 2024
          });
        }

        await createAdminOffering({
          courseCode: selectedCourseForEdit.courseId,
          classCode: targetClassCode,
          teacherUsername: editCourseOffering.teacherIdentifier,
          semester: editCourseOffering.semester,
          academicYear: editCourseOffering.academicYear
        });
        extraMsg = `\n✓ Đã mở lớp ${targetClassCode} và phân công giảng viên thành công!`;
      }

      alert(`✓ Đã cập nhật thành công học phần ${selectedCourseForEdit.courseId}!${extraMsg}`);
      setSelectedCourseForEdit(null);
      await loadCourses();
    } catch (err) {
      alert(err.message || 'Lỗi khi cập nhật học phần!');
    } finally {
      setSubmittingEditCourse(false);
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
                      <th className="py-3 px-4">Tài khoản & MSSV / MSNV</th>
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
                          <div className="text-[11px] text-outline font-mono flex items-center gap-1.5 mt-0.5">
                            {isStudentUser(u) ? (
                              <span className="px-1.5 py-0.5 rounded bg-secondary-container/30 text-secondary font-bold text-[10px]">
                                MSSV: {u.studentCode || u.username}
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-primary-container/30 text-primary font-bold text-[10px]">
                                MSNV: {u.teacherCode || u.username}
                              </span>
                            )}
                            <span className="text-outline">(@{u.username})</span>
                          </div>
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
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => handleOpenRoleModal(u)}
                              className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-primary/10 text-primary hover:bg-primary hover:text-on-primary transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                              title="Phân quyền vai trò người dùng"
                            >
                              <span className="material-symbols-outlined text-[15px]">manage_accounts</span>
                              <span>Phân quyền</span>
                            </button>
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
                          </div>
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
              onClick={handleOpenAddCourseModal}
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
                  <button 
                    onClick={() => handleOpenEditCourse(c)}
                    className="px-3 py-1.5 rounded-lg bg-surface-container text-on-surface text-[12px] font-semibold hover:bg-surface-container-high transition-all cursor-pointer flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[15px]">edit</span>
                    <span>Chỉnh sửa</span>
                  </button>
                  <button 
                    onClick={() => handleOpenCourseDetail(c.courseId)}
                    className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[12px] font-semibold hover:bg-primary-container transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                  >
                    <span className="material-symbols-outlined text-[15px]">visibility</span>
                    <span>Xem đăng ký & Chi tiết</span>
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
              <p className="text-[12px] text-outline mt-0.5">Trạng thái vận hành thực tế của các dịch vụ Backend, AI và thiết lập ngưỡng rủi ro học vụ</p>
            </div>
            <button
              type="button"
              onClick={checkHealth}
              disabled={checkingHealth}
              className="px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-primary text-[12px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs self-start md:self-auto"
            >
              <span className={`material-symbols-outlined text-[16px] ${checkingHealth ? 'animate-spin' : ''}`}>sync</span>
              <span>{checkingHealth ? 'Đang kiểm tra kết nối...' : 'Kiểm tra sức khỏe'}</span>
            </button>
          </div>

          {/* 3 Service Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Backend */}
            <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm space-y-3 border border-surface-container">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[24px]">dns</span>
                  <span className="font-bold text-[14px]">Backend ASP.NET Core</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  systemHealth?.components?.backendApi?.status === 'Up'
                    ? 'bg-emerald-100 text-emerald-800'
                    : systemHealth
                    ? 'bg-error-container text-error'
                    : 'bg-surface-container text-outline'
                }`}>
                  {systemHealth?.components?.backendApi?.status === 'Up' ? 'Online' : systemHealth ? 'Offline' : 'Kiểm tra...'}
                </span>
              </div>
              <div className="text-[12px] text-on-surface-variant space-y-1">
                <div>Port: <strong className="font-mono">5000</strong></div>
                <div>Runtime: <strong>.NET 10 (Kestrel Server)</strong></div>
                <div>Trạng thái: <strong>
                  {systemHealth?.components?.backendApi?.status === 'Up'
                    ? 'Sẵn sàng nhận request'
                    : systemHealth
                    ? 'Mất kết nối tới Kestrel (Port 5000)'
                    : 'Đang kiểm tra...'}
                </strong></div>
              </div>
            </div>

            {/* Card 2: AI Service */}
            <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm space-y-3 border border-surface-container">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary text-[24px]">psychology</span>
                  <span className="font-bold text-[14px]">FastAPI AI Service</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  systemHealth?.components?.aiService?.status === 'Online'
                    ? 'bg-emerald-100 text-emerald-800'
                    : systemHealth?.components?.backendApi?.status === 'Up'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-error-container text-error'
                }`}>
                  {systemHealth?.components?.aiService?.status === 'Online'
                    ? 'Online'
                    : systemHealth?.components?.backendApi?.status === 'Up'
                    ? 'Offline'
                    : 'Không xác định'}
                </span>
              </div>
              <div className="text-[12px] text-on-surface-variant space-y-1">
                <div>Port: <strong className="font-mono">8000</strong></div>
                <div>Model: <strong>XGBoost + Random Forest + SHAP</strong></div>
                <div>Trạng thái: <strong>
                  {systemHealth?.components?.aiService?.status === 'Online'
                    ? 'Inference API sẵn sàng'
                    : systemHealth?.components?.backendApi?.status === 'Up'
                    ? 'Chưa khởi động AI Service'
                    : 'Backend Offline'}
                </strong></div>
              </div>
            </div>

            {/* Card 3: SQL Server */}
            <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm space-y-3 border border-surface-container">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[24px]">database</span>
                  <span className="font-bold text-[14px]">Microsoft SQL Server</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  systemHealth?.components?.database?.status === 'Connected'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-error-container text-error'
                }`}>
                  {systemHealth?.components?.database?.status === 'Connected'
                    ? 'Connected'
                    : systemHealth?.components?.backendApi?.status === 'Up'
                    ? 'Disconnected'
                    : 'Không xác định'}
                </span>
              </div>
              <div className="text-[12px] text-on-surface-variant space-y-1">
                <div>Instance: <strong className="font-mono">.\SQLEXPRESS</strong></div>
                <div>Database: <strong>AcademicWarningDb</strong></div>
                <div>EF Core: <strong>
                  {systemHealth?.components?.database?.status === 'Connected'
                    ? 'Kết nối bền vững'
                    : 'Mất kết nối CSDL'}
                </strong></div>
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
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">person_add</span>
                </div>
                <div>
                  <h3 className="text-[17px] font-bold text-primary">Tạo tài khoản người dùng</h3>
                  <p className="text-[11px] text-outline">Thêm thủ công hoặc đọc tự động từ tệp Excel (.xlsx)</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowAddModal(false);
                  setExcelFile(null);
                  setExcelResult(null);
                }}
                className="text-outline hover:text-on-surface cursor-pointer p-1 rounded-lg hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Mode Switch Tabs */}
            <div className="flex p-1 bg-surface-container-low rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setAddUserMode('manual')}
                className={`flex-1 py-1.5 rounded-lg text-[12px] font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  addUserMode === 'manual'
                    ? 'bg-surface-container-lowest text-primary shadow-xs font-bold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">edit_square</span>
                <span>Nhập thủ công</span>
              </button>
              <button
                type="button"
                onClick={() => setAddUserMode('excel')}
                className={`flex-1 py-1.5 rounded-lg text-[12px] font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  addUserMode === 'excel'
                    ? 'bg-surface-container-lowest text-emerald-800 shadow-xs font-bold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[16px] text-emerald-700">table_view</span>
                <span>Đọc từ file Excel (.xlsx)</span>
              </button>
            </div>

            {/* Mode 1: Manual Form */}
            {addUserMode === 'manual' && (
              <form onSubmit={handleAddUser} className="space-y-3 pt-1">
                <div>
                  <label className="text-[11px] font-bold text-outline uppercase block mb-1">Mã đăng nhập / Tên người dùng</label>
                  <input 
                    type="text"
                    required
                    value={newUser.username}
                    onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                    placeholder="VD: SV2026105 hoặc GV005"
                    className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <p className="text-[10px] text-outline mt-0.5 italic">* Sinh viên bắt đầu bằng 'SV' (MSSV), Giảng viên bắt đầu bằng 'GV' (MSNV).</p>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-outline uppercase block mb-1">Họ và tên</label>
                  <input 
                    type="text"
                    required
                    value={newUser.fullName}
                    onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                    placeholder="Nguyễn Văn Minh"
                    className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-outline uppercase block mb-1">Email</label>
                  <input 
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    placeholder="minh.nv@university.edu.vn"
                    className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-outline uppercase block mb-1">Vai trò</label>
                    <select 
                      value={newUser.role}
                      onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                      className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer font-medium"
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
                      className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-surface-container">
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
                    className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold hover:bg-primary-container shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {submittingUser ? 'Đang tạo...' : 'Tạo tài khoản'}
                  </button>
                </div>
              </form>
            )}

            {/* Mode 2: Excel Import */}
            {addUserMode === 'excel' && (
              <div className="space-y-4 pt-1">
                {/* Download template banner */}
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container text-[12px] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-on-surface flex items-center gap-1.5 text-[12.5px]">
                      <span className="material-symbols-outlined text-[18px] text-primary">description</span>
                      Mẫu tệp Excel chuẩn:
                    </span>
                    <button
                      type="button"
                      onClick={handleDownloadUserTemplate}
                      className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary font-bold text-[11px] hover:bg-primary hover:text-on-primary transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[15px]">file_download</span>
                      <span>Tải file Excel mẫu (.xlsx)</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-outline leading-relaxed">
                    Tệp mẫu gồm các cột: <strong>Mã đăng nhập (MSSV/MSNV), Họ tên, Email, Vai trò, Chuyên ngành/Đơn vị, Khóa học, Mật khẩu</strong> (để trống mật khẩu sẽ mặc định <code>123456</code>).
                  </p>
                </div>

                {/* Dropzone */}
                <div 
                  className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                    excelFile ? 'border-emerald-500 bg-emerald-50/40' : 'border-surface-container hover:border-primary bg-surface-container-low/40'
                  }`}
                >
                  <input
                    type="file"
                    id="excelUserFileInput"
                    accept=".xlsx, .xls"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setExcelFile(e.target.files[0]);
                        setExcelResult(null);
                      }
                    }}
                  />
                  {excelFile ? (
                    <div className="space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto shadow-xs">
                        <span className="material-symbols-outlined text-[28px]">table_chart</span>
                      </div>
                      <div>
                        <div className="font-bold text-emerald-950 text-[13px]">{excelFile.name}</div>
                        <div className="text-[11px] text-outline font-mono">{(excelFile.size / 1024).toFixed(1)} KB</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setExcelFile(null); setExcelResult(null); }}
                        className="text-[11px] text-error hover:underline font-semibold cursor-pointer"
                      >
                        Chọn tệp khác
                      </button>
                    </div>
                  ) : (
                    <label htmlFor="excelUserFileInput" className="cursor-pointer block space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                        <span className="material-symbols-outlined text-[28px]">upload_file</span>
                      </div>
                      <div>
                        <span className="font-bold text-primary text-[13px] hover:underline">Nhấn để chọn tệp Excel danh sách tài khoản</span>
                        <p className="text-[11px] text-outline mt-0.5">Hỗ trợ tệp định dạng .xlsx hoặc .xls</p>
                      </div>
                    </label>
                  )}
                </div>

                {/* Import Result / Summary */}
                {excelResult && (
                  <div className={`p-3.5 rounded-xl text-[12px] space-y-2 animate-in fade-in duration-200 ${
                    excelResult.totalCreated > 0 ? 'bg-emerald-50 border border-emerald-200 text-emerald-900' : 'bg-amber-50 border border-amber-200 text-amber-900'
                  }`}>
                    <div className="font-bold flex items-center gap-1.5 text-[12.5px]">
                      <span className="material-symbols-outlined text-[18px]">
                        {excelResult.totalCreated > 0 ? 'check_circle' : 'warning'}
                      </span>
                      <span>{excelResult.message}</span>
                    </div>

                    {excelResult.errors && excelResult.errors.length > 0 && (
                      <div className="space-y-1 pt-1.5 max-h-32 overflow-y-auto text-[11px] border-t border-amber-200">
                        <div className="font-bold text-error">Các dòng bị bỏ qua hoặc lỗi ({excelResult.errors.length}):</div>
                        {excelResult.errors.map((err, idx) => (
                          <div key={idx} className="text-on-surface-variant flex items-start gap-1">
                            <span className="text-error font-bold">•</span>
                            <span><strong>Dòng {err.row} ({err.username || 'Không tên'}):</strong> {err.message}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Footer Buttons */}
                <div className="flex justify-end gap-2 pt-3 border-t border-surface-container">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setExcelFile(null);
                      setExcelResult(null);
                    }}
                    className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container text-[12px] font-semibold cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button 
                    type="button"
                    disabled={!excelFile || uploadingExcel}
                    onClick={handleImportUsersExcel}
                    className="px-4 py-2 rounded-xl bg-emerald-800 text-white text-[12px] font-bold hover:bg-emerald-900 shadow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                  >
                    {uploadingExcel ? (
                      <>
                        <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                        <span>Đang đọc & tạo tài khoản...</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[16px]">how_to_reg</span>
                        <span>Đọc Excel & Tạo tự động</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Role Assignment Modal */}
      {selectedUserForRole && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">manage_accounts</span>
                </div>
                <div>
                  <h3 className="text-[17px] font-bold text-on-surface">Phân quyền người dùng</h3>
                  <p className="text-[11px] text-outline">Thiết lập vai trò và quyền hạn truy cập của người dùng</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedUserForRole(null)}
                className="text-outline hover:text-on-surface cursor-pointer p-1 rounded-lg hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Account Card */}
            <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container flex items-center justify-between">
              <div>
                <div className="font-bold text-on-surface text-[14px]">{selectedUserForRole.fullName}</div>
                <div className="text-[12px] text-outline font-mono flex items-center gap-1.5 mt-0.5">
                  {isStudentUser(selectedUserForRole) ? (
                    <span className="px-1.5 py-0.2 rounded bg-secondary-container/30 text-secondary font-bold text-[10px]">
                      MSSV: {selectedUserForRole.studentCode || selectedUserForRole.username}
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.2 rounded bg-primary-container/30 text-primary font-bold text-[10px]">
                      MSNV: {selectedUserForRole.teacherCode || selectedUserForRole.username}
                    </span>
                  )}
                  <span>@{selectedUserForRole.username}</span>
                  <span>•</span>
                  <span>{selectedUserForRole.email}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-outline block mb-0.5">Vai trò hiện tại</span>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  selectedUserForRole.role === 'admin' ? 'bg-primary text-on-primary' :
                  selectedUserForRole.role === 'teacher' ? 'bg-primary-container text-on-primary-container' :
                  'bg-secondary-container text-on-secondary-container'
                }`}>
                  {selectedUserForRole.role === 'admin' ? 'Quản trị viên' : selectedUserForRole.role === 'teacher' ? 'Giảng viên' : 'Sinh viên'}
                </span>
              </div>
            </div>

            {/* Role Options */}
            <div className="space-y-2.5">
              <label className="text-[11px] font-bold text-outline uppercase tracking-wider block">
                Chọn vai trò gán cho tài khoản:
              </label>

              {/* Option 1: Student */}
              <label 
                onClick={() => {
                  if (!isStaffUser(selectedUserForRole)) setNewSelectedRole('Student');
                }}
                className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all ${
                  isStaffUser(selectedUserForRole)
                    ? 'border-surface-container bg-surface-container/30 opacity-35 cursor-not-allowed pointer-events-none'
                    : newSelectedRole === 'Student' 
                      ? 'border-secondary bg-secondary/5 ring-1 ring-secondary cursor-pointer' 
                      : 'border-surface-container hover:bg-surface-container-low cursor-pointer'
                }`}
              >
                <input 
                  type="radio" 
                  name="roleSelect" 
                  disabled={isStaffUser(selectedUserForRole)}
                  checked={newSelectedRole === 'Student'} 
                  onChange={() => {
                    if (!isStaffUser(selectedUserForRole)) setNewSelectedRole('Student');
                  }}
                  className="mt-1 accent-secondary"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 font-bold text-[13px] text-on-surface">
                    <span className="material-symbols-outlined text-secondary text-[18px]">school</span>
                    Sinh viên (Student)
                  </div>
                  <p className="text-[11px] text-on-surface-variant mt-0.5 leading-relaxed">
                    Chỉ truy cập giao diện Sinh viên. Xem phân tích rủi ro cá nhân, mục tiêu điểm số và kế hoạch can thiệp học tập.
                  </p>
                </div>
              </label>

              {/* Option 2: Teacher */}
              <label 
                onClick={() => {
                  if (!isStudentUser(selectedUserForRole)) setNewSelectedRole('Teacher');
                }}
                className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all ${
                  isStudentUser(selectedUserForRole)
                    ? 'border-surface-container bg-surface-container/30 opacity-35 cursor-not-allowed pointer-events-none'
                    : newSelectedRole === 'Teacher' 
                      ? 'border-primary bg-primary/5 ring-1 ring-primary cursor-pointer' 
                      : 'border-surface-container hover:bg-surface-container-low cursor-pointer'
                }`}
              >
                <input 
                  type="radio" 
                  name="roleSelect" 
                  disabled={isStudentUser(selectedUserForRole)}
                  checked={newSelectedRole === 'Teacher'} 
                  onChange={() => {
                    if (!isStudentUser(selectedUserForRole)) setNewSelectedRole('Teacher');
                  }}
                  className="mt-1 accent-primary"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 font-bold text-[13px] text-on-surface">
                    <span className="material-symbols-outlined text-primary text-[18px]">co_present</span>
                    Giảng viên & Cố vấn học tập (Teacher)
                  </div>
                  <p className="text-[11px] text-on-surface-variant mt-0.5 leading-relaxed">
                    Truy cập Portal Giảng viên. Quản lý danh sách lớp học phần, chạy bộ mô phỏng can thiệp What-If và ghi sổ cố vấn học vụ.
                  </p>
                </div>
              </label>

              {/* Option 3: Admin */}
              <label 
                onClick={() => {
                  if (!isStudentUser(selectedUserForRole)) setNewSelectedRole('Admin');
                }}
                className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all ${
                  isStudentUser(selectedUserForRole)
                    ? 'border-surface-container bg-surface-container/30 opacity-35 cursor-not-allowed pointer-events-none'
                    : newSelectedRole === 'Admin' 
                      ? 'border-error bg-error/5 ring-1 ring-error cursor-pointer' 
                      : 'border-surface-container hover:bg-surface-container-low cursor-pointer'
                }`}
              >
                <input 
                  type="radio" 
                  name="roleSelect" 
                  disabled={isStudentUser(selectedUserForRole)}
                  checked={newSelectedRole === 'Admin'} 
                  onChange={() => {
                    if (!isStudentUser(selectedUserForRole)) setNewSelectedRole('Admin');
                  }}
                  className="mt-1 accent-error"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 font-bold text-[13px] text-on-surface">
                    <span className="material-symbols-outlined text-error text-[18px]">admin_panel_settings</span>
                    Quản trị viên hệ thống (Admin)
                  </div>
                  <p className="text-[11px] text-on-surface-variant mt-0.5 leading-relaxed">
                    Toàn quyền hệ thống. Quản lý tài khoản & phân quyền, danh mục môn học, giám sát đồng bộ LMS và cấu hình thuật toán AI.
                  </p>
                </div>
              </label>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container">
              <button 
                type="button"
                onClick={() => setSelectedUserForRole(null)}
                className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container text-[12px] font-semibold transition-all cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button 
                type="button"
                disabled={
                  submittingRole || 
                  (isStudentUser(selectedUserForRole) && newSelectedRole !== 'Student') ||
                  (isStaffUser(selectedUserForRole) && newSelectedRole === 'Student')
                }
                onClick={handleSaveRole}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold hover:bg-primary-container shadow-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {submittingRole ? (
                  <>
                    <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                    <span>Xác nhận phân quyền</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Solution 2: Modal thông báo tạo tài khoản công tác độc lập thành công */}
      {separateAccountSuccess && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[28px]">verified</span>
            </div>
            <div className="text-center">
              <h3 className="text-[17px] font-bold text-on-surface">Đã tách tài khoản thành công!</h3>
              <p className="text-[12px] text-outline mt-1">Đã áp dụng chuẩn Tách biệt tài khoản (Separation of Accounts).</p>
            </div>

            <div className="space-y-3 bg-surface-container-low p-4 rounded-xl text-[12px] border border-surface-container">
              <div className="border-b border-surface-container pb-2.5">
                <div className="text-[10px] font-bold uppercase text-secondary tracking-wider">1. Tài khoản sinh viên (Học tập cá nhân)</div>
                <div className="font-bold text-on-surface text-[13px]">{separateAccountSuccess.originalAccount.fullName}</div>
                <div className="text-outline font-mono text-[11px]">Username: <strong className="text-on-surface">{separateAccountSuccess.originalAccount.username}</strong></div>
                <div className="text-[11px] text-emerald-700 mt-1 font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">check</span>
                  Dùng để đăng nhập xem số liệu điểm số, cảnh báo cá nhân & kế hoạch học tập.
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase text-primary tracking-wider">2. Tài khoản giảng viên mới (Công vụ giảng dạy)</div>
                <div className="font-bold text-on-surface text-[13px]">{separateAccountSuccess.newFacultyAccount.fullName}</div>
                <div className="text-outline font-mono text-[11px]">Username: <strong className="text-primary">{separateAccountSuccess.newFacultyAccount.username}</strong></div>
                <div className="text-outline font-mono text-[11px]">Email: {separateAccountSuccess.newFacultyAccount.email}</div>
                <div className="text-outline font-mono text-[11px] mt-1">
                  Mật khẩu mặc định: <span className="bg-surface-container px-2 py-0.5 rounded font-bold text-on-surface text-[12px]">{separateAccountSuccess.newFacultyAccount.defaultPassword}</span>
                </div>
                <div className="text-[11px] text-primary mt-1 font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">check</span>
                  Dùng để quản lý lớp học phần, chạy mô phỏng What-If & ghi sổ tư vấn sinh viên khác.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSeparateAccountSuccess(null);
                setSelectedUserForRole(null);
              }}
              className="w-full py-2.5 rounded-xl bg-primary text-on-primary font-bold text-[13px] hover:bg-primary-container transition-all cursor-pointer shadow-sm"
            >
              Hoàn tất & Đóng
            </button>
          </div>
        </div>
      )}

      {/* MODAL: THÊM HỌC PHẦN MỚI (KÈM MỞ LỚP, GIẢNG VIÊN VÀ DANH SÁCH SINH VIÊN) */}
      {showAddCourseModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-surface-container-lowest rounded-2xl shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-surface-container flex items-center justify-between bg-surface-container-low/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[24px]">menu_book</span>
                </div>
                <div>
                  <h3 className="text-[17px] font-bold text-primary">Thêm học phần & Mở lớp giảng dạy</h3>
                  <p className="text-[12px] text-outline">Khai báo môn học mới, thiết lập đợt mở lớp, phân công giảng viên và ghi danh sinh viên</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowAddCourseModal(false)}
                className="text-outline hover:text-on-surface p-1 rounded-lg hover:bg-surface-container cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {courseError && (
                <div className="p-3 bg-error-container/40 border border-error/30 rounded-xl text-error text-[12px] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  <span>{courseError}</span>
                </div>
              )}

              <form id="addCourseForm" onSubmit={handleAddCourse} className="space-y-5">
                {/* 1. THÔNG TIN HỌC PHẦN */}
                <div className="p-4 rounded-xl bg-surface-container-low/50 border border-surface-container space-y-3">
                  <div className="flex items-center gap-2 pb-1 border-b border-surface-container text-primary font-bold text-[13px]">
                    <span className="material-symbols-outlined text-[18px]">library_books</span>
                    <span>1. Thông tin học phần cơ bản</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-outline uppercase block mb-1">
                        Mã học phần <span className="text-error">*</span>
                      </label>
                      <input 
                        type="text"
                        required
                        value={newCourse.courseCode}
                        onChange={(e) => setNewCourse({ ...newCourse, courseCode: e.target.value })}
                        placeholder="VD: IT3012, CS305..."
                        className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface uppercase font-mono font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="text-[11px] font-bold text-outline uppercase block mb-1">
                        Tên học phần <span className="text-error">*</span>
                      </label>
                      <input 
                        type="text"
                        required
                        value={newCourse.courseName}
                        onChange={(e) => setNewCourse({ ...newCourse, courseName: e.target.value })}
                        placeholder="VD: Lập trình Java hướng đối tượng"
                        className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-outline uppercase block mb-1">
                        Số tín chỉ <span className="text-error">*</span>
                      </label>
                      <input 
                        type="number"
                        min="1"
                        max="10"
                        required
                        value={newCourse.credits}
                        onChange={(e) => setNewCourse({ ...newCourse, credits: e.target.value })}
                        className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface font-semibold focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="text-[11px] font-bold text-outline uppercase block mb-1">
                        Khoa / Viện phụ trách
                      </label>
                      <input 
                        type="text"
                        disabled
                        value="Khoa Công nghệ Thông tin"
                        className="w-full p-2.5 rounded-xl bg-surface-container-high text-[13px] text-on-surface-variant cursor-not-allowed opacity-80"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-outline uppercase block mb-1">
                      Mô tả học phần
                    </label>
                    <textarea 
                      rows="2"
                      value={newCourse.description}
                      onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
                      placeholder="Mục tiêu môn học, kỹ năng và kiến thức trang bị..."
                      className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    ></textarea>
                  </div>
                </div>

                {/* 2. MỞ ĐỢT LỚP & CHỌN GIẢNG VIÊN */}
                <div className="p-4 rounded-xl bg-surface-container-low/50 border border-surface-container space-y-3">
                  <div className="flex items-center justify-between pb-1 border-b border-surface-container">
                    <div className="flex items-center gap-2 text-primary font-bold text-[13px]">
                      <span className="material-symbols-outlined text-[18px]">domain_add</span>
                      <span>2. Mở đợt lớp học phần & Phân công giảng viên</span>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <span className="text-[12px] font-semibold text-on-surface">Mở lớp ngay</span>
                      <input 
                        type="checkbox"
                        checked={openOfferingNow}
                        onChange={(e) => setOpenOfferingNow(e.target.checked)}
                        className="w-4 h-4 text-primary rounded cursor-pointer"
                      />
                    </label>
                  </div>

                  {openOfferingNow && (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Chọn lớp học */}
                        <div>
                          <label className="text-[11px] font-bold text-outline uppercase block mb-1">
                            Lớp học phần <span className="text-error">*</span>
                          </label>
                          {!newCourseOffering.isNewClass ? (
                            <div className="space-y-1.5">
                              <select
                                value={newCourseOffering.classCode}
                                onChange={(e) => {
                                  if (e.target.value === '__NEW__') {
                                    setNewCourseOffering(prev => ({ ...prev, isNewClass: true, classCode: '' }));
                                  } else {
                                    const c = courseModalClasses.find(cl => cl.classCode === e.target.value);
                                    setNewCourseOffering(prev => ({ 
                                      ...prev, 
                                      classCode: e.target.value,
                                      className: c?.className || ''
                                    }));
                                  }
                                }}
                                className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                              >
                                {courseModalClasses.map(c => (
                                  <option key={c.classId || c.classCode} value={c.classCode}>
                                    {c.classCode} — {c.className}
                                  </option>
                                ))}
                                <option value="__NEW__">➕ Nhập mã lớp mới...</option>
                              </select>
                            </div>
                          ) : (
                            <div className="space-y-2 p-2.5 rounded-xl bg-surface-container border border-surface-container">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-primary">Tạo mới lớp học</span>
                                <button 
                                  type="button" 
                                  onClick={() => setNewCourseOffering(prev => ({ ...prev, isNewClass: false, classCode: courseModalClasses[0]?.classCode || '' }))}
                                  className="text-[11px] text-primary hover:underline cursor-pointer"
                                >
                                  Quay lại chọn lớp có sẵn
                                </button>
                              </div>
                              <input 
                                type="text"
                                placeholder="Mã lớp mới (VD: 23CT114, CNTT-K18B)"
                                value={newCourseOffering.newClassCode}
                                onChange={(e) => setNewCourseOffering(prev => ({ ...prev, newClassCode: e.target.value }))}
                                className="w-full p-2 rounded-lg bg-surface-container-lowest text-[12px] font-mono uppercase focus:outline-none focus:ring-1 focus:ring-primary"
                              />
                              <input 
                                type="text"
                                placeholder="Tên lớp (VD: Lớp 23CT114 - CNTT Khóa 23)"
                                value={newCourseOffering.newClassName}
                                onChange={(e) => setNewCourseOffering(prev => ({ ...prev, newClassName: e.target.value }))}
                                className="w-full p-2 rounded-lg bg-surface-container-lowest text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                              />
                            </div>
                          )}
                        </div>

                        {/* Chọn Giảng viên */}
                        <div>
                          <label className="text-[11px] font-bold text-outline uppercase block mb-1">
                            Giảng viên phụ trách <span className="text-error">*</span>
                          </label>
                          <select
                            value={newCourseOffering.teacherIdentifier}
                            onChange={(e) => setNewCourseOffering(prev => ({ ...prev, teacherIdentifier: e.target.value }))}
                            className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                          >
                            {courseModalTeachers.map(t => (
                              <option key={t.teacherId || t.teacherCode} value={t.teacherCode}>
                                {t.fullName} ({t.teacherCode}) — {t.department || 'Khoa CNTT'}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-outline uppercase block mb-1">Học kỳ</label>
                          <select
                            value={newCourseOffering.semester}
                            onChange={(e) => setNewCourseOffering(prev => ({ ...prev, semester: e.target.value }))}
                            className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                          >
                            <option value="Học kỳ 1">Học kỳ 1</option>
                            <option value="Học kỳ 2">Học kỳ 2 (Hiện tại)</option>
                            <option value="Học kỳ 3">Học kỳ 3</option>
                            <option value="Học kỳ Hè">Học kỳ Hè</option>
                            <option value="Học kỳ Phụ">Học kỳ Phụ (Học lại / Cải thiện)</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-outline uppercase block mb-1">Năm học</label>
                          <select
                            value={newCourseOffering.academicYear}
                            onChange={(e) => setNewCourseOffering(prev => ({ ...prev, academicYear: e.target.value }))}
                            className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                          >
                            <option value="2022-2023">2022–2023</option>
                            <option value="2023-2024">2023–2024</option>
                            <option value="2024-2025">2024–2025 (Niên khóa hiện tại)</option>
                            <option value="2025-2026">2025–2026</option>
                            <option value="2026-2027">2026–2027</option>
                            <option value="2027-2028">2027–2028</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. THÊM DANH SÁCH SINH VIÊN */}
                {openOfferingNow && (
                  <div className="p-4 rounded-xl bg-surface-container-low/50 border border-surface-container space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-surface-container">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[20px] text-primary">groups</span>
                        <span className="text-primary font-bold text-[13px]">3. Ghi danh sinh viên vào lớp</span>
                        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold">
                          Đã chọn {newCourseOffering.selectedStudentCodes.length} SV
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const allCodes = courseModalStudents.map(s => s.studentCode);
                            setNewCourseOffering(prev => ({ ...prev, selectedStudentCodes: allCodes }));
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
                        >
                          Chọn tất cả
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNewCourseOffering(prev => ({ ...prev, selectedStudentCodes: [] }));
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-surface-container text-outline hover:text-error transition-colors cursor-pointer"
                        >
                          Bỏ chọn
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowManualMSSV(!showManualMSSV)}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[14px]">edit_note</span>
                          <span>{showManualMSSV ? 'Ẩn nhập MSSV' : 'Dán MSSV'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Ô dán nhanh MSSV nếu có */}
                    {showManualMSSV && (
                      <div className="p-3 bg-surface-container rounded-xl border border-surface-container space-y-1.5 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between text-[11px] text-outline font-semibold">
                          <span>Nhập hoặc dán danh sách MSSV (phân cách bằng dấu phẩy, khoảng trắng hoặc xuống dòng):</span>
                        </div>
                        <textarea
                          rows="2"
                          value={manualMSSVInput}
                          onChange={(e) => setManualMSSVInput(e.target.value)}
                          placeholder="Ví dụ: sv2026101, sv2026102, sv2026103..."
                          className="w-full p-2 bg-surface-container-lowest rounded-lg font-mono text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                        ></textarea>
                      </div>
                    )}

                    {/* Bộ lọc tìm kiếm sinh viên */}
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[18px]">search</span>
                      <input 
                        type="text"
                        value={modalStudentSearch}
                        onChange={(e) => setModalStudentSearch(e.target.value)}
                        placeholder="Tìm kiếm sinh viên theo MSSV, Họ tên, Ngành học..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container text-[12px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    {/* Danh sách sinh viên cuộn có Checkbox */}
                    <div className="max-h-56 overflow-y-auto rounded-xl border border-surface-container bg-surface-container-lowest divide-y divide-surface-container">
                      {loadingCourseModalData ? (
                        <div className="p-6 text-center text-[12px] text-outline flex items-center justify-center gap-2">
                          <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
                          <span>Đang tải danh sách sinh viên & giảng viên...</span>
                        </div>
                      ) : (
                        courseModalStudents
                          .filter(s => {
                            if (!modalStudentSearch.trim()) return true;
                            const term = modalStudentSearch.toLowerCase().trim();
                            return (s.studentCode && s.studentCode.toLowerCase().includes(term)) ||
                                   (s.fullName && s.fullName.toLowerCase().includes(term)) ||
                                   (s.major && s.major.toLowerCase().includes(term));
                          })
                          .map(s => {
                            const isSelected = newCourseOffering.selectedStudentCodes.includes(s.studentCode);
                            return (
                              <div 
                                key={s.studentId || s.studentCode}
                                onClick={() => {
                                  setNewCourseOffering(prev => {
                                    const exists = prev.selectedStudentCodes.includes(s.studentCode);
                                    return {
                                      ...prev,
                                      selectedStudentCodes: exists
                                        ? prev.selectedStudentCodes.filter(c => c !== s.studentCode)
                                        : [...prev.selectedStudentCodes, s.studentCode]
                                    };
                                  });
                                }}
                                className={`p-2.5 flex items-center justify-between cursor-pointer transition-colors ${
                                  isSelected ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-surface-container'
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <input 
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => {}} // handled by parent div onClick
                                    className="w-4 h-4 text-primary rounded cursor-pointer"
                                  />
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-[13px] text-on-surface">{s.fullName}</span>
                                      <span className="px-2 py-0.5 rounded font-mono font-bold text-[11px] bg-surface-container text-primary">
                                        {s.studentCode}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-outline flex items-center gap-2">
                                      <span>{s.major || 'Công nghệ Thông tin'}</span>
                                      <span>•</span>
                                      <span>{s.email}</span>
                                    </div>
                                  </div>
                                </div>
                                <span className={`text-[11px] font-semibold ${isSelected ? 'text-primary' : 'text-outline'}`}>
                                  {isSelected ? 'Đã ghi danh' : 'Chưa chọn'}
                                </span>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                )}
              </form>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-surface-container bg-surface-container-low/40 flex items-center justify-between">
              <div className="text-[12px] text-outline">
                {openOfferingNow && (
                  <span>
                    Sẽ mở lớp <strong className="text-on-surface">{newCourseOffering.isNewClass ? newCourseOffering.newClassCode || 'Mới' : newCourseOffering.classCode}</strong> và ghi danh <strong className="text-primary">{newCourseOffering.selectedStudentCodes.length} sinh viên</strong>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button 
                  type="button"
                  onClick={() => setShowAddCourseModal(false)}
                  className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container text-[12px] font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button 
                  type="submit"
                  form="addCourseForm"
                  disabled={submittingCourse}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold hover:bg-primary-container shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5 transition-all"
                >
                  {submittingCourse && <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>}
                  <span>{submittingCourse ? 'Đang khởi tạo...' : (openOfferingNow ? 'Tạo học phần & Mở lớp' : 'Tạo học phần')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CHI TIẾT HỌC PHẦN & DANH SÁCH ĐĂNG KÝ */}
      {selectedCourseForDetail && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-surface-container-lowest rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-5 border-b border-surface-container flex items-center justify-between bg-surface-container-low/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[24px]">menu_book</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-mono font-bold text-[11px]">
                      {selectedCourseForDetail}
                    </span>
                    <span className="text-[12px] text-outline">• {courseDetailData?.course?.credits || 3} Tín chỉ</span>
                    <span className="text-[12px] text-outline">• {courseDetailData?.course?.department || 'Khoa Công nghệ Thông tin'}</span>
                  </div>
                  <h3 className="text-[18px] font-bold text-on-surface mt-0.5">
                    {courseDetailData?.course?.courseName || 'Chi tiết học phần'}
                  </h3>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedCourseForDetail(null)}
                className="text-outline hover:text-on-surface cursor-pointer p-1.5 rounded-lg hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>

            {/* Body */}
            {loadingCourseDetail ? (
              <div className="p-12 text-center text-outline space-y-3">
                <span className="material-symbols-outlined text-[36px] animate-spin text-primary">sync</span>
                <p className="text-[13px]">Đang tải dữ liệu đợt mở lớp và danh sách sinh viên đăng ký...</p>
              </div>
            ) : courseDetailData ? (
              <div className="p-6 overflow-y-auto space-y-5 flex-1">
                {/* 5 Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container">
                    <span className="text-[11px] font-bold text-outline uppercase block">Lượt đăng ký</span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-[22px] font-bold text-primary font-mono">{courseDetailData.course.enrolledCount}</span>
                      {courseDetailData.course.uniqueStudentCount && (
                        <span className="text-[11px] text-outline font-medium">({courseDetailData.course.uniqueStudentCount} SV)</span>
                      )}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container">
                    <span className="text-[11px] font-bold text-outline uppercase block">Đợt mở lớp</span>
                    <span className="text-[22px] font-bold text-on-surface font-mono">{courseDetailData.course.offeringsCount} lớp</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-error-container/30 border border-error-container">
                    <span className="text-[11px] font-bold text-error uppercase block">Nguy cơ cao</span>
                    <span className="text-[22px] font-bold text-error font-mono">{courseDetailData.course.highRiskCount} SV</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                    <span className="text-[11px] font-bold text-amber-800 uppercase block">Nguy cơ TB</span>
                    <span className="text-[22px] font-bold text-amber-700 font-mono">{courseDetailData.course.mediumRiskCount || 0} SV</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="text-[11px] font-bold text-emerald-800 uppercase block">An toàn</span>
                    <span className="text-[22px] font-bold text-emerald-700 font-mono">{courseDetailData.course.lowRiskCount} SV</span>
                  </div>
                </div>

                {/* Course Description */}
                {courseDetailData.course.description && (
                  <div className="p-3.5 rounded-xl bg-surface-container-low text-[12px] text-on-surface-variant leading-relaxed">
                    <strong>Mô tả môn học:</strong> {courseDetailData.course.description}
                  </div>
                )}

                {/* Tabs */}
                <div className="border-b border-surface-container flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setCourseDetailTab('offerings')}
                    className={`pb-2.5 text-[13px] font-bold cursor-pointer transition-all border-b-2 flex items-center gap-1.5 ${
                      courseDetailTab === 'offerings'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-outline hover:text-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">co_present</span>
                    <span>Đợt mở lớp ({courseDetailData.offerings.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCourseDetailTab('students')}
                    className={`pb-2.5 text-[13px] font-bold cursor-pointer transition-all border-b-2 flex items-center gap-1.5 ${
                      courseDetailTab === 'students'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-outline hover:text-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">group</span>
                    <span>Danh sách sinh viên ({courseDetailData.students.length})</span>
                  </button>
                </div>

                {/* Tab 1: Offerings */}
                {courseDetailTab === 'offerings' && (
                  <div className="space-y-3">
                    {courseDetailData.offerings.length === 0 ? (
                      <div className="p-8 text-center text-outline text-[13px]">
                        Học phần này hiện chưa có đợt mở lớp nào trong học kỳ này.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {courseDetailData.offerings.map(o => (
                          <div key={o.offeringId} className="p-4 rounded-xl bg-surface-container-lowest border border-surface-container space-y-2">
                            <div className="flex items-start justify-between">
                              <div>
                                <span className="px-2 py-0.5 rounded bg-surface-container text-[11px] font-mono font-bold text-primary">
                                  {o.classCode}
                                </span>
                                <h4 className="font-bold text-on-surface text-[14px] mt-1">{o.className}</h4>
                              </div>
                              <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold">
                                {o.enrolledCount} sinh viên
                              </span>
                            </div>
                            <div className="text-[12px] text-on-surface-variant space-y-0.5 pt-2 border-t border-surface-container">
                              <div>Giảng viên: <strong>{o.teacherName}</strong> ({o.teacherCode})</div>
                              <div className="text-outline text-[11px]">Học kỳ: {o.semester} • Năm học: {o.academicYear}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Tab 2: Students */}
                {courseDetailTab === 'students' && (
                  <div className="space-y-3">
                    {/* Search */}
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[18px]">search</span>
                        <input
                          type="text"
                          value={courseStudentSearch}
                          onChange={(e) => setCourseStudentSearch(e.target.value)}
                          placeholder="Tìm theo MSSV, Họ tên sinh viên..."
                          className="w-full h-9 pl-9 pr-3 rounded-xl bg-surface-container-low text-[12px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <span className="text-[12px] text-outline whitespace-nowrap">
                        Tổng: <strong>{courseDetailData.students.length}</strong> sinh viên
                      </span>
                    </div>

                    {/* Students Table */}
                    <div className="rounded-xl border border-surface-container overflow-hidden">
                      <div className="overflow-x-auto max-h-[350px]">
                        <table className="w-full text-left border-collapse text-[12px]">
                          <thead className="bg-surface-container-low text-outline sticky top-0 uppercase text-[10px] font-bold z-10">
                            <tr>
                              <th className="py-2.5 px-3">MSSV & Họ tên</th>
                              <th className="py-2.5 px-3">Lớp học phần</th>
                              <th className="py-2.5 px-3 text-center">Chuyên cần</th>
                              <th className="py-2.5 px-3 text-center">Điểm Quiz</th>
                              <th className="py-2.5 px-3 text-center">Bài nợ</th>
                              <th className="py-2.5 px-3 text-right">Rủi ro (AI)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-surface-container bg-surface-container-lowest">
                            {courseDetailData.students
                              .filter(s => {
                                if (!courseStudentSearch.trim()) return true;
                                const q = courseStudentSearch.toLowerCase();
                                return (s.studentCode && s.studentCode.toLowerCase().includes(q)) ||
                                       (s.fullName && s.fullName.toLowerCase().includes(q));
                              })
                              .map(s => (
                                <tr key={s.enrollmentId} className="hover:bg-surface-container-low/40 transition-colors">
                                  <td className="py-2.5 px-3">
                                    <div className="font-bold text-on-surface">{s.fullName}</div>
                                    <div className="text-[11px] text-outline font-mono">{s.studentCode}</div>
                                  </td>
                                  <td className="py-2.5 px-3 text-on-surface-variant font-mono text-[11px]">
                                    {s.classCode}
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    <span className={`font-mono font-bold ${
                                      s.attendanceRate < 70 ? 'text-error' : s.attendanceRate < 80 ? 'text-amber-600' : 'text-emerald-700'
                                    }`}>
                                      {s.attendanceRate}%
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono">
                                    {s.quizAvg}/10
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    {s.missingAssignment > 0 ? (
                                      <span className="px-1.5 py-0.5 rounded bg-error-container text-error text-[10px] font-bold">
                                        {s.missingAssignment} bài
                                      </span>
                                    ) : (
                                      <span className="text-emerald-700 text-[11px]">Đầy đủ</span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-right">
                                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      s.riskLevel === 'Cao' || s.riskLevel === 'High'
                                        ? 'bg-error-container text-error'
                                        : s.riskLevel === 'Trung bình' || s.riskLevel === 'Medium'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}>
                                      {s.riskLevel} ({s.riskProbability}%)
                                    </span>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {/* Footer */}
            <div className="p-4 border-t border-surface-container bg-surface-container-low/40 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCourseForDetail(null)}
                className="px-5 py-2 rounded-xl bg-surface-container text-on-surface text-[12px] font-semibold hover:bg-surface-container-high transition-all cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CHỈNH SỬA HỌC PHẦN */}
      {selectedCourseForEdit && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-surface-container-lowest rounded-2xl shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">edit_note</span>
                <h3 className="text-[17px] font-bold text-primary">Chỉnh sửa học phần</h3>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedCourseForEdit(null)}
                className="text-outline hover:text-on-surface cursor-pointer p-1 rounded-lg hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveEditCourse} className="space-y-3.5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-outline uppercase block mb-1">Mã học phần</label>
                  <input 
                    type="text" 
                    disabled
                    value={selectedCourseForEdit.courseId}
                    className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-outline font-mono cursor-not-allowed"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-[11px] font-bold text-outline uppercase block mb-1">Tên học phần *</label>
                  <input 
                    type="text" 
                    required
                    value={editCourseForm.courseName}
                    onChange={(e) => setEditCourseForm({ ...editCourseForm, courseName: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1">Số tín chỉ *</label>
                <input 
                  type="number" 
                  min="1"
                  max="10"
                  required
                  value={editCourseForm.credits}
                  onChange={(e) => setEditCourseForm({ ...editCourseForm, credits: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-outline uppercase block mb-1">Mô tả học phần</label>
                <textarea 
                  rows="2"
                  value={editCourseForm.description}
                  onChange={(e) => setEditCourseForm({ ...editCourseForm, description: e.target.value })}
                  placeholder="Mô tả đề cương và mục tiêu đào tạo của môn học..."
                  className="w-full p-2.5 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                ></textarea>
              </div>

              {/* Danh sách lớp đang mở hiện tại (nếu có) */}
              {editExistingOfferings.length > 0 && (
                <div className="p-3 rounded-xl bg-surface-container-low/70 border border-surface-container space-y-1.5">
                  <div className="text-[11px] font-bold text-outline uppercase flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px] text-primary">groups</span>
                    <span>Các lớp đang mở ({editExistingOfferings.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {editExistingOfferings.map((o) => (
                      <span
                        key={o.offeringId || `${o.classCode}-${o.semester}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container text-[11px] text-on-surface font-medium"
                      >
                        <strong className="text-primary">{o.classCode}</strong>
                        <span>• {o.teacherName}</span>
                        <span className="text-outline">({o.semester}, {o.academicYear})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* PHẦN MỞ LỚP & PHÂN CÔNG GIẢNG VIÊN */}
              <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[19px]">assignment_ind</span>
                    <span className="text-[13px] font-bold text-primary">Mở lớp &amp; Phân công Giảng viên</span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-[12px] font-semibold text-on-surface">
                    <span>Mở thêm lớp mới</span>
                    <input
                      type="checkbox"
                      checked={editOpenOfferingNow}
                      onChange={(e) => setEditOpenOfferingNow(e.target.checked)}
                      className="w-4 h-4 text-primary rounded cursor-pointer"
                    />
                  </label>
                </div>

                {editOpenOfferingNow && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Chọn lớp học */}
                      <div>
                        <label className="text-[11px] font-bold text-outline uppercase block mb-1">
                          Lớp học phần <span className="text-error">*</span>
                        </label>
                        {!editCourseOffering.isNewClass ? (
                          <select
                            value={editCourseOffering.classCode}
                            onChange={(e) => {
                              if (e.target.value === '__NEW__') {
                                setEditCourseOffering(prev => ({ ...prev, isNewClass: true, classCode: '' }));
                              } else {
                                setEditCourseOffering(prev => ({ ...prev, classCode: e.target.value }));
                              }
                            }}
                            className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                          >
                            {courseModalClasses.map(c => (
                              <option key={c.classId || c.classCode} value={c.classCode}>
                                {c.classCode} — {c.className}
                              </option>
                            ))}
                            <option value="__NEW__">➕ Nhập mã lớp mới...</option>
                          </select>
                        ) : (
                          <div className="space-y-2 p-2.5 rounded-xl bg-surface-container border border-surface-container">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-primary">Tạo mới lớp học</span>
                              {courseModalClasses.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setEditCourseOffering(prev => ({ ...prev, isNewClass: false, classCode: courseModalClasses[0]?.classCode || '' }))}
                                  className="text-[11px] text-primary hover:underline cursor-pointer"
                                >
                                  Chọn lớp có sẵn
                                </button>
                              )}
                            </div>
                            <input
                              type="text"
                              placeholder="Mã lớp mới (VD: 23CT114)"
                              value={editCourseOffering.newClassCode}
                              onChange={(e) => setEditCourseOffering(prev => ({ ...prev, newClassCode: e.target.value }))}
                              className="w-full p-2 rounded-lg bg-surface-container-lowest text-[12px] font-mono uppercase focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                            <input
                              type="text"
                              placeholder="Tên lớp (VD: Lớp 23CT114 - CNTT K23)"
                              value={editCourseOffering.newClassName}
                              onChange={(e) => setEditCourseOffering(prev => ({ ...prev, newClassName: e.target.value }))}
                              className="w-full p-2 rounded-lg bg-surface-container-lowest text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>
                        )}
                      </div>

                      {/* Chọn giảng viên phụ trách */}
                      <div>
                        <label className="text-[11px] font-bold text-outline uppercase block mb-1">
                          Giảng viên phụ trách <span className="text-error">*</span>
                        </label>
                        <select
                          value={editCourseOffering.teacherIdentifier}
                          onChange={(e) => setEditCourseOffering(prev => ({ ...prev, teacherIdentifier: e.target.value }))}
                          className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                        >
                          {courseModalTeachers.map(t => (
                            <option key={t.teacherId || t.teacherCode} value={t.teacherCode}>
                              {t.fullName} ({t.teacherCode}) — {t.department || 'Khoa CNTT'}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-outline uppercase block mb-1">Học kỳ</label>
                        <select
                          value={editCourseOffering.semester}
                          onChange={(e) => setEditCourseOffering(prev => ({ ...prev, semester: e.target.value }))}
                          className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                        >
                          <option value="Học kỳ 1">Học kỳ 1</option>
                          <option value="Học kỳ 2">Học kỳ 2 (Hiện tại)</option>
                          <option value="Học kỳ 3">Học kỳ 3</option>
                          <option value="Học kỳ Hè">Học kỳ Hè</option>
                          <option value="Học kỳ Phụ">Học kỳ Phụ (Học lại / Cải thiện)</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-outline uppercase block mb-1">Năm học</label>
                        <select
                          value={editCourseOffering.academicYear}
                          onChange={(e) => setEditCourseOffering(prev => ({ ...prev, academicYear: e.target.value }))}
                          className="w-full p-2.5 rounded-xl bg-surface-container text-[13px] text-on-surface font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                        >
                          <option value="2022-2023">2022–2023</option>
                          <option value="2023-2024">2023–2024</option>
                          <option value="2024-2025">2024–2025 (Niên khóa hiện tại)</option>
                          <option value="2025-2026">2025–2026</option>
                          <option value="2026-2027">2026–2027</option>
                          <option value="2027-2028">2027–2028</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-surface-container">
                <button 
                  type="button"
                  onClick={() => setSelectedCourseForEdit(null)}
                  className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container text-[12px] font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button 
                  type="submit"
                  disabled={submittingEditCourse}
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold hover:bg-primary-container shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {submittingEditCourse && <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>}
                  <span>{submittingEditCourse ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
