import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router';
import { ToastContainer, Slide, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { useAuth } from '@/context/AuthContext';
import Home from '@/pages/Home';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ExamPreparation from '@/pages/ExamPreparation';
import ExamMain from '@/pages/ExamMain';
import ExamFinished from '@/pages/ExamFinished';
import VerifyEmail from '@/pages/VerifyEmail';
import FAQ from '@/pages/faq/FAQ';
import NotFound from '@/pages/NotFound';
import Maintenance from '@/pages/Maintenance';
import ErrorPage from '@/pages/Error';
import ConnectionStatus from '@/components/ConnectionStatus';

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
import FloatingHelp from '@/components/FloatingHelp';
import ErrorBoundary from '@/components/ErrorBoundary';
import { useSystemStatus } from '@/hooks/useSystemStatus';
import { hasCompletedExamStatus, isInProgressExamStatus, readStoredExamAttempt, readStoredExamResult } from '@/utils/participantExamStatus';
import { isParticipantExamResultPath, PARTICIPANT_EXAM_ROUTE } from '@/utils/participantExamRoutes';

function App() {
  const { user, loading, isSessionExpired, sessionExpiredState, forceLogout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { isMaintenance } = useSystemStatus(user);
  const [appError, setAppError] = React.useState(null);

  const shouldBypassMaintenance = React.useMemo(() => {
    if (!isMaintenance) return false;

    const path = location.pathname || "";
    const isExamMain = path.startsWith(PARTICIPANT_EXAM_ROUTE.main);
    const isExamFinished = isParticipantExamResultPath(path);

    try {
      if (isExamMain) {
        const attempt = readStoredExamAttempt();
        return attempt?.status === 'in_progress' || isInProgressExamStatus(user?.latest_exam_attempt?.status);
      }

      if (isExamFinished) {
        return !!readStoredExamResult() || hasCompletedExamStatus(user?.latest_exam_attempt?.status);
      }
    } catch (e) { /* ignore parsing/storage errors */ }

    return false;
  }, [isMaintenance, location.pathname, user]);

  useEffect(() => {
    if (!appError) return undefined;

    const resetTimer = setTimeout(() => setAppError(null), 0);
    return () => clearTimeout(resetTimer);
  }, [appError, location.pathname]);

  useEffect(() => {
    const handleError = (e) => {
      setAppError(e.detail);
    };

    window.addEventListener('app-error', handleError);

    return () => {
      window.removeEventListener('app-error', handleError);
    };
  }, []);

  const handleExpiredConfirm = () => {
    forceLogout();
    navigate('/login');
  };

  const handleExpiredClose = () => {
    forceLogout();
  };

  if (isMaintenance && !shouldBypassMaintenance) return <Maintenance />;

  if (appError) {
    return (
      <ErrorPage
        status={appError.status}
        onClose={() => setAppError(null)}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ConnectionStatus />
      <SessionExpiredModal
        isOpen={isSessionExpired}
        state={sessionExpiredState}
        onConfirm={handleExpiredConfirm}
        onClose={handleExpiredClose}
      />
      <ToastContainer
        position="top-center"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        stacked
        limit={4}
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
        <Route path="/faq" element={<FAQ />} />

        <Route path="/auth/callback" element={<AuthCallback />} />

        <Route path={PARTICIPANT_EXAM_ROUTE.prep} element={user ? <ExamPreparation /> : <Navigate to="/login" />} />
        <Route path={PARTICIPANT_EXAM_ROUTE.main} element={user ? <ExamMain /> : <Navigate to="/login" />} />
        <Route path={PARTICIPANT_EXAM_ROUTE.legacyFinished} element={user ? <ExamFinished /> : <Navigate to="/login" />} />
        <Route path={PARTICIPANT_EXAM_ROUTE.submitted} element={user ? <ExamFinished /> : <Navigate to="/login" />} />
        <Route path={PARTICIPANT_EXAM_ROUTE.forcedSubmitted} element={user ? <ExamFinished /> : <Navigate to="/login" />} />
        <Route path={PARTICIPANT_EXAM_ROUTE.disqualified} element={user ? <ExamFinished /> : <Navigate to="/login" />} />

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

        <Route path="*" element={<NotFound onClose={() => setAppError(null)} />} />
      </Routes>
      {!['/exam/main'].includes(location.pathname) && (
        <FloatingHelp />
      )}
    </ErrorBoundary>
  );
}

const AuthCallback = () => {
  const { checkAuth } = useAuth();
  const navigate = useNavigate();
  const hasHandledAuth = React.useRef(false);

  useEffect(() => {
    if (hasHandledAuth.current) return;
    hasHandledAuth.current = true;

    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const codeSent = params.get('code_sent');

    if (token) {
      localStorage.setItem('token', token);
      checkAuth().then((userData) => {
        const isAdmin = userData?.role === 'admin' || userData?.role === 'super_admin' || userData?.role === 'superadmin';

        let msg = isAdmin
          ? "Berhasil masuk! Selamat datang di Dashboard Admin."
          : "Berhasil masuk! Selamat datang kembali.";

        if (codeSent === '1' && !isAdmin) {
          msg = `Berhasil masuk! Kode akses ujian sedang dikirim ke email [${userData?.email}]. Silakan cek folder inbox atau spam Anda.`;
        }

        toast.success(msg, { toastId: 'google-auth-success', autoClose: 5000 });

        if (isAdmin) {
          navigate('/admin');
        } else {
          navigate('/');
        }
      });
    } else {
      navigate('/login');
    }
  }, [checkAuth, navigate]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
      <p className="text-slate-500 font-medium">Menghubungkan akun...</p>
    </div>
  );
};

export default App;
