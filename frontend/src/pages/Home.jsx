import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, LogIn, LayoutDashboard, Layers, BookOpen, LogOut } from 'lucide-react';

import { useAuth } from '@/context/AuthContext';
import { Card, Button } from '@/components/ui';
import PublicLayout from '@/components/PublicLayout';
import ConfirmModal from '@/components/ConfirmModal';

const Home = () => {
    const { user, logout } = useAuth();
    const [loggingOut, setLoggingOut] = useState(false);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);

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

                <Card className="max-w-sm mx-auto bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow duration-300">
                    <div className="p-8">
                        {user ? (
                            <div className="space-y-6">
                                <div className="space-y-1">
                                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Akun Aktif</p>
                                    <h3 className="text-xl font-bold text-slate-700 truncate">{user.name}</h3>
                                </div>

                                <div className="space-y-3 pt-2">
                                    {user.role === 'admin' || user.role === 'super_admin' ? (
                                        <Link to="/admin" className="flex items-center justify-center gap-2 w-full bg-slate-700 hover:bg-slate-800 text-white py-3 rounded-lg font-medium transition-all text-sm cursor-pointer active:scale-[0.98]">
                                            <LayoutDashboard className="w-4 h-4" />
                                            Admin Dashboard
                                        </Link>
                                    ) : null}

                                    <Link to="/exam/prep" className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition-all text-sm shadow-sm shadow-blue-600/10 cursor-pointer active:scale-[0.98]">
                                        <BookOpen className="w-4 h-4" />
                                        Masuk Ruang Ujian
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>

                                    <button
                                        onClick={() => setIsConfirmOpen(true)}
                                        disabled={loggingOut}
                                        className="flex items-center justify-center gap-2 w-full bg-white border border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-600 hover:text-red-600 py-3 rounded-lg font-medium transition-all text-sm mt-4 disabled:opacity-50 cursor-pointer active:scale-[0.98]"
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
                                    <h3 className="text-lg font-bold text-slate-900">Login Peserta</h3>
                                    <p className="text-slate-500 text-sm">Silakan masuk untuk akses ujian.</p>
                                </div>

                                <Link to="/login" className="block w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold transition text-sm">
                                    Masuk Sekarang
                                </Link>

                                <div className="pt-4 border-t border-slate-100">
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
                message="Apakah Anda yakin ingin keluar? Anda harus login kembali untuk mengakses ujian atau dashboard." 
                type="danger" 
                confirmText="Ya, Keluar" 
            />
        </PublicLayout>
    );
};

export default Home;
