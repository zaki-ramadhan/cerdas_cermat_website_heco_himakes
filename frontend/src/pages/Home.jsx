import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, LogIn, LayoutDashboard, LogOut, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui';
import PublicLayout from '@/components/PublicLayout';
import ConfirmModal from '@/components/ConfirmModal';
import ParticipantExamOverview from '@/components/ParticipantExamOverview';
import { getParticipantDashboardState } from '@/utils/participantExamStatus';
import { participantMicroTextClass } from '@/utils/participantTypography';
import { cn, maskEmail } from '@/utils/utils';
import { getAdminProctoringPreference, setAdminProctoringPreference } from '@/utils/examSimulationMode';

const PARTICIPANT_CARD_WIDTH_MAP = {
    default: 'max-w-xl',
    in_progress: 'max-w-xl',
    submitted: 'max-w-2xl',
    forced_submitted: 'max-w-2xl',
    cheated: 'max-w-2xl',
};

const AdminProctoringToggle = () => {
    const [enabled, setEnabled] = useState(() => getAdminProctoringPreference());

    const toggle = () => {
        const newValue = !enabled;
        setEnabled(newValue);
        setAdminProctoringPreference(newValue);
    };

    return (
        <div className="flex items-center justify-between px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-lg mb-4">
            <div className="flex flex-col items-start text-left gap-0.5">
                <span className="text-xs font-bold text-zinc-700 uppercase">Simulasi Pengawasan</span>
                <span className="text-xs text-zinc-500 font-medium">
                    {enabled ? 'Mode QA penuh aktif' : 'Mode aman tanpa enforcement'}
                </span>
            </div>
            <button
                onClick={toggle}
                className={cn(
                    "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-400 focus:ring-offset-2",
                    enabled ? "bg-blue-600" : "bg-zinc-200"
                )}
            >
                <span
                    className={cn(
                        "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                        enabled ? "translate-x-6" : "translate-x-1"
                    )}
                />
            </button>
        </div>
    );
};

const Home = () => {
    const { user, logout } = useAuth();
    const [loggingOut, setLoggingOut] = useState(false);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
    const accountEmail = isAdmin ? user?.email : maskEmail(user?.email);
    const participantState = useMemo(
        () => (!user || isAdmin ? null : getParticipantDashboardState(user)),
        [isAdmin, user]
    );
    const cardClassName = cn(
        'mx-auto w-full bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow duration-300',
        user
            ? isAdmin
                ? 'max-w-md'
                : PARTICIPANT_CARD_WIDTH_MAP[participantState?.status] || 'max-w-xl'
            : 'max-w-md'
    );

    const handleLogout = async () => {
        setIsConfirmOpen(false);
        setLoggingOut(true);
        await logout();
        setLoggingOut(false);
    };

    return (
        <PublicLayout>
            <div className="max-w-4xl w-full text-center space-y-10">
                <div className="space-y-6">
                    <div className="inline-flex items-center gap-3 px-4 py-2 bg-white border border-slate-200 rounded-full text-xs font-semibold text-slate-600 shadow-sm hover:shadow-md transition-all">
                        <img src="/LOGO HIMAKES.PNG" alt="Logo Himakes" className="w-6 h-6 object-contain" />
                        <span>Sistem Ujian Terintegrasi</span>
                    </div>

                    <h1 className="text-4xl md:text-6xl font-bold text-slate-800 tracking-tight leading-[1.1]">
                        Heco by <span className="text-blue-700">Himakes</span>
                    </h1>

                    <p className="text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
                        Platform ujian berbasis standar kompetensi nasional. <br className="hidden md:block"/>
                        Fokus, jujur, dan raih prestasi terbaikmu.
                    </p>
                </div>

                <Card className={cardClassName}>
                    <div className="p-8">
                        {user ? (
                            <div className="space-y-3">
                                <div className="space-y-1 text-center">
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Akun Aktif</p>
                                    <h3 className="text-xl font-semibold text-slate-800 truncate">{user.name}</h3>
                                    {accountEmail ? (
                                        <div className={`flex items-center justify-center gap-1.5 text-slate-500 break-all sm:break-normal ${participantMicroTextClass}`}>
                                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                            <p>{accountEmail}</p>
                                        </div>
                                    ) : null}
                                </div>

                                <div className="space-y-3 pt-2">
                                    {isAdmin && (
                                        <AdminProctoringToggle />
                                    )}

                                    {isAdmin ? (
                                        <>
                                            <Link to="/admin" className="flex items-center justify-center gap-2 w-full bg-slate-700 hover:bg-slate-800 text-white py-3 rounded-lg font-medium transition-all text-sm cursor-pointer active:scale-[0.98]">
                                                <LayoutDashboard className="w-4 h-4" />
                                                Admin Dashboard
                                            </Link>
                                            <Link to="/exam/prep" className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition-all text-sm shadow-sm shadow-blue-600/10 cursor-pointer active:scale-[0.98]">
                                                Masuk Ruang Ujian
                                                <ArrowRight className="w-4 h-4" />
                                            </Link>
                                        </>
                                    ) : (
                                        <ParticipantExamOverview user={user} />
                                    )}

                                    <button
                                        onClick={() => setIsConfirmOpen(true)}
                                        disabled={loggingOut}
                                        className="flex items-center justify-center gap-2 w-full bg-white border border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-600 hover:text-red-600 py-3 rounded-lg font-medium transition-all text-sm mt-2 disabled:opacity-50 cursor-pointer active:scale-[0.98]"
                                    >
                                        {loggingOut ? (
                                            <div className="w-4 h-4 border-2 border-slate-300 border-t-red-600 rounded-full animate-spin" />
                                        ) : (
                                            <LogOut className="w-4 h-4" />
                                        )}
                                        {loggingOut ? 'Keluar...' : 'Keluar Akun'}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <div className="w-12 h-12 bg-blue-50 border border-blue-100 rounded-lg mx-auto flex items-center justify-center mb-4 text-blue-600">
                                        <LogIn className="w-6 h-6" />
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-900">Masuk Peserta</h3>
                                    <p className="text-slate-500 text-sm">Silakan masuk untuk akses ujian.</p>
                                </div>

                                <Link to="/login" className="block w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold transition text-sm">
                                    Masuk Sekarang
                                </Link>

                                <div className="border-t border-slate-100">
                                    <p className="text-xs text-slate-500">
                                        Belum punya akun? <Link to="/register" className="text-blue-600 hover:text-blue-700 font-medium hover:underline">Daftar disini</Link>
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </Card>

                <footer className="text-xs text-slate-400 font-medium">
                    &copy; 2026 Heco by Himakes.
                </footer>
            </div>

            <ConfirmModal
                isOpen={isConfirmOpen}
                onClose={() => setIsConfirmOpen(false)}
                onConfirm={handleLogout}
                title="Keluar Akun?"
                message="Apakah Anda yakin ingin keluar? Anda harus masuk kembali untuk mengakses ujian atau dashboard."
                type="danger"
                confirmText="Ya, Keluar"
            />
        </PublicLayout>
    );
};

export default Home;
