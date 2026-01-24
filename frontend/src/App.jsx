import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router';
import { ToastContainer, Slide } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { useAuth } from '@/context/AuthContext';
import Home from '@/pages/Home';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ExamPreparation from '@/pages/ExamPreparation';
import ExamMain from '@/pages/ExamMain';
import ExamFinished from '@/pages/ExamFinished';
import VerifyEmail from '@/pages/VerifyEmail';
import NotFound from '@/pages/NotFound';

// Admin Pages
import AdminLayout from '@/components/admin/AdminLayout';
import AdminDashboardSummary from '@/pages/admin/Dashboard';
import AdminParticipants from '@/pages/admin/Participants';
import AdminResults from '@/pages/admin/Results';
import AdminQuestions from '@/pages/admin/Questions';
import AdminCategories from '@/pages/admin/Categories';
import AdminAccessCodes from '@/pages/admin/AccessCodes';
import AdminViolations from '@/pages/admin/Violations';
import AdminAdmins from '@/pages/admin/Admins';
import AdminAuditLogs from '@/pages/admin/AuditLogs';
import AdminSettings from '@/pages/admin/Settings';
import AdminProfile from '@/pages/admin/Profile';
import SessionExpiredModal from '@/components/SessionExpiredModal';

function App() {
  const { user, loading, isSessionExpired, forceLogout } = useAuth();
  const navigate = useNavigate();

  const handleExpiredConfirm = () => {
    forceLogout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <>
      <SessionExpiredModal isOpen={isSessionExpired} onConfirm={handleExpiredConfirm} />
      <ToastContainer 
        position="top-center" 
        autoClose={3000} 
        hideProgressBar={false} 
        newestOnTop 
        closeOnClick 
        rtl={false} 
        pauseOnFocusLoss 
        draggable 
        pauseOnHover 
        theme="light"
        transition={Slide}
        toastClassName="text-sm font-medium font-sans"
        closeButton={false}
      />
      <Routes>
        <Route path="/" element={<Home />} />
      <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
      <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      
      {/* Auth callback for Google */}
      <Route path="/auth/callback" element={<AuthCallback />} />

      {/* Protected Routes */}
      <Route path="/exam/prep" element={user ? <ExamPreparation /> : <Navigate to="/login" />} />
      <Route path="/exam/main" element={user ? <ExamMain /> : <Navigate to="/login" />} />
      <Route path="/exam/finished" element={user ? <ExamFinished /> : <Navigate to="/login" />} />
      
      {/* Admin routes */}
      <Route 
        path="/admin" 
        element={user && (user.role === 'admin' || user.role === 'super_admin') ? <AdminLayout /> : <Navigate to="/" />}
      >
        <Route index element={<AdminDashboardSummary />} />
        <Route path="participants" element={<AdminParticipants />} />
        <Route path="results" element={<AdminResults />} />
        <Route path="questions" element={<AdminQuestions />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="access-codes" element={<AdminAccessCodes />} />
        <Route path="violations" element={<AdminViolations />} />
        <Route path="profile" element={<AdminProfile />} />
        <Route path="settings" element={user?.role === 'super_admin' ? <AdminSettings /> : <Navigate to="/admin" />} />
        <Route path="admins" element={user?.role === 'super_admin' ? <AdminAdmins /> : <Navigate to="/admin" />} />
        <Route path="audit-logs" element={user?.role === 'super_admin' ? <AdminAuditLogs /> : <Navigate to="/admin" />} />
      </Route>

      {/* 404 Catch All */}
      <Route path="*" element={<NotFound />} />
    </Routes>
    </>
  );
}

const AuthCallback = () => {
  const { checkAuth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    if (token) {
      localStorage.setItem('token', token);
      checkAuth().then(() => {
        toast.success(<div className="text-left text-sm font-medium">Berhasil masuk!<br/>Selamat datang kembali.</div>);
        navigate('/');
      });
    } else {
      navigate('/login');
    }
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
      <p className="text-slate-500 font-medium">Menghubungkan akun...</p>
    </div>
  );
};

export default App;
