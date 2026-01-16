import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { cn } from '../utils/utils';
import { 
    Plus, RefreshCw, Menu, X, Search, ChevronDown, ChevronLeft, ChevronRight,
    Filter, Check, Loader2, SortAsc, Users, Activity, CheckCircle2, ShieldAlert, Target, BookOpen, Mail
} from 'lucide-react';
import { Button } from '../components/ui';
import { toast } from 'react-toastify';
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
    const itemsPerPage = 7;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    
    // View Mode for Violations
    const [violationViewMode, setViolationViewMode] = useState('logs'); 
    const [isViewModeOpen, setIsViewModeOpen] = useState(false);
    const viewModeRef = useRef(null);

    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [confirmConfig, setConfirmConfig] = useState({ title: '', message: '', type: 'danger' });

    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({});
    const [categories, setCategories] = useState([]);

    const { user, logout } = useAuth();
    const { deleteItem, createOrUpdate } = useAdminActions(() => fetchData());

    // --- EFFECTS ---
    useEffect(() => {
        setSearchTerm('');
        setFilterStatus('all');
        setSortConfig({ key: 'id', direction: 'desc' });
        setIsFilterOpen(false);
        setIsSortOpen(false);
        setIsViewModeOpen(false);
        fetchData();
        fetchCategories();
        setCurrentPage(1);
    }, [activeTab]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (filterRef.current && !filterRef.current.contains(event.target)) setIsFilterOpen(false);
            if (sortRef.current && !sortRef.current.contains(event.target)) setIsSortOpen(false);
            if (viewModeRef.current && !viewModeRef.current.contains(event.target)) setIsViewModeOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // --- DATA FETCHING ---
    const fetchData = async () => {
        setLoading(true);
        setIsError(false);
        try {
            if (activeTab === 'dashboard') {
                const res = await api.get('/admin/stats');
                setStats(res.data);
                const studentsRes = await api.get('/admin/participants');
                setData(studentsRes.data);
            } else {
                const endpoint = activeTab === 'participants' ? '/admin/participants' : 
                               activeTab === 'questions' ? '/admin/questions' : 
                               activeTab === 'categories' ? '/admin/categories' :
                               activeTab === 'admins' ? '/admin/admins' :
                               activeTab === 'violations' ? '/admin/proctoring-logs' :
                               '/admin/access-codes';
                const res = await api.get(endpoint);
                setData(res.data);
            }
        } catch (err) { 
            setIsError(true);
            toast.error('Gagal memuat data'); 
        }
        finally { setLoading(false); }
    };

    const fetchCategories = async () => {
        try {
            const res = await api.get('/admin/categories');
            setCategories(res.data);
        } catch (err) { console.error(err); }
    };

    // --- LOGIC HELPERS ---
    const handleCopy = (text, label = "Teks") => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        toast.success(`${label} disalin`, { autoClose: 1500, hideProgressBar: true });
    };

    const askConfirmation = (action, config) => {
        setConfirmAction(() => action);
        setConfirmConfig(config);
        setIsConfirmOpen(true);
    };

    const handleDelete = (id) => {
        askConfirmation(() => deleteItem(activeTab, id), {
            title: 'Hapus Data?',
            message: 'Tindakan ini tidak dapat dibatalkan. Data akan dihapus permanen dari sistem.',
            type: 'danger'
        });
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
            setFormData({ 
                category_id: item.category_id, 
                question_text: item.question_text, 
                points: item.points,
                image_url: item.image_url || '' 
            });
        } else if (activeTab === 'categories') {
            setFormData({ name: item.name });
        } else if (activeTab === 'admins') {
            setFormData({ name: item.name, email: item.email, password: '' });
        } else {
            setFormData({ code: item.code, duration: item.duration, usage_limit: item.usage_limit });
        }
        setIsModalOpen(true);
    };

    const openDetail = (item) => {
        setSelectedItem(item);
        setIsDetailModalOpen(true);
    };

    const handleCardClick = (tab, filter = 'all') => {
        setActiveTab(tab);
        setFilterStatus(filter);
        setCurrentPage(1);
    };

    const handleSendResults = async () => {
        askConfirmation(async () => {
            const loadToast = toast.loading("Sedang mengirimkan hasil ujian...");
            try {
                const res = await api.post('/admin/participants/send-results');
                toast.update(loadToast, { 
                    render: "Hasil ujian berhasil dikirim ke seluruh peserta.", 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 5000 
                });
            } catch (err) {
                toast.update(loadToast, { 
                    render: err.response?.data?.message || "Gagal mengirimkan hasil.", 
                    type: "error", 
                    isLoading: false, 
                    autoClose: 5000 
                });
            }
        }, {
            title: 'Kirim Hasil Ujian?',
            message: 'Sistem akan mengirimkan hasil nilai dan laporan transparansi ke seluruh peserta yang telah menyelesaikan ujian.',
            type: 'info',
            confirmText: 'Ya, Kirim Sekarang'
        });
    };

    // --- SORT & FILTER LOGIC ---
    const filteredData = useMemo(() => {
        if (!Array.isArray(data)) return [];
        let processedData = [...data];

        // --- SPECIAL AGGREGATION FOR VIOLATIONS SUMMARY MODE ---
        if (activeTab === 'violations' && violationViewMode === 'summary') {
            const grouped = data.reduce((acc, log) => {
                const email = log.email;
                if (!acc[email]) {
                    acc[email] = {
                        id: `summary-${log.email}`, // unique key
                        name: log.name,
                        email: log.email,
                        total_violations: 0,
                        last_incident: log.created_at,
                        logs: []
                    };
                }
                if (log.event_type !== 'periodic_snapshot') {
                    acc[email].total_violations += 1;
                }
                if (new Date(log.created_at) > new Date(acc[email].last_incident)) {
                    acc[email].last_incident = log.created_at;
                }
                acc[email].logs.push(log);
                return acc;
            }, {});

            processedData = Object.values(grouped).sort((a, b) => b.total_violations - a.total_violations);
        }

        if (searchTerm) {
            const s = searchTerm.toLowerCase();
            processedData = processedData.filter(item => {
                if (activeTab === 'participants' || activeTab === 'dashboard' || activeTab === 'admins' || activeTab === 'violations') return item.name?.toLowerCase().includes(s) || item.email?.toLowerCase().includes(s);
                if (activeTab === 'questions') return item.question_text?.toLowerCase().includes(s);
                if (activeTab === 'access-codes') return item.code?.toLowerCase().includes(s);
                if (activeTab === 'categories') return item.name?.toLowerCase().includes(s);
                return true;
            });
        }

        if (filterStatus !== 'all') {
            processedData = processedData.filter(item => {
                if (activeTab === 'participants' || activeTab === 'dashboard') {
                    const status = item.latest_exam_attempt?.status;
                    if (filterStatus === 'in_progress') return status === 'in_progress';
                    if (filterStatus === 'submitted') return status === 'submitted' || status === 'forced_submitted';
                    if (filterStatus === 'violation') return item.latest_exam_attempt?.proctoring_logs_count > 0;
                    if (filterStatus === 'idle') return !status; 
                }
                if (activeTab === 'access-codes') {
                    const isFull = item.usage_limit > 0 && item.usage_count >= item.usage_limit;
                    return filterStatus === 'full' ? isFull : !isFull;
                }
                if (activeTab === 'questions') return item.category_id.toString() === filterStatus;
                if (activeTab === 'violations' && violationViewMode === 'logs') return item.event_type === filterStatus;
                return true;
            });
        }

        if (sortConfig.key) {
            processedData.sort((a, b) => {
                let aVal, bVal;
                const key = sortConfig.key;
                if (key === 'newest') { aVal = b.id || b.created_at; bVal = a.id || a.created_at; }
                else if (key === 'oldest') { aVal = a.id || a.created_at; bVal = b.id || b.created_at; }
                else if (key === 'az' || key === 'za') {
                    const mainKey = activeTab === 'questions' ? 'question_text' : (activeTab === 'access-codes' ? 'code' : 'name');
                    aVal = (a[mainKey] || '').toLowerCase();
                    bVal = (b[mainKey] || '').toLowerCase();
                    if (key === 'za') [aVal, bVal] = [bVal, aVal];
                }
                if (aVal < bVal) return -1;
                if (aVal > bVal) return 1;
                return 0;
            });
        }
        return processedData;
    }, [data, searchTerm, activeTab, filterStatus, sortConfig, violationViewMode]);

    const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    const currentFilterOptions = useMemo(() => {
        if (activeTab === 'participants' || activeTab === 'dashboard') {
            return [
                { value: 'all', label: 'Semua Status' },
                { value: 'in_progress', label: 'Sedang Mengerjakan' },
                { value: 'submitted', label: 'Selesai Ujian' },
                { value: 'violation', label: 'Terindikasi Curang' },
                { value: 'idle', label: 'Belum Mulai' }
            ];
        }
        if (activeTab === 'access-codes') {
            return [
                { value: 'all', label: 'Semua Kode' },
                { value: 'available', label: 'Kuota Tersedia' },
                { value: 'full', label: 'Kuota Penuh' }
            ];
        }
        if (activeTab === 'questions') {
            return [{ value: 'all', label: 'Semua Kategori' }, ...categories.map(c => ({ value: c.id.toString(), label: c.name }))];
        }
        if (activeTab === 'violations') {
            return [
                { value: 'all', label: 'Semua Kejadian' },
                { value: 'tab_switch', label: 'Pindah Tab' },
                { value: 'fullscreen_exit', label: 'Keluar Fullscreen' },
                { value: 'window_blur', label: 'Fokus Hilang' },
                { value: 'periodic_snapshot', label: 'Auto Snapshot' }
            ];
        }
        return [{ value: 'all', label: 'Semua Data' }];
    }, [activeTab, categories]);

    const sortOptions = [
        { value: 'newest', label: 'Data Terbaru' },
        { value: 'oldest', label: 'Data Terlama' },
        { value: 'az', label: 'Abjad A-Z' },
        { value: 'za', label: 'Abjad Z-A' }
    ];

    return (
        <div className="flex h-screen bg-white text-zinc-900 font-sans antialiased overflow-hidden">
            <AdminSidebar 
                activeTab={activeTab} 
                setActiveTab={setActiveTab} 
                isCollapsed={isSidebarCollapsed} 
                setIsCollapsed={setIsSidebarCollapsed} 
                user={user} 
                onLogout={() => askConfirmation(logout, { title: 'Keluar Akun?', message: 'Sesi Anda akan berakhir.', type: 'warning' })}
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
                                <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
                                    {activeTab === 'dashboard' ? 'Panel Pemantauan' : activeTab === 'participants' ? 'Daftar Peserta' : activeTab === 'questions' ? 'Bank Soal' : activeTab === 'categories' ? 'Kategori Soal' : activeTab === 'access-codes' ? 'Manajemen Kode Akses' : activeTab === 'admins' ? 'Manajemen Administrator' : activeTab === 'violations' ? 'Log Pelanggaran' : 'Dasbor Admin'}
                                </h1>
                                <p className="text-sm text-zinc-500 mt-1 font-medium">Sistem Kontrol & Manajemen HECO 2026</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <Button variant="secondary" onClick={fetchData} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm">
                                    <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                                </Button>
                                {activeTab === 'participants' && data.length > 0 && (
                                    <Button onClick={handleSendResults} size="sm" className="h-10 px-5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 shadow-sm transition-all">
                                        <Mail size={18} className="mr-2" /> Kirim Hasil Masal
                                    </Button>
                                )}
                                {activeTab !== 'dashboard' && activeTab !== 'participants' && activeTab !== 'violations' && (
                                    <Button onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} size="sm" className="h-10 px-5 bg-zinc-900 text-white rounded-lg font-semibold hover:bg-zinc-800 shadow-sm">
                                        <Plus size={18} className="mr-2" /> Tambah Data
                                    </Button>
                                )}
                            </div>
                        </div>

                        {activeTab === 'dashboard' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                <StatCard label="Pendaftar" value={stats.total_participants} icon={Users} color="blue" onClick={() => handleCardClick('participants')} />
                                <StatCard label="Ujian Aktif" value={stats.active_exams} icon={Activity} color="amber" onClick={() => handleCardClick('participants', 'in_progress')} />
                                <StatCard label="Selesai" value={stats.completed_exams} icon={CheckCircle2} color="green" onClick={() => handleCardClick('participants', 'submitted')} />
                                <StatCard label="Pelanggar" value={stats.violation_count} icon={ShieldAlert} color="red" onClick={() => handleCardClick('violations')} />
                                <StatCard label="Rata-rata Skor" value={stats.average_score} icon={Target} suffix="%" color="indigo" />
                                <StatCard label="Total Soal" value={stats.total_questions} icon={BookOpen} color="zinc" onClick={() => handleCardClick('questions')} />
                            </div>
                        )}

                        <div className="space-y-6 pt-2">
                            <div className="flex flex-col sm:flex-row justify-end items-center gap-3">
                                {activeTab === 'violations' && (
                                    <div ref={viewModeRef} className="relative w-full sm:w-auto">
                                        <button onClick={() => setIsViewModeOpen(!isViewModeOpen)} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-lg shadow-sm text-sm font-medium transition-colors w-full sm:w-auto justify-between", isViewModeOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                                            <div className="flex items-center gap-2">Tampilan: {violationViewMode === 'logs' ? 'Riwayat' : 'Pelanggar'}</div><ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isViewModeOpen && "rotate-180")} />
                                        </button>
                                        {isViewModeOpen && (
                                            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                                <button onClick={() => { setViolationViewMode('logs'); setIsViewModeOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 transition-colors flex items-center justify-between", violationViewMode === 'logs' ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>Riwayat {violationViewMode === 'logs' && <Check size={14} />}</button>
                                                <button onClick={() => { setViolationViewMode('summary'); setIsViewModeOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 transition-colors flex items-center justify-between", violationViewMode === 'summary' ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>Pelanggar {violationViewMode === 'summary' && <Check size={14} />}</button>
                                            </div>
                                        )}
                                    </div>
                                )}
                                {/* SORT */}
                                <div ref={sortRef} className="relative w-full sm:w-auto">
                                    <button onClick={() => setIsSortOpen(!isSortOpen)} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-lg shadow-sm text-sm font-medium transition-colors w-full sm:w-auto justify-between", isSortOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                                        <div className="flex items-center gap-2"><SortAsc size={16} /> {sortOptions.find(o => o.value === sortConfig.key)?.label || 'Sortir'}</div><ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isSortOpen && "rotate-180")} />
                                    </button>
                                    {isSortOpen && (
                                        <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                            {sortOptions.map((opt) => (<button key={opt.value} onClick={() => { setSortConfig({ key: opt.value, direction: 'asc' }); setIsSortOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 transition-colors flex items-center justify-between", sortConfig.key === opt.value ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>{opt.label}{sortConfig.key === opt.value && <Check size={14} />}</button>))}
                                        </div>
                                    )}
                                </div>
                                {/* FILTER */}
                                <div ref={filterRef} className="relative w-full sm:w-auto">
                                    <button onClick={() => setIsFilterOpen(!isFilterOpen)} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-lg shadow-sm text-sm font-medium transition-colors w-full sm:w-auto justify-between", isFilterOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                                        <div className="flex items-center gap-2"><Filter size={16} /> {currentFilterOptions.find(o => o.value === filterStatus)?.label || 'Filter'}</div><ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isFilterOpen && "rotate-180")} />
                                    </button>
                                    {isFilterOpen && (
                                        <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                            {currentFilterOptions.map((opt) => (<button key={opt.value} onClick={() => { setFilterStatus(opt.value); setIsFilterOpen(false); setCurrentPage(1); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 transition-colors flex items-center justify-between", filterStatus === opt.value ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>{opt.label}{filterStatus === opt.value && <Check size={14} />}</button>))}
                                        </div>
                                    )}
                                </div>
                                {/* SEARCH */}
                                <div className="relative flex-1 sm:w-72"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} /><input type="text" placeholder="Cari data..." className="bg-white border border-zinc-200 rounded-lg py-2.5 pl-10 pr-10 text-sm w-full focus:ring-2 focus:ring-zinc-900/5 outline-none font-medium shadow-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />{searchTerm && <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full hover:bg-zinc-200 text-zinc-500"><X size={12} /></button>}</div>
                            </div>

                            <AdminTable 
                                activeTab={activeTab} 
                                loading={loading} 
                                error={isError}
                                violationViewMode={violationViewMode}
                                data={paginatedData} 
                                currentPage={currentPage} 
                                itemsPerPage={itemsPerPage} 
                                onCopy={handleCopy} 
                                onDetail={openDetail} 
                                onEdit={openEditModal} 
                                onDelete={handleDelete} 
                            />

                            <div className="flex items-center justify-between py-4 px-1">
                                <p className="text-xs font-bold text-zinc-400 uppercase">Hal {currentPage} / {totalPages || 1}</p>
                                <div className="flex items-center gap-1.5">
                                    <Button disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p - 1)} variant="secondary" size="sm" className="w-8 h-8 p-0"><ChevronLeft size={14} /></Button>
                                    <div className="flex items-center gap-1 mx-2">
                                        {[...Array(totalPages)].map((_, i) => (
                                            <button key={i+1} onClick={() => setCurrentPage(i+1)} className={cn("w-8 h-8 rounded-lg text-xs font-bold transition-all border", currentPage === i+1 ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-500 border-zinc-200 hover:bg-zinc-50")}>{i+1}</button>
                                        ))}
                                    </div>
                                    <Button disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)} variant="secondary" size="sm" className="w-8 h-8 p-0"><ChevronRight size={14} /></Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </main>
            </div>

            <ConfirmModal isOpen={isConfirmOpen} onClose={() => setIsConfirmOpen(false)} onConfirm={() => { setIsConfirmOpen(false); confirmAction(); }} {...confirmConfig} />
            <DetailModal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} activeTab={activeTab} selectedItem={selectedItem} />
            <FormModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                activeTab={activeTab} 
                editMode={editMode} 
                formData={formData} 
                setFormData={setFormData} 
                categories={categories} 
                onSubmit={handleFormSubmit} 
            />
        </div>
    );
};

export default AdminDashboard;
