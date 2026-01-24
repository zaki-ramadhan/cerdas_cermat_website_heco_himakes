import React, { useState, useEffect, useCallback } from 'react';
import { useOutletContext, useNavigate } from 'react-router';
import {
    Users, Activity, CheckCircle2, ShieldAlert, Target, Shapes,
    RefreshCw, Video, Radio, FileDown, UserCheck, ClipboardList, Send,
    Settings, Shield, FileText, SquareArrowOutUpRight
} from 'lucide-react';
import { toast } from 'react-toastify';

import api from '@/api/axios';
import { cn } from '@/utils/utils';
import { useAuth } from '@/context/AuthContext';
import { useAdminActions } from '@/hooks/useAdminActions';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { Button, Tooltip } from '@/components/ui';
import StatCard from '@/components/admin/StatCard';
import AdminTable from '@/components/admin/AdminTable';

const Dashboard = () => {
    const { askConfirmation, handleCopy, hasActiveTask } = useOutletContext();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [stats, setStats] = useState({
        total_participants: 0, active_exams: 0, completed_exams: 0,
        total_questions: 0, violation_count: 0, average_score: 0
    });
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);

    const fetchData = useCallback(async (isManual = false) => {
        setLoading(true);
        setIsError(false);
        try {
            const res = await api.get('/admin/stats');
            setStats(res.data);
            const studentsRes = await api.get(`/admin/participants?page=1&per_page=5&status=all&sort_key=created_at&sort_dir=desc`);
            setData(studentsRes.data.data);
            if (isManual === true) toast.success(<div className="text-left text-sm font-medium">Ringkasan data diperbarui.</div>);
        } catch (err) {
            setIsError(true);
            toast.error(<div className="text-left text-sm font-medium">Gagal memuat data ringkasan.</div>);
        } finally { setLoading(false); }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(false));
    const { deleteItem } = useAdminActions(fetchData);

    const handleSendResults = () => {
        askConfirmation(async () => {
            try {
                await api.post('/admin/participants/send-results');
                toast.success(
                    <div className="text-left text-sm font-medium">
                        Proses pengiriman dimulai!<br />
                        Laporan dikirim di latar belakang.
                    </div>
                );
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
            toast.info(<div className="text-left text-sm font-medium">Sedang menyiapkan data...<br/>Proses ini mungkin memakan waktu.</div>);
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
            
            toast.success(<div className="text-left text-sm font-medium">Data berhasil diekspor.</div>);
        } catch (err) {
            console.error('Export error:', err);
            toast.error(<div className="text-left text-sm font-medium">{err.message || "Gagal mengekspor data peserta."}</div>);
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

    if (loading && safeData.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] animate-pulse">
                <RefreshCw size={32} className="animate-spin text-zinc-400" />
                <p className="mt-4 text-zinc-500 font-medium">Memuat data dashboard...</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] border-2 border-dashed border-zinc-200 rounded-2xl bg-zinc-50/50 p-8">
                <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4 text-red-500">
                    <AlertCircle size={32} />
                </div>
                <h3 className="text-lg font-bold text-zinc-900">Gagal Memuat Dashboard</h3>
                <p className="text-sm text-zinc-500 text-center max-w-xs mt-2 mb-6">
                    Terjadi kendala saat menghubungi server. Pastikan koneksi internet Anda stabil.
                </p>
                <Button onClick={() => fetchData(true)} className="bg-zinc-900 text-white px-6">
                    Coba Lagi
                </Button>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Panel Pemantauan</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Sistem Kontrol & Manajemen HECO by Himakes</p>
                </div>
                <div className="flex items-center flex-wrap gap-3">
                    <Tooltip content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom">
                        <button onClick={toggleAutoRefresh} className={cn("flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm cursor-pointer active:scale-95", isAutoRefresh ? "bg-red-600 text-white border-red-600 animate-pulse" : "bg-white text-zinc-400 border-zinc-200 hover:text-zinc-600")}>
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
                    <Tooltip content="Refresh Data" side="bottom">
                        <Button variant="secondary" onClick={() => fetchData(true)} disabled={loading} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm cursor-pointer active:scale-95 disabled:opacity-50">
                            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                        </Button>
                    </Tooltip>
                    <Tooltip content="Ekspor Data Peserta ke Excel" side="bottom">
                        <button 
                            disabled={loading}
                            onClick={handleExportCSV} 
                            className="h-10 w-10 flex items-center justify-center rounded-lg transition-all bg-emerald-600 text-white border border-emerald-600 shadow-sm cursor-pointer active:scale-95 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <FileDown size={18} />
                        </button>
                    </Tooltip>
                    <Tooltip content={hasActiveTask ? "Proses pengiriman sedang berjalan..." : "Kirim Hasil ke Email Peserta"} side="bottom">
                        <button 
                            onClick={handleSendResults} 
                            disabled={hasActiveTask || loading}
                            className={cn(
                                "h-10 w-10 flex items-center justify-center rounded-lg transition-all border shadow-sm active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed",
                                !(hasActiveTask || loading) && "cursor-pointer",
                                hasActiveTask 
                                    ? "bg-zinc-100 text-zinc-400 border-zinc-200" 
                                    : "bg-blue-600 text-white border-blue-600 hover:bg-blue-700"
                            )}
                        >
                            <Send size={18} />
                        </button>
                    </Tooltip>
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                <StatCard label="Pendaftar" value={stats.total_participants} icon={Users} color="blue" onClick={() => navigate('/admin/participants')} info="Total peserta yang terdaftar." />
                <StatCard label="Ujian Aktif" value={stats.active_exams} icon={Activity} color="amber" onClick={() => navigate('/admin/participants?status=in_progress')} info="Peserta sedang ujian saat ini." />
                <StatCard label="Selesai" value={stats.completed_exams} icon={CheckCircle2} color="green" onClick={() => navigate('/admin/participants?status=submitted')} info="Peserta yang sudah kirim jawaban." />
                <StatCard label="Pelanggar" value={stats.violation_count} icon={ShieldAlert} color="red" onClick={() => navigate('/admin/violations')} info="Peserta yang terdeteksi curang." />
                <StatCard label="Skor Rata-rata" value={stats.average_score} icon={Target} suffix="Poin" color="indigo" info="Rata-rata nilai dari peserta selesai." onClick={() => navigate('/admin/results')} />
                <StatCard label="Total Soal" value={stats.total_questions} icon={Shapes} color="zinc" onClick={() => navigate('/admin/questions')} info="Seluruh soal di bank soal." />

                {user?.role === 'super_admin' && (
                    <>
                        <StatCard label="Total Admin" value={stats.total_admins} icon={UserCheck} color="cyan" onClick={() => navigate('/admin/admins')} info="Jumlah admin sistem yang aktif." />
                        <StatCard label="Log Aktivitas" value={stats.total_logs} icon={ClipboardList} color="slate" onClick={() => navigate('/admin/audit-logs')} info="Rekaman jejak aktivitas sistem." />
                    </>
                )}
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-zinc-900">Peserta Terbaru</h2>
                    <Button variant="ghost" size="sm" onClick={() => navigate('/admin/participants')} className="text-blue-600 hover:text-blue-700 font-bold text-xs uppercase tracking-wider">Lihat Semua</Button>
                </div>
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
            </div>

            {/* PUSAT BANTUAN ADMIN - TIMELINE STYLE */}
            <div className="space-y-4 pt-4">
                <div className="flex flex-col gap-1">
                    <h2 className="text-xl font-semibold text-zinc-900">Alur Kerja Admin</h2>
                    <p className="text-sm text-zinc-500">Ikuti tahapan berikut untuk menjalankan kuis dengan lancar.</p>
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
                                            <span>Buka <PageLink label="Pengaturan" to="/admin/settings" /> dan nyalakan opsi tombol <UIButton>Ujian Aktif</UIButton>.</span>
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
        </div>
    );
};

export default Dashboard;