import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useOutletContext, useNavigate } from 'react-router';
import { 
    Users, Activity, CheckCircle2, ShieldAlert, Target, Shapes, 
    RefreshCw, Video, Radio, FileDown, UserCheck, ClipboardList, Send, 
    Settings, Shield, FileText, SquareArrowOutUpRight, HelpCircle, ChevronUp as LucideChevronUp, Loader2
} from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence as FramerAnimatePresence } from 'framer-motion';

import api from '@/api/axios';
import { cn } from '@/utils/utils';
import { useAuth } from '@/context/AuthContext';
import { useAdminActions } from '@/hooks/useAdminActions';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { Button, Tooltip } from '@/components/ui';
import StatCard from '@/components/admin/StatCard';
import AdminTable from '@/components/admin/AdminTable';

const Dashboard = () => {
    const { askConfirmation, handleCopy, showProcessInfo, hasActiveTask } = useOutletContext();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [stats, setStats] = useState({
        total_participants: 0, active_exams: 0, completed_exams: 0,
        total_questions: 0, violation_count: 0, average_score: 0
    });
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [showScrollTop, setShowScrollTop] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const isFetching = useRef(false);

    const fetchData = useCallback(async (isManual = false, isAuto = false, isSilent = false) => {
        if (isFetching.current && !isSilent) return; // Silent update tetap boleh tembus
        isFetching.current = true;

        const toastId = "dashboard-fetch";
        
        // Aktifkan spinner utama HANYA jika bukan mode auto-refresh atau silent
        if (!isAuto && !isSilent) {
            setLoading(true);
        }

        // Toast untuk manual refresh ATAU loading pertama kali (bukan auto-refresh/silent)
        if (isManual || (!isInitialized && !isAuto && !isSilent)) {
            toast.loading("Memuat ringkasan data...", { toastId });
        }

        setIsError(false);
        try {
            // Ambil statistik dan data peserta secara PARALEL untuk kecepatan maksimal
            const [statsRes, studentsRes] = await Promise.all([
                api.get('/admin/stats'),
                api.get(`/admin/participants?page=1&per_page=5&status=all&sort_key=updated_at&sort_dir=desc&simple=true`)
            ]);

            setStats(statsRes.data);
            setData(studentsRes.data.data);
            
            if (isManual || (!isInitialized && !isAuto && !isSilent)) {
                toast.update(toastId, { render: "Ringkasan data berhasil dimuat.", type: "success", isLoading: false, autoClose: 2000 }); 
            }
            setIsInitialized(true);
        } catch (err) {
            setIsError(true);
            const errorMsg = "Gagal memuat data ringkasan.";
            if (isManual || (!isInitialized && !isAuto && !isSilent)) {
                toast.update(toastId, { render: errorMsg, type: "error", isLoading: false, autoClose: 3000 });
            } else if (!isAuto && !isSilent) {
                toast.error(errorMsg, { toastId });
            }
        } finally { 
            if (!isAuto && !isSilent) {
                setLoading(false);
            }
            isFetching.current = false;
        }
    }, [isInitialized]);

    useEffect(() => {
        // Berikan jeda sangat singkat agar ToastContainer siap (terutama setelah login)
        const timer = setTimeout(() => {
            fetchData();
        }, 100);
        return () => clearTimeout(timer);
    }, [fetchData]);

    // Handle Scroll for Back to Top
    useEffect(() => {
        const handleScroll = () => {
            const scrollContainer = document.querySelector('main');
            if (scrollContainer) {
                setShowScrollTop(scrollContainer.scrollTop > 400);
            }
        };
        const scrollContainer = document.querySelector('main');
        if (scrollContainer) {
            scrollContainer.addEventListener('scroll', handleScroll);
        }
        return () => scrollContainer?.removeEventListener('scroll', handleScroll);
    }, []);

    const scrollToTop = () => {
        const scrollContainer = document.querySelector('main');
        if (scrollContainer) {
            scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(false, true));
    const { deleteItem } = useAdminActions(() => fetchData(false, false, true));

    const handleSendResults = () => {
        askConfirmation(async () => {
            try {
                await api.post('/admin/participants/send-results');
                toast.success("Proses pengiriman dimulai! Laporan dikirim di latar belakang.");
            } catch (err) {
                toast.error(err.response?.data?.message || 'Gagal mengirim hasil.');
            }
        }, {
            title: 'Kirim Hasil Ujian?',
            message: (
                <>
                    Hasil ujian dan sertifikat akan dikirimkan ke <span className="font-semibold text-zinc-900">email seluruh peserta</span> yang lolos verifikasi. Pastikan <span className="font-semibold text-blue-600">data nilai dan ranking</span> sudah benar sebelum melanjutkan.
                </>
            ),
            type: 'info',
            confirmText: 'Ya, Kirim Sekarang'
        });
    };

    const handleExportCSV = async () => {
        try {
            toast.info("Sedang menyiapkan data...");
            const response = await api.get('/admin/participants/export', { 
                responseType: 'blob',
                headers: {
                    'Accept': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                }
            });
            
            if (response.data.type === 'application/json') {
                const text = await response.data.text();
                const errorData = JSON.parse(text);
                throw new Error(errorData.message || 'Gagal mengekspor data');
            }

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Data_Peserta_HECO_by_Himakes_${new Date().toISOString().split('T')[0]}.xlsx`);
            document.body.appendChild(link);
            link.click();
            
            setTimeout(() => {
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
            }, 100);
            
            toast.success("Data berhasil diekspor.");
        } catch (err) {
            console.error('Export error:', err);
            toast.error(err.message || "Gagal mengekspor data peserta.");
        }
    };

    // --- RENDER HELPERS FOR GUIDE ---
    
    const PageLink = ({ label, to }) => (
        <button 
            onClick={() => navigate(to)} 
            className="group inline-flex items-center gap-0.5 text-zinc-900 font-semibold hover:underline underline-offset-4 decoration-zinc-900 cursor-pointer"
        >
            Halaman {label}
            <SquareArrowOutUpRight size={11} className="text-zinc-400 group-hover:text-zinc-900 transition-colors ml-0.5" />
        </button>
    );

    const UIButton = ({ children, className }) => (
        <span className={cn("inline-flex items-center px-1.5 py-0.5 bg-zinc-100 border border-zinc-200 rounded text-[11px] font-semibold text-zinc-700 uppercase tracking-tight mx-0.5 shadow-sm whitespace-nowrap", className)}>
            {children}
        </span>
    );

    const safeData = Array.isArray(data) ? data : [];

    // Helper Translasi Istilah Teknis
    const translateAction = (action) => {
        const map = {
            'CREATE': 'Menambah',
            'UPDATE': 'Mengubah',
            'DELETE': 'Menghapus',
            'LOGIN': 'Masuk Akun',
            'LOGOUT': 'Keluar Akun',
            'RESET': 'Mereset Data',
            'SEND': 'Mengirim',
            'EXPORT': 'Ekspor Data',
            'TOGGLE': 'Ubah Status'
        };
        return map[action] || action;
    };

    const translateTarget = (target) => {
        const map = {
            'Category': 'Kategori',
            'Question': 'Soal',
            'AccessCode': 'Kode Akses',
            'Participant': 'Peserta',
            'Admin': 'Admin',
            'Settings': 'Pengaturan',
            'ExamResults': 'Hasil Ujian',
            'Violation': 'Pelanggaran'
        };
        return map[target] || target;
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Panel Pemantauan</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Sistem Kontrol & Manajemen HECO by Himakes</p>
                </div>
                <div className="flex items-center flex-wrap gap-3">
                    <Tooltip content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom" disabled={loading}>
                        <button 
                            onClick={toggleAutoRefresh} 
                            disabled={loading}
                            className={cn(
                                "flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait", 
                                isAutoRefresh ? "bg-red-600 text-white border-red-600 animate-pulse" : "bg-white text-zinc-400 border-zinc-200 enabled:hover:text-zinc-600",
                                !loading && "enabled:cursor-pointer"
                            )}
                        >
                            {isAutoRefresh ? (
                                <>
                                    <Radio size={16} className="animate-pulse" />
                                    <span className="whitespace-nowrap">LIVE NOW ({countdown}s)</span>
                                </>
                            ) : (
                                <>
                                    <Video size={16} />
                                    <span className="whitespace-nowrap">WATCH LIVE</span>
                                </>
                            )}
                        </button>
                    </Tooltip>
                    <Tooltip content="Refresh Data" side="bottom" disabled={loading}>
                        <Button 
                            variant="secondary" 
                            onClick={() => fetchData(true)} 
                            disabled={loading} 
                            className="h-10 w-10 p-0 bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm enabled:active:scale-95 disabled:cursor-wait"
                        >
                            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                        </Button>
                    </Tooltip>
                    <Tooltip content="Ekspor Data Peserta ke Excel" side="bottom" disabled={loading}>
                        <button 
                            disabled={loading}
                            onClick={handleExportCSV} 
                            className="h-10 w-10 flex items-center justify-center rounded-lg transition-all bg-emerald-600 text-white border border-emerald-600 shadow-sm enabled:cursor-pointer enabled:active:scale-95 enabled:hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-wait"
                        >
                            <FileDown size={18} />
                        </button>
                    </Tooltip>
                    <Tooltip content={hasActiveTask ? "Proses pengiriman sedang berjalan..." : "Kirim Hasil ke Email Peserta"} side="bottom" disabled={hasActiveTask || loading}>
                        <button 
                            onClick={handleSendResults} 
                            disabled={hasActiveTask || loading}
                            className={cn(
                                "h-10 w-10 flex items-center justify-center rounded-lg transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait",
                                "bg-blue-600 text-white border-blue-600 enabled:hover:bg-blue-700",
                                !(hasActiveTask || loading) && "enabled:cursor-pointer"
                            )}
                        >
                            <Send size={18} />
                        </button>
                    </Tooltip>
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                <StatCard label="Pendaftar" value={stats.total_participants} icon={Users} color="blue" onClick={() => navigate('/admin/participants')} info="Total peserta yang terdaftar." loading={loading} error={isError} />
                <StatCard label="Ujian Aktif" value={stats.active_exams} icon={Activity} color="amber" onClick={() => navigate('/admin/participants?status=in_progress')} info="Peserta sedang ujian saat ini." loading={loading} error={isError} />
                <StatCard label="Selesai" value={stats.completed_exams} icon={CheckCircle2} color="green" onClick={() => navigate('/admin/participants?status=submitted')} info="Peserta yang sudah kirim jawaban." loading={loading} error={isError} />
                <StatCard label="Pelanggar" value={stats.violation_count} icon={ShieldAlert} color="red" onClick={() => navigate('/admin/violations')} info="Peserta yang terdeteksi curang." loading={loading} error={isError} />
                <StatCard label="Skor Rata-rata" value={stats.average_score} icon={Target} suffix="Poin" color="indigo" info="Rata-rata nilai dari peserta selesai." onClick={() => navigate('/admin/results')} loading={loading} error={isError} />
                <StatCard label="Total Soal" value={stats.total_questions} icon={Shapes} color="zinc" onClick={() => navigate('/admin/questions')} info="Seluruh soal di bank soal." loading={loading} error={isError} />

                {user?.role === 'super_admin' && (
                    <>
                        <StatCard label="Total Admin" value={stats.total_admins} icon={UserCheck} color="cyan" onClick={() => navigate('/admin/admins')} info="Jumlah admin sistem yang aktif." loading={loading} error={isError} />
                        <StatCard label="Log Aktivitas" value={stats.total_logs} icon={ClipboardList} color="slate" onClick={() => navigate('/admin/audit-logs')} info="Rekaman jejak aktivitas sistem." loading={loading} error={isError} />
                    </>
                )}
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-zinc-900">Aktivitas Peserta Terbaru</h2>
                    <Button variant="ghost" size="sm" onClick={() => navigate('/admin/participants')} className="text-blue-600 hover:text-blue-700 font-bold text-xs uppercase tracking-wider">Lihat Semua</Button>
                </div>
                {data.length > 0 || loading ? (
                    <AdminTable
                        activeTab="dashboard"
                        loading={loading}
                        error={isError}
                        data={data}
                        currentPage={1}
                        itemsPerPage={5}
                        onDetail={(item) => navigate('/admin/participants', { state: { selectedItem: item } })}
                        onCopy={(text) => handleCopy(text, 'Kode Akses')}
                    />
                ) : (
                    <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-12 text-center">
                        <div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-3 border border-zinc-100">
                            <Users className="w-6 h-6 text-zinc-300" />
                        </div>
                        <p className="text-sm font-bold text-zinc-900">Belum Ada Aktivitas Peserta</p>
                        <p className="text-xs text-zinc-500 mt-1">Aktivitas pengerjaan ujian akan muncul di sini.</p>
                    </div>
                )}
            </div>

            {/* NEW SECTION: ADMIN ACTIVITY (SUPER ADMIN ONLY) */}
            {user?.role === 'super_admin' && (
                <div className="space-y-4 pt-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-zinc-900">Aktivitas Administrator Terbaru</h2>
                        <Button variant="ghost" size="sm" onClick={() => navigate('/admin/audit-logs')} className="text-blue-600 hover:text-blue-700 font-bold text-xs uppercase tracking-wider">Lihat Semua</Button>
                    </div>
                    {stats.recent_logs && stats.recent_logs.length > 0 ? (
                        <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                            <div className="w-full overflow-x-auto custom-scrollbar-x">
                                <table className="w-full text-left">
                                    <thead className="bg-zinc-50/50 border-b border-zinc-200 text-zinc-500 text-xs font-bold tracking-wider">
                                        <tr>
                                            <th className="px-6 py-4">Waktu</th>
                                            <th className="px-6 py-4">Admin</th>
                                            <th className="px-6 py-4 text-center">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    Aksi
                                                    <Tooltip content="Jenis tindakan yang dilakukan" side="top">
                                                        <HelpCircle size={12} className="text-zinc-400 cursor-help" />
                                                    </Tooltip>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4">Detail</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm divide-y divide-zinc-100">
                                        {stats.recent_logs.map((log) => (
                                            <tr key={log.id} className="hover:bg-zinc-50/50 transition-colors">
                                                <td className="px-6 py-4 text-xs text-zinc-500 font-medium whitespace-nowrap">
                                                    {new Date(log.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                                                </td>
                                                <td className="px-6 py-4 font-bold text-zinc-900 whitespace-nowrap">{log.user?.name || 'Sistem'}</td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={cn(
                                                        "inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border",
                                                        log.action === 'DELETE' ? "bg-red-50 text-red-600 border-red-100" : 
                                                        log.action === 'CREATE' ? "bg-green-50 text-green-600 border-green-100" : "bg-blue-50 text-blue-600 border-blue-100"
                                                    )}>
                                                        {translateAction(log.action)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-xs text-zinc-500 truncate max-w-[200px]">
                                                    <span className="font-bold text-zinc-400 mr-1">{translateTarget(log.target)}:</span>
                                                    {log.details}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : loading ? (
                        <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-12 text-center">
                            <div className="flex flex-col items-center gap-4 text-blue-600 animate-pulse">
                                <Loader2 size={32} className="animate-spin" />
                                <p className="font-bold text-xs text-zinc-400 uppercase tracking-widest">
                                    Sedang memuat aktivitas...
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-12 text-center">
                            <div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-3 border border-zinc-100">
                                <ClipboardList className="w-6 h-6 text-zinc-300" />
                            </div>
                            <p className="text-sm font-bold text-zinc-900">Log Aktivitas Kosong</p>
                            <p className="text-xs text-zinc-500 mt-1">Setiap tindakan admin akan tercatat di sini secara otomatis.</p>
                        </div>
                    )}
                </div>
            )}

            {/* PUSAT BANTUAN ADMIN - TIMELINE STYLE */}
            <div className="space-y-4 pt-4">
                <div className="flex flex-col gap-1">
                    <h2 className="text-xl font-semibold text-zinc-900">Alur Kerja Admin</h2>
                    <p className="text-sm text-zinc-500">Ikuti tahapan berikut untuk menjalankan ujian dengan lancar.</p>
                </div>

                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden p-6 sm:p-8">
                    <div className="relative">
                        <div className="hidden md:block absolute top-6 left-[16.66%] right-[16.66%] h-0.5 bg-zinc-100 -z-0 rounded-full">
                            <div className="h-full w-full bg-gradient-to-r from-blue-200 via-amber-200 to-emerald-200"></div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
                            
                            {/* STAGE 1: PERSIAPAN (BLUE) */}
                            <div className="relative flex flex-col gap-4">
                                <div className="w-12 h-12 aspect-square mx-auto rounded-full bg-blue-50 border-4 border-white ring-2 ring-blue-100 text-blue-600 flex items-center justify-center z-10 shadow-sm">
                                    <Settings size={20} />
                                </div>
                                <div className="flex flex-col h-full">
                                    <h3 className="font-semibold text-zinc-800 text-base mb-4 flex items-center justify-center text-center">1. Tahap Persiapan</h3>
                                    <ul className="text-sm text-zinc-600 space-y-4 leading-loose text-left">
                                        <li className="flex gap-3 items-start">
                                            <span className="text-blue-500 font-semibold mt-1">•</span>
                                            <span>Buka <PageLink label="Pengaturan" to="/admin/settings" /> and nyalakan opsi tombol <UIButton>Ujian Aktif</UIButton>.</span>
                                        </li>
                                        <li className="flex gap-3 items-start">
                                            <span className="text-blue-500 font-semibold mt-1">•</span>
                                            <span>Siapkan kategori & soal ujian di menu <PageLink label="Bank Soal" to="/admin/questions" />.</span>
                                        </li>
                                        <li className="flex gap-3 items-start">
                                            <span className="text-blue-500 font-semibold mt-1">•</span>
                                            <span>Buat kode akses di <PageLink label="Kode Akses" to="/admin/access-codes" />.</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            {/* STAGE 2: LIVE (AMBER) */}
                            <div className="relative flex flex-col gap-4">
                                <div className="w-12 h-12 aspect-square mx-auto rounded-full bg-amber-50 border-4 border-white ring-2 ring-amber-100 text-amber-600 flex items-center justify-center z-10 shadow-sm">
                                    <Shield size={20} />
                                </div>
                                <div className="flex flex-col h-full">
                                    <h3 className="font-semibold text-zinc-800 text-base mb-4 flex items-center justify-center text-center">2. Pengawasan Live</h3>
                                    <ul className="text-sm text-zinc-600 space-y-4 leading-loose text-left">
                                        <li className="flex gap-3 items-start">
                                            <span className="text-amber-500 font-semibold mt-1">•</span>
                                            <span>Pantau peserta di <PageLink label="Pelanggaran" to="/admin/violations" /> & aktifkan tombol <UIButton className="bg-red-50 border-red-200 text-red-600">WATCH LIVE</UIButton>.</span>
                                        </li>
                                        <li className="flex gap-3 items-start">
                                            <span className="text-amber-500 font-semibold mt-1">•</span>
                                            <span>Gunakan filter tombol <UIButton>Log Kejadian</UIButton> & klik tombol <UIButton>Lihat Bukti</UIButton> untuk cek foto.</span>
                                        </li>
                                        <li className="flex gap-3 items-start">
                                            <span className="text-amber-500 font-semibold mt-1">•</span>
                                            <span>Jika perlu, gunakan tombol <UIButton className="bg-zinc-800 text-white border-zinc-900">Reset</UIButton> untuk mengulang sesi.</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            {/* STAGE 3: SELESAI (EMERALD) */}
                            <div className="relative flex flex-col gap-4">
                                <div className="w-12 h-12 aspect-square mx-auto rounded-full bg-emerald-50 border-4 border-white ring-2 ring-emerald-100 text-emerald-600 flex items-center justify-center z-10 shadow-sm">
                                    <FileText size={20} />
                                </div>
                                <div className="flex flex-col h-full">
                                    <h3 className="font-semibold text-zinc-800 text-base mb-4 flex items-center justify-center text-center">3. Hasil & Laporan</h3>
                                    <ul className="text-sm text-zinc-600 space-y-4 leading-loose text-left">
                                        <li className="flex gap-3 items-start">
                                            <span className="text-emerald-500 font-semibold mt-1">•</span>
                                            <span>Tinjau skor pada tabel ringkasan di bawah atau detail lengkapnya di <PageLink label="Hasil Ujian" to="/admin/results" />.</span>
                                        </li>
                                        <li className="flex gap-3 items-start">
                                            <span className="text-emerald-500 font-semibold mt-1">•</span>
                                            <span>Unduh arsip data melalui tombol <UIButton className="bg-emerald-50 border-emerald-200 text-emerald-700">Ekspor Excel</UIButton> di pojok kanan atas halaman ini.</span>
                                        </li>
                                        <li className="flex gap-3 items-start">
                                            <span className="text-emerald-500 font-semibold mt-1">•</span>
                                            <span>Kirim hasil massal ke email peserta melalui tombol <UIButton className="bg-blue-600 text-white border-blue-700">Kirim</UIButton> di barisan menu atas.</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            </div>

            {/* FLOATING BACK TO TOP */}
            <FramerAnimatePresence>
                {showScrollTop && (
                    <motion.button
                        initial={{ opacity: 0, scale: 0.8, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.8, y: 20 }}
                        onClick={scrollToTop}
                        className="fixed bottom-8 right-8 z-[100] w-12 h-12 bg-zinc-900 text-white rounded-full shadow-2xl flex items-center justify-center cursor-pointer hover:bg-zinc-800 active:scale-95 transition-all"
                    >
                        <LucideChevronUp size={24} />
                    </motion.button>
                )}
            </FramerAnimatePresence>
        </div>
    );
};

export default Dashboard;
