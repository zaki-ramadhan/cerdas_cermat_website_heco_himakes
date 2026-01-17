import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { cn } from '../utils/utils';
import { 
    Plus, RefreshCw, Menu, X, Search, ChevronDown, ChevronLeft, ChevronRight,
    Filter, Check, Loader2, SortAsc, Users, Activity, CheckCircle2, ShieldAlert, Target, BookOpen, Mail, FileDown,
    Trash2, RotateCcw, CheckSquare, Video, Radio
} from 'lucide-react';
import { Button, Tooltip } from '../components/ui';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmModal from '../components/ConfirmModal';

// Components
import AdminSidebar from '../components/admin/AdminSidebar';
import StatCard from '../components/admin/StatCard';
import AdminTable from '../components/admin/AdminTable';
import DetailModal from '../components/admin/DetailModal';
import FormModal from '../components/admin/FormModal';

// Hooks
import { useAdminActions } from '../hooks/useAdminActions';

const AdminDashboard = () => {
    // --- STATES ---
    const [activeTab, setActiveTab] = useState('dashboard');
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true); 
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    
    const [stats, setStats] = useState({ 
        total_participants: 0, active_exams: 0, completed_exams: 0, 
        total_questions: 0, violation_count: 0, average_score: 0
    });
    const [data, setData] = useState([]);
    const [totalServerItems, setTotalServerItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterRef = useRef(null); 

    const [sortConfig, setSortConfig] = useState({ key: 'id', direction: 'desc' });
    const [isSortOpen, setIsSortOpen] = useState(false);
    const sortRef = useRef(null);

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(5);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    
    const [violationViewMode, setViolationViewMode] = useState('logs'); 
    const [isViewModeOpen, setIsViewModeOpen] = useState(false);
    const viewModeRef = useRef(null);

    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [confirmConfig, setConfirmConfig] = useState({ title: '', message: '', type: 'danger' });

    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({});
    const [categories, setCategories] = useState([]);
    const [loggingOut, setLoggingOut] = useState(false);
    const [isAutoRefresh, setIsAutoRefresh] = useState(false);
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);
    const [hasActiveTask, setHasActiveTask] = useState(false);
    const [activeJobsCount, setActiveJobsCount] = useState(0);
    const [isTaskAlertVisible, setIsTaskAlertVisible] = useState(true);
    
    const skipFilterResetRef = useRef(false);
    const { user, logout } = useAuth();

    // --- HELPERS ---
    const effectiveItemsPerPage = activeTab === 'dashboard' ? 5 : itemsPerPage;

    const checkQueueStatus = useCallback(async () => {
        try {
            const res = await api.get('/admin/queue-status');
            const isActive = res.data.active_jobs > 0;
            // Jika sebelumnya tidak ada task dan sekarang ada, tampilkan lagi alert-nya
            if (isActive && !hasActiveTask) setIsTaskAlertVisible(true);
            setHasActiveTask(isActive);
            setActiveJobsCount(res.data.active_jobs);
        } catch (err) { console.error(err); }
    }, [hasActiveTask]);

    const fetchCategories = useCallback(async () => {
        try {
            const res = await api.get('/admin/categories');
            setCategories(res.data);
        } catch (err) { console.error(err); }
    }, []);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setIsError(false);
        setData([]); 
        
        try {
            const serverSortKey = sortConfig.key === 'az' ? 'name' : 
                                 sortConfig.key === 'score' ? 'score' : 
                                 sortConfig.key === 'newest' ? 'created_at' : 'name';
            const serverSortDir = sortConfig.key === 'za' ? 'desc' : 
                                 sortConfig.key === 'oldest' ? 'asc' : 
                                 sortConfig.direction;

            if (activeTab === 'dashboard') {
                const res = await api.get('/admin/stats');
                setStats(res.data);
                const studentsRes = await api.get(`/admin/participants?page=${currentPage}&per_page=${effectiveItemsPerPage}&search=${searchTerm}&status=${filterStatus}&sort_key=${serverSortKey}&sort_dir=${serverSortDir}`);
                setData(studentsRes.data.data);
                setTotalServerItems(studentsRes.data.total);
            } else {
                const endpoint = activeTab === 'participants' ? `/admin/participants?page=${currentPage}&per_page=${effectiveItemsPerPage}&search=${searchTerm}&status=${filterStatus}&sort_key=${serverSortKey}&sort_dir=${serverSortDir}` : 
                               activeTab === 'questions' ? '/admin/questions' : 
                               activeTab === 'categories' ? '/admin/categories' :
                               activeTab === 'admins' ? '/admin/admins' :
                               activeTab === 'violations' ? '/admin/proctoring-logs' :
                               '/admin/access-codes';
                const res = await api.get(endpoint);
                
                if (activeTab === 'participants') {
                    setData(res.data.data);
                    setTotalServerItems(res.data.total);
                } else {
                    setData(res.data);
                    setTotalServerItems(res.data.length);
                }
            }
        } catch (err) { 
            setIsError(true);
            toast.error('Gagal memuat data'); 
        }
        finally { setLoading(false); }
    }, [activeTab, currentPage, effectiveItemsPerPage, searchTerm, filterStatus, sortConfig]);

    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);

    // --- EFFECTS ---
    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        checkQueueStatus();
        const interval = setInterval(checkQueueStatus, 15000); // Cek antrean tiap 15 detik
        return () => clearInterval(interval);
    }, [checkQueueStatus]);

    useEffect(() => {
        setSearchTerm('');
        if (!skipFilterResetRef.current) setFilterStatus('all');
        skipFilterResetRef.current = false;
        setSortConfig({ key: activeTab === 'participants' ? 'az' : 'newest', direction: 'asc' });
        setIsFilterOpen(false);
        setIsSortOpen(false);
        setIsViewModeOpen(false);
        setCurrentPage(1);
        // Reset Bulk Mode
        setIsBulkMode(false);
        setSelectedIds([]);
    }, [activeTab]);

    useEffect(() => {
        let interval;
        if (isAutoRefresh && !loading) {
            interval = setInterval(() => fetchData(), 30000);
        }
        return () => clearInterval(interval);
    }, [isAutoRefresh, loading, fetchData]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (filterRef.current && !filterRef.current.contains(event.target)) setIsFilterOpen(false);
            if (sortRef.current && !sortRef.current.contains(event.target)) setIsSortOpen(false);
            if (viewModeRef.current && !viewModeRef.current.contains(event.target)) setIsViewModeOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // --- HANDLERS ---
    const handleCopy = (text, label = "Teks") => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        toast.success(`${label} disalin`, { autoClose: 1500, hideProgressBar: true });
    };

    const handleDelete = (id) => {
        askConfirmation(async () => {
            await deleteItem(activeTab, id);
        }, {
            title: 'Konfirmasi Hapus',
            message: 'Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.',
            type: 'danger'
        });
    };

    const askConfirmation = (action, config) => {
        setConfirmAction(() => action);
        setConfirmConfig(config);
        setIsConfirmOpen(true);
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        const success = await createOrUpdate(activeTab, editMode, selectedItem?.id, formData);
        if (success) setIsModalOpen(false);
    };

    const openEditModal = (item) => {
        setSelectedItem(item);
        setEditMode(true);
        if (activeTab === 'questions') {
            setFormData({ category_id: item.category_id, question_text: item.question_text, points: item.points, image_url: item.image_url || '', options: item.options || [] });
        } else if (activeTab === 'categories') {
            setFormData({ name: item.name });
        } else if (activeTab === 'admins') {
            setFormData({ name: item.name, email: item.email, password: '' });
        } else {
            const formatForInput = (isoString) => isoString ? new Date(isoString).toISOString().slice(0, 16) : '';
            setFormData({ code: item.code, duration: item.duration, usage_limit: item.usage_limit, start_at: formatForInput(item.start_at), expires_at: formatForInput(item.expires_at) });
        }
        setIsModalOpen(true);
    };

    const openDetail = (item) => {
        setSelectedItem(item);
        setIsDetailModalOpen(true);
    };

    const handleCardClick = (tab, filter = 'all') => {
        if (filter !== 'all') skipFilterResetRef.current = true;
        setActiveTab(tab);
        setFilterStatus(filter);
        setCurrentPage(1);
    };

    // Reset bulk mode when changing page
    useEffect(() => {
        setIsBulkMode(false);
        setSelectedIds([]);
    }, [currentPage]);

    const toggleSelect = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const handleBulkAction = async (type) => {
        const actionText = type === 'delete' ? 'menghapus' : 'mereset';
        askConfirmation(async () => {
            const loadToast = toast.loading(`Sedang ${actionText} data...`);
            try {
                for (const id of selectedIds) {
                    await api.delete(`/admin/participants/reset/${id}`);
                }
                toast.update(loadToast, { render: `Berhasil ${actionText} ${selectedIds.length} data`, type: "success", isLoading: false, autoClose: 3000 });
                setSelectedIds([]);
                fetchData();
            } catch (err) {
                toast.update(loadToast, { render: `Gagal ${actionText} data`, type: "error", isLoading: false, autoClose: 3000 });
            }
        }, {
            title: `Aksi Masal: ${type === 'delete' ? 'Hapus' : 'Reset'}?`,
            message: `Anda akan ${actionText} ${selectedIds.length} data peserta sekaligus. Tindakan ini permanen.`,
            type: 'danger',
            confirmText: 'Ya, Lanjutkan'
        });
    };

    const handleExportCSV = async () => {
        try {
            const response = await api.get('/admin/participants/export', { responseType: 'blob' });
            // Gunakan MIME type untuk Excel .xlsx
            const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Data_Peserta_HECO_${new Date().toISOString().split('T')[0]}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove(); // Bersihkan element
            toast.success("Data berhasil diekspor ke Excel");
        } catch (err) {
            toast.error("Gagal mengekspor data");
        }
    };

    const handleSendResults = async () => {
        askConfirmation(async () => {
            const loadToast = toast.loading("Mendaftarkan antrean pengiriman...");
            try {
                const res = await api.post('/admin/participants/send-results');
                toast.update(loadToast, { 
                    render: res.data.message, 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 8000 
                });
            } catch (err) {
                toast.update(loadToast, { 
                    render: err.response?.data?.message || "Gagal memulai proses.", 
                    type: "error", 
                    isLoading: false, 
                    autoClose: 5000 
                });
            }
        }, {
            title: 'Kirim Hasil Ujian Massal?',
            message: 'Konfirmasi: Laporan akan diproses oleh antrean server secara otomatis. Anda tidak perlu menunggu di halaman ini dan bisa melanjutkan pekerjaan lain. Email berisi PDF & Excel akan dikirimkan satu per satu ke seluruh peserta.',
            footerNote: 'Catatan: Jika angka antrean tidak berkurang, pastikan layanan "Queue Worker" di server telah diaktifkan.',
            type: 'info',
            confirmText: 'Ya, Jalankan Pengiriman Otomatis'
        });
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        await logout();
        setLoggingOut(false);
    };

    // --- MEMOS ---
    const processedFilteredData = useMemo(() => {
        if (!Array.isArray(data)) return [];
        if (activeTab === 'dashboard' || activeTab === 'participants') return data;
        let result = [...data];
        if (activeTab === 'violations' && violationViewMode === 'summary') {
            const grouped = data.reduce((acc, log) => {
                const email = log.email;
                if (!acc[email]) acc[email] = { id: `summary-${log.email}`, name: log.name, email: log.email, total_violations: 0, last_incident: log.created_at, logs: [] };
                if (log.event_type !== 'periodic_snapshot') acc[email].total_violations += 1;
                if (new Date(log.created_at) > new Date(acc[email].last_incident)) acc[email].last_incident = log.created_at;
                acc[email].logs.push(log);
                return acc;
            }, {});
            result = Object.values(grouped);
        }
        if (searchTerm) {
            const s = searchTerm.toLowerCase();
            result = result.filter(item => {
                if (activeTab === 'admins' || activeTab === 'violations') return item.name?.toLowerCase().includes(s) || item.email?.toLowerCase().includes(s);
                if (activeTab === 'questions') return item.question_text?.toLowerCase().includes(s);
                if (activeTab === 'access-codes') return item.code?.toLowerCase().includes(s);
                if (activeTab === 'categories') return item.name?.toLowerCase().includes(s);
                return true;
            });
        }
        if (filterStatus !== 'all') {
            result = result.filter(item => {
                if (activeTab === 'access-codes') return (item.usage_limit > 0 && item.usage_count >= item.usage_limit) ? filterStatus === 'full' : filterStatus !== 'full';
                if (activeTab === 'questions') return item.category_id.toString() === filterStatus;
                if (activeTab === 'violations' && violationViewMode === 'logs') return item.event_type === filterStatus;
                return true;
            });
        }
        if (sortConfig.key) {
            result.sort((a, b) => {
                let aVal, bVal;
                if (sortConfig.key === 'newest') { aVal = new Date(b.created_at || 0); bVal = new Date(a.created_at || 0); }
                else if (sortConfig.key === 'oldest') { aVal = new Date(a.created_at || 0); bVal = new Date(b.created_at || 0); }
                else if (sortConfig.key === 'az' || sortConfig.key === 'za') {
                    const mainKey = activeTab === 'questions' ? 'question_text' : (activeTab === 'access-codes' ? 'code' : 'name');
                    aVal = (a[mainKey] || '').toLowerCase(); bVal = (b[mainKey] || '').toLowerCase();
                    if (sortConfig.key === 'za') [aVal, bVal] = [bVal, aVal];
                }
                return aVal < bVal ? -1 : (aVal > bVal ? 1 : 0);
            });
        }
        return result;
    }, [data, searchTerm, activeTab, filterStatus, sortConfig, violationViewMode]);

    const isServerPaginated = activeTab === 'participants' || activeTab === 'dashboard';
    const { paginatedData, totalPages, totalDisplayItems } = useMemo(() => {
        const total = isServerPaginated ? totalServerItems : processedFilteredData.length;
        const pages = Math.max(1, Math.ceil(total / effectiveItemsPerPage));
        const pData = isServerPaginated ? processedFilteredData : processedFilteredData.slice((currentPage - 1) * effectiveItemsPerPage, currentPage * effectiveItemsPerPage);
        return { paginatedData: pData, totalPages: pages, totalDisplayItems: total };
    }, [isServerPaginated, totalServerItems, processedFilteredData, effectiveItemsPerPage, currentPage]);

    const currentFilterOptions = useMemo(() => {
        if (activeTab === 'participants' || activeTab === 'dashboard') return [{ value: 'all', label: 'Semua Status' }, { value: 'in_progress', label: 'Sedang Mengerjakan' }, { value: 'submitted', label: 'Selesai Ujian' }, { value: 'violation', label: 'Terindikasi Curang' }, { value: 'idle', label: 'Belum Mulai' }];
        if (activeTab === 'access-codes') return [{ value: 'all', label: 'Semua Kode' }, { value: 'available', label: 'Kuota Tersedia' }, { value: 'full', label: 'Kuota Penuh' }];
        if (activeTab === 'questions') return [{ value: 'all', label: 'Semua Kategori' }, ...categories.map(c => ({ value: c.id.toString(), label: c.name }))];
        if (activeTab === 'violations') return [{ value: 'all', label: 'Semua Kejadian' }, { value: 'tab_switch', label: 'Pindah Tab' }, { value: 'fullscreen_exit', label: 'Keluar Fullscreen' }, { value: 'window_blur', label: 'Fokus Hilang' }, { value: 'periodic_snapshot', label: 'Auto Snapshot' }];
        return [{ value: 'all', label: 'Semua Data' }];
    }, [activeTab, categories]);

    const sortOptions = [{ value: 'newest', label: 'Data Terbaru' }, { value: 'oldest', label: 'Data Terlama' }, { value: 'az', label: 'Abjad A-Z' }, { value: 'za', label: 'Abjad Z-A' }];

    return (
        <div className="flex h-screen bg-white text-zinc-900 font-sans antialiased overflow-hidden">
            <AdminSidebar 
                activeTab={activeTab} setActiveTab={setActiveTab} isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed} user={user} loggingOut={loggingOut} hasActiveTask={hasActiveTask}
                onLogout={() => askConfirmation(handleLogout, { title: 'Konfirmasi Keluar', message: 'Apakah Anda yakin ingin mengakhiri sesi ini? Sesi administrasi Anda akan segera ditutup untuk menjaga keamanan data.', type: 'warning', confirmText: 'Ya, Keluar Sesi' })}
            />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[#F4F4F5]">
                <header className="md:hidden h-16 border-b border-zinc-200 px-4 flex items-center justify-between bg-white shrink-0 z-40">
                    <div className="flex items-center gap-3"><img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" /><span className="text-zinc-900 font-bold">Heco Admin</span></div>
                    <Button variant="outline" size="icon" onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}><Menu size={20} /></Button>
                </header>
                <main className="flex-1 overflow-y-auto p-6 md:p-10 scroll-smooth">
                    <div className="max-w-7xl mx-auto space-y-8">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                            <div>
                                <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">{activeTab === 'dashboard' ? 'Panel Pemantauan' : activeTab === 'participants' ? 'Daftar Peserta' : activeTab === 'questions' ? 'Bank Soal' : activeTab === 'categories' ? 'Kategori Soal' : activeTab === 'access-codes' ? 'Manajemen Kode Akses' : activeTab === 'admins' ? 'Manajemen Administrator' : activeTab === 'violations' ? 'Log Pelanggaran' : 'Dasbor Admin'}</h1>
                                <p className="text-sm text-zinc-500 mt-1 font-medium">Sistem Kontrol & Manajemen HECO 2026</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <Tooltip content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom">
                                    <button onClick={() => setIsAutoRefresh(!isAutoRefresh)} className={cn("flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm cursor-pointer active:scale-95", isAutoRefresh ? "bg-red-600 text-white border-red-600" : "bg-white text-zinc-400 border-zinc-200 hover:text-zinc-600")}>
                                        {isAutoRefresh ? (
                                            <>
                                                <Radio size={16} className="animate-pulse" />
                                                <span>LIVE NOW</span>
                                            </>
                                        ) : (
                                            <>
                                                <Video size={16} />
                                                <span>WATCH LIVE</span>
                                            </>
                                        )}
                                    </button>
                                </Tooltip>
                                <Tooltip content="Ekspor Data ke Excel" side="bottom">
                                    <button onClick={handleExportCSV} className="h-10 w-10 flex items-center justify-center rounded-lg transition-all bg-emerald-600 text-white border border-emerald-600 shadow-sm cursor-pointer active:scale-95 hover:bg-emerald-700">
                                        <FileDown size={18} />
                                    </button>
                                </Tooltip>
                                <Tooltip content="Refresh Data" side="bottom">
                                    <Button variant="secondary" onClick={fetchData} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm cursor-pointer active:scale-95"><RefreshCw size={18} className={loading ? "animate-spin" : ""} /></Button>
                                </Tooltip>
                                {activeTab === 'participants' && data.length > 0 && (
                                    <Button 
                                        onClick={handleSendResults} 
                                        disabled={hasActiveTask}
                                        size="sm" 
                                        className="h-10 px-5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 shadow-sm cursor-pointer active:scale-95 disabled:bg-blue-400 disabled:cursor-not-allowed"
                                    >
                                        {hasActiveTask ? (
                                            <>
                                                <Loader2 size={18} className="mr-2 animate-spin" />
                                                Mengirim...
                                            </>
                                        ) : (
                                            <>
                                                <Mail size={18} className="mr-2" />
                                                Kirim Hasil
                                            </>
                                        )}
                                    </Button>
                                )}
                                {activeTab !== 'dashboard' && activeTab !== 'participants' && activeTab !== 'violations' && <Button onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} size="sm" className="h-10 px-5 bg-zinc-900 text-white rounded-lg font-semibold hover:bg-zinc-800 shadow-sm cursor-pointer active:scale-95"><Plus size={18} className="mr-2" /> Tambah</Button>}
                            </div>
                        </div>
                        {activeTab === 'dashboard' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                <StatCard label="Pendaftar" value={stats.total_participants} icon={Users} color="blue" onClick={() => handleCardClick('participants')} />
                                <StatCard label="Ujian Aktif" value={stats.active_exams} icon={Activity} color="amber" onClick={() => handleCardClick('participants', 'in_progress')} />
                                <StatCard label="Selesai" value={stats.completed_exams} icon={CheckCircle2} color="green" onClick={() => handleCardClick('participants', 'submitted')} />
                                <StatCard label="Pelanggar" value={stats.violation_count} icon={ShieldAlert} color="red" onClick={() => handleCardClick('participants', 'violation')} />
                                <StatCard label="Rata-rata Skor" value={stats.average_score} icon={Target} suffix="Poin" color="indigo" info="Dihitung dari rata-rata poin seluruh peserta yang telah selesai." />
                                <StatCard label="Total Soal" value={stats.total_questions} icon={BookOpen} color="zinc" onClick={() => handleCardClick('questions')} />
                            </div>
                        )}
                        <div className="space-y-6 pt-2">
                            <div className="flex flex-col sm:flex-row justify-end items-center gap-3">
                                {(activeTab === 'participants' || activeTab === 'dashboard') && (
                                    <button onClick={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-full sm:w-auto justify-between cursor-pointer active:scale-[0.98]", isBulkMode ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                                        <div className="flex items-center gap-2"><CheckSquare size={16} className={isBulkMode ? "text-blue-600" : "text-zinc-400"} /><span>Pilih Banyak</span></div>
                                    </button>
                                )}
                                {activeTab === 'violations' && (
                                    <div ref={viewModeRef} className="relative w-full sm:w-auto">
                                        <button onClick={() => setIsViewModeOpen(!isViewModeOpen)} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-full sm:w-auto justify-between cursor-pointer active:scale-[0.98]", isViewModeOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                                            <span>Tampilan: {violationViewMode === 'logs' ? 'Riwayat' : 'Pelanggar'}</span><ChevronDown size={14} className={cn("transition-transform", isViewModeOpen && "rotate-180")} />
                                        </button>
                                        {isViewModeOpen && (
                                            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                                <button onClick={() => { setViolationViewMode('logs'); setIsViewModeOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 transition-colors flex items-center justify-between", violationViewMode === 'logs' ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>Riwayat {violationViewMode === 'logs' && <Check size={14} />}</button>
                                                <button onClick={() => { setViolationViewMode('summary'); setIsViewModeOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 transition-colors flex items-center justify-between", violationViewMode === 'summary' ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>Pelanggar {violationViewMode === 'summary' && <Check size={14} />}</button>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <div ref={sortRef} className="relative w-full sm:w-auto">
                                    <button onClick={() => setIsSortOpen(!isSortOpen)} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-full sm:w-auto justify-between cursor-pointer active:scale-95", isSortOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                                        <div className="flex items-center gap-2"><SortAsc size={16} /> {sortOptions.find(o => o.value === sortConfig.key)?.label || 'Sortir'}</div><ChevronDown size={14} className={cn("transition-transform", isSortOpen && "rotate-180")} />
                                    </button>
                                    {isSortOpen && (
                                        <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                            {sortOptions.map((opt) => (<button key={opt.value} onClick={() => { setSortConfig({ key: opt.value, direction: 'asc' }); setIsSortOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between", sortConfig.key === opt.value ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>{opt.label}{sortConfig.key === opt.value && <Check size={14} />}</button>))}
                                        </div>
                                    )}
                                </div>
                                <div ref={filterRef} className="relative w-full sm:w-auto">
                                    <button onClick={() => setIsFilterOpen(!isFilterOpen)} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-full sm:w-auto justify-between cursor-pointer active:scale-95", isFilterOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                                        <div className="flex items-center gap-2"><Filter size={16} /> {currentFilterOptions.find(o => o.value === filterStatus)?.label || 'Filter'}</div><ChevronDown size={14} className={cn("transition-transform", isFilterOpen && "rotate-180")} />
                                    </button>
                                    {isFilterOpen && (
                                        <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                            {currentFilterOptions.map((opt) => (<button key={opt.value} onClick={() => { setFilterStatus(opt.value); setIsFilterOpen(false); setCurrentPage(1); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between", filterStatus === opt.value ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>{opt.label}{filterStatus === opt.value && <Check size={14} />}</button>))}
                                        </div>
                                    )}
                                </div>
                                <div className="relative flex-1 sm:w-72"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} /><input type="text" placeholder="Cari data..." className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />{searchTerm && <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full hover:bg-zinc-200 text-zinc-500 cursor-pointer active:scale-95"><X size={12} /></button>}</div>
                            </div>

                            {/* Floating Bulk Action Bar */}
                            <AnimatePresence>
                                {selectedIds.length > 0 && (
                                    <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} className="fixed bottom-2 left-1/2 -translate-x-1/2 z-50 w-fit">
                                        <div className="bg-zinc-900/90 backdrop-blur-md text-white px-6 py-3 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-6">
                                            <div className="flex flex-col space-y-1"><span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 leading-none">Terpilih</span><span className="text-sm font-bold">{selectedIds.length} Peserta</span></div>
                                            <div className="h-8 w-px bg-zinc-700" />
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => handleBulkAction('reset')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-amber-500 hover:text-white transition-all font-bold text-xs cursor-pointer active:scale-90"><RotateCcw size={14} /> Reset Data</button>
                                                <button onClick={() => handleBulkAction('delete')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-red-600 hover:text-white transition-all font-bold text-xs cursor-pointer active:scale-90"><Trash2 size={14} /> Hapus Akun</button>
                                            </div>
                                            <button onClick={() => setSelectedIds([])} className="p-2 hover:bg-white/10 rounded-full transition-colors cursor-pointer" title="Batal"><X size={18} className="text-zinc-400" /></button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Global Task Status Pill - Simplified & Refined */}
                            <AnimatePresence>
                                {hasActiveTask && isTaskAlertVisible && (
                                    <motion.div 
                                        initial={{ y: 20, opacity: 0 }} 
                                        animate={{ y: 0, opacity: 1 }} 
                                        exit={{ y: 20, opacity: 0 }} 
                                        className="fixed bottom-2 right-4 z-[60] select-none"
                                    >
                                        <div className="bg-white/90 backdrop-blur-md border border-zinc-200 shadow-[0_10px_40px_rgba(0,0,0,0.08)] rounded-2xl p-5 flex items-center gap-4 min-w-[300px] overflow-hidden relative group">
                                            {/* Close Button */}
                                            <button 
                                                onClick={() => setIsTaskAlertVisible(false)}
                                                className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-full transition-all cursor-pointer opacity-0 group-hover:opacity-100"
                                                title="Sembunyikan"
                                            >
                                                <X size={14} />
                                            </button>

                                            {/* Shimmer Effect Sweep */}
                                            <motion.div 
                                                initial={{ left: "-150%" }}
                                                animate={{ left: "150%" }}
                                                transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut", repeatDelay: 1 }}
                                                className="absolute top-0 h-full w-32 bg-gradient-to-r from-transparent via-zinc-400/5 to-transparent skew-x-[-20deg]"
                                            />

                                            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
                                                <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100">
                                                    <Loader2 size={20} className="animate-spin" />
                                                </div>
                                            </div>
                                            
                                            <div className="flex-1">
                                                <p className="text-[15px] font-bold text-zinc-900 tracking-tight leading-none">Mengirim Laporan...</p>
                                                <p className="text-[11px] text-zinc-500 font-medium mt-2 leading-relaxed">
                                                    {activeJobsCount} email tersisa di antrean server.
                                                </p>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <AdminTable activeTab={activeTab} loading={loading} error={isError} violationViewMode={violationViewMode} data={paginatedData} currentPage={currentPage} itemsPerPage={effectiveItemsPerPage} isBulkMode={isBulkMode} selectedIds={selectedIds} onSelect={toggleSelect} onCopy={handleCopy} onDetail={openDetail} onEdit={openEditModal} onDelete={handleDelete} />
                            <div className="flex flex-col lg:flex-row items-center justify-between py-6 px-4 gap-6 bg-zinc-50/50 border-t border-zinc-100 rounded-b-xl">
                                <div className="text-sm text-zinc-500 font-medium order-2 lg:order-1">
                                    Menampilkan <span className="text-zinc-900 font-bold">{(currentPage - 1) * effectiveItemsPerPage + 1}</span> - <span className="text-zinc-900 font-bold">{Math.min(currentPage * effectiveItemsPerPage, totalDisplayItems)}</span> dari <span className="text-zinc-900 font-bold">{totalDisplayItems}</span> data
                                </div>
                                {activeTab !== 'dashboard' && (
                                    <div className="flex items-center gap-3 order-1 lg:order-2 bg-white px-4 py-2 rounded-xl border border-zinc-200 shadow-sm">
                                        <p className="text-[11px] font-extrabold text-zinc-400 uppercase tracking-wider">Baris:</p>
                                        <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }} className="bg-transparent text-zinc-900 text-sm font-bold outline-none cursor-pointer hover:text-blue-600 transition-colors">
                                            {[5, 10, 20, 25].map(num => <option key={num} value={num}>{num}</option>)}
                                        </select>
                                    </div>
                                )}
                                <div className="flex items-center gap-2 order-3">
                                    <Button disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p - 1)} variant="secondary" size="sm" className="h-9 w-9 p-0 rounded-lg border-zinc-200 cursor-pointer active:scale-90"><ChevronLeft size={16} /></Button>
                                    <div className="flex items-center gap-1.5 mx-1">
                                        {[...Array(totalPages)].map((_, i) => {
                                            if (totalPages > 5) {
                                                if (i + 1 !== 1 && i + 1 !== totalPages && Math.abs(currentPage - (i + 1)) > 1) {
                                                    if (Math.abs(currentPage - (i + 1)) === 2) return <span key={`ellipsis-${i}`} className="text-zinc-300">...</span>;
                                                    return null;
                                                }
                                            }
                                            return <button key={`pagination-page-${i}`} onClick={() => setCurrentPage(i+1)} className={cn("h-9 w-9 rounded-lg text-sm font-bold transition-all border shadow-sm cursor-pointer active:scale-90", currentPage === i+1 ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-500 border-zinc-200 hover:border-zinc-400")}>{i+1}</button>
                                        })}
                                    </div>
                                    <Button disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)} variant="secondary" size="sm" className="h-9 w-9 p-0 rounded-lg border-zinc-200 cursor-pointer active:scale-90"><ChevronRight size={16} /></Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
            <ConfirmModal isOpen={isConfirmOpen} onClose={() => setIsConfirmOpen(false)} onConfirm={() => { setIsConfirmOpen(false); confirmAction(); }} {...confirmConfig} />
            <DetailModal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} activeTab={activeTab} selectedItem={selectedItem} />
            <FormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} activeTab={activeTab} editMode={editMode} formData={formData} setFormData={setFormData} categories={categories} onSubmit={handleFormSubmit} />
        </div>
    );
};

export default AdminDashboard;