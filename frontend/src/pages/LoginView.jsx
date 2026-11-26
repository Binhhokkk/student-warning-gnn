import React, { useState } from 'react';

const API_BASE = "http://localhost:5000/api";

export default function LoginView({ onLogin }) {
  const [username, setUsername] = useState('SV2026101');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.token) {
          localStorage.setItem('token', data.token);
        }
        onLogin(data.user);
      } else {
        const errData = await res.json().catch(() => ({}));
        setError(errData.message || 'Tài khoản (MSSV/MSNV) hoặc mật khẩu không chính xác!');
      }
    } catch {
      // Fallback offline mock login if server not reachable
      const u = username.trim().toLowerCase();
      if (u === 'student1' || u === 'sv2026101') {
        onLogin({
          id: 5,
          username: 'sv2026101',
          fullName: 'Nguyễn Văn An',
          email: 'sv2026101@student.edu.vn',
          role: 'student',
          studentId: 'SV2026101',
          className: 'CNTT-K18A'
        });
      } else if (u === 'teacher1' || u === 'gv001') {
        onLogin({
          id: 2,
          username: 'teacher1',
          fullName: 'TS. Trần Đức Minh',
          email: 'minh.td@university.edu.vn',
          role: 'teacher'
        });
      } else if (u === 'admin') {
        onLogin({
          id: 1,
          username: 'admin',
          fullName: 'Ban Quản Trị Hệ Thống',
          email: 'admin@university.edu.vn',
          role: 'admin'
        });
      } else {
        setError('Không thể kết nối đến máy chủ. Hãy thử lại sau!');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDemo = (u, p) => {
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Subtle ambient blur accents */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary-fixed/30 blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-secondary-fixed/40 blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl p-8 shadow-[0_4px_24px_rgba(0,35,111,0.06)] border border-surface-container relative z-10 space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center text-on-primary shadow-md">
            <span className="material-symbols-outlined text-[32px]">auto_awesome</span>
          </div>
          <h1 className="text-[26px] font-bold text-primary tracking-tight">EduTrack AI</h1>
          <p className="text-[13px] text-on-surface-variant">
            Hệ thống Cảnh báo Sớm Học vụ & Đề xuất Lộ trình Cá nhân hóa
          </p>
        </div>

        {/* Demo Fast Selector */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-outline uppercase tracking-wider text-center">
            Chọn nhanh tài khoản mẫu trải nghiệm (MSSV / MSNV):
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleSelectDemo('SV2026101', '123456')}
              className={`p-2.5 rounded-xl text-center border transition-all cursor-pointer ${
                username === 'SV2026101' || username === 'sv2026101'
                  ? 'border-secondary bg-secondary-container/10 text-secondary font-bold ring-1 ring-secondary'
                  : 'border-surface-container bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[20px] block mb-0.5">school</span>
              <span className="text-[11px] block font-semibold">Sinh viên</span>
              <span className="text-[9px] text-outline block font-mono">SV2026101</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectDemo('GV001', '123456')}
              className={`p-2.5 rounded-xl text-center border transition-all cursor-pointer ${
                username === 'GV001' || username === 'teacher1'
                  ? 'border-primary bg-primary-fixed/40 text-primary font-bold ring-1 ring-primary'
                  : 'border-surface-container bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[20px] block mb-0.5">co_present</span>
              <span className="text-[11px] block font-semibold">Giảng viên</span>
              <span className="text-[9px] text-outline block font-mono">GV001</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectDemo('admin', '123456')}
              className={`p-2.5 rounded-xl text-center border transition-all cursor-pointer ${
                username === 'admin'
                  ? 'border-primary bg-primary-fixed/40 text-primary font-bold ring-1 ring-primary'
                  : 'border-surface-container bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[20px] block mb-0.5">admin_panel_settings</span>
              <span className="text-[11px] block font-semibold">Admin</span>
              <span className="text-[9px] text-outline block font-mono">admin</span>
            </button>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-3 rounded-xl bg-error-container text-on-error-container text-[12px] flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[12px] font-bold text-on-surface-variant">Tài khoản (MSSV / MSNV)</label>
              <span className="text-[10px] text-outline font-medium flex items-center gap-1">
                <span className="material-symbols-outlined text-[12px] text-emerald-600">sync_alt</span>
                Đồng bộ LMS
              </span>
            </div>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Nhập MSSV (VD: SV2026101) hoặc MSNV (VD: GV001, admin)"
              className="w-full h-11 px-4 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary font-medium"
            />
            <p className="text-[10.5px] text-outline mt-1 italic">
              * Sinh viên đăng nhập bằng MSSV (VD: SV2026101), Cán bộ đăng nhập bằng MSNV (VD: GV001) hoặc email trường.
            </p>
          </div>

          <div>
            <label className="text-[12px] font-bold text-on-surface-variant block mb-1">Mật khẩu</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full h-11 px-4 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-primary text-on-primary font-bold text-[14px] hover:bg-primary-container transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <span className="text-[13px]">Đang xác thực...</span>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">login</span>
                <span>Đăng nhập hệ thống</span>
              </>
            )}
          </button>
        </form>

        {/* Footer info */}
        <div className="pt-2 text-center text-[11px] text-outline">
          Đại học Bách Khoa • Viện Công nghệ Thông tin & Truyền thông
        </div>
      </div>
    </div>
  );
}
