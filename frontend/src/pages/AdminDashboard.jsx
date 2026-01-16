import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { cn } from '../utils/utils';
import { 
    LayoutDashboard, Users, BookOpen, Key, 
    Plus, Trash2, RefreshCw, Menu, X, 
    LogOut, Search, Bell, ChevronDown,
    CheckCircle2, AlertCircle, Clock,
    Trophy, UserX, GraduationCap,
    Calendar, Eye, Edit2,
    FileText, Layers, ChevronLeft, ChevronRight,
    Settings, Activity, ShieldAlert, Monitor, Smartphone, Target,
    Inbox, Info
} from 'lucide-react';
import { Card, CardHeader, CardContent, Button, Input, Label, Badge } from '../components/ui';
import { toast } from 'react-toastify';
import ConfirmModal from '../components/ConfirmModal';

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [stats, setStats] = useState({ 
        total_participants: 0, 
        active_exams: 0, 
        completed_exams: 0, 
        total_questions: 0,
        violation_count: 0,
        average_score: 0
    });
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 7;

    // Modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    
    // Confirmation States
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [confirmConfig, setConfirmConfig] = useState({ title: '', message: '', type: 'danger' });

    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({});
    const [categories, setCategories] = useState([]);

    const { user, logout } = useAuth();

    useEffect(() => {
        fetchData();
        fetchCategories();
        setCurrentPage(1);
    }, [activeTab]);

    const fetchData = async () => {
        setLoading(true);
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
                               '/admin/access-codes';
                const res = await api.get(endpoint);
                setData(res.data);
            }
        } catch (err) { toast.error('Gagal sinkronisasi data'); }
        finally { setLoading(false); }
    };

    const fetchCategories = async () => {
        try {
            const res = await api.get('/admin/categories');
            setCategories(res.data);
        } catch (err) { console.error(err); }
    };

    // Generic Confirmation Trigger
    const askConfirmation = (action, config) => {
        setConfirmAction(() => action);
        setConfirmConfig(config);
        setIsConfirmOpen(true);
    };

    const handleLogoutWithConfirm = () => {
        askConfirmation(logout, {
            title: 'Keluar Akun?',
            message: 'Sesi Anda akan berakhir. Pastikan semua pekerjaan telah disimpan.',
            type: 'warning',
            confirmText: 'Keluar Sekarang'
        });
    };

    const handleDeleteWithConfirm = (id) => {
        askConfirmation(async () => {
            try {
                const url = activeTab === 'questions' ? `/admin/questions/${id}` : 
                            activeTab === 'access-codes' ? `/admin/access-codes/${id}` : 
                            activeTab === 'categories' ? `/admin/categories/${id}` :
                            `/admin/participants/reset/${id}`;
                await api.delete(url);
                toast.success('Data berhasil dihapus');
                fetchData();
            } catch (err) { toast.error(err.response?.data?.message || 'Gagal menghapus data'); }
        }, {
            title: 'Hapus Data?',
            message: 'Tindakan ini tidak dapat dibatalkan. Data akan dihapus permanen dari sistem.',
            type: 'danger'
        });
    };

    const handleCreateOrUpdate = async (e) => {
        e.preventDefault();
        const loadToast = toast.loading("Memproses data...");
        try {
            let url = `/admin/${activeTab === 'access-codes' ? 'access-codes' : activeTab}`;
            const payload = { ...formData };
            
            if (activeTab === 'questions' && !editMode) {
                if (!payload.options || payload.options.length < 2) {
                    toast.update(loadToast, { render: "Minimal 2 opsi diperlukan", type: "warning", isLoading: false, autoClose: 3000 });
                    return;
                }
            }

            if (editMode) {
                await api.put(`${url}/${selectedItem.id}`, payload);
                toast.update(loadToast, { render: "Data diperbarui!", type: "success", isLoading: false, autoClose: 3000 });
            } else {
                await api.post(url, payload);
                toast.update(loadToast, { render: "Data ditambahkan!", type: "success", isLoading: false, autoClose: 3000 });
            }
            setIsModalOpen(false);
            setEditMode(false);
            setFormData({});
            fetchData();
        } catch (err) { 
            toast.update(loadToast, { render: "Gagal memproses data", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    const openEditModal = (item) => {
        setSelectedItem(item);
        setEditMode(true);
        if (activeTab === 'questions') {
            setFormData({ category_id: item.category_id, question_text: item.question_text, points: item.points });
        } else if (activeTab === 'categories') {
            setFormData({ name: item.name });
        } else {
            setFormData({ code: item.code, duration: item.duration, usage_limit: item.usage_limit });
        }
        setIsModalOpen(true);
    };

    const filteredData = useMemo(() => {
        if (!Array.isArray(data)) return [];
        const s = searchTerm.toLowerCase();
        return data.filter(item => {
            if (activeTab === 'participants' || activeTab === 'dashboard') return item.name?.toLowerCase().includes(s) || item.email?.toLowerCase().includes(s);
            if (activeTab === 'questions') return item.question_text?.toLowerCase().includes(s);
            if (activeTab === 'access-codes') return item.code?.toLowerCase().includes(s);
            if (activeTab === 'categories') return item.name?.toLowerCase().includes(s);
            return true;
        });
    }, [data, searchTerm, activeTab]);

    const totalPages = Math.ceil(filteredData.length / itemsPerPage);
    const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const renderPageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(
                <button
                    key={i}
                    onClick={() => setCurrentPage(i)}
                    className={cn(
                        "w-8 h-8 rounded-lg text-xs font-bold transition-all",
                        currentPage === i 
                            ? "bg-zinc-900 text-white shadow-sm" 
                            : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
                    )}
                >
                    {i}
                </button>
            );
        }
        return pages;
    };

    const handleOptionChange = (index, field, value) => {
        const newOptions = [...(formData.options || [{ option_text: '', is_correct: false }, { option_text: '', is_correct: false }, { option_text: '', is_correct: false }, { option_text: '', is_correct: false }])];
        field === 'is_correct' ? newOptions.forEach((opt, i) => opt.is_correct = i === index) : newOptions[index][field] = value;
        setFormData({ ...formData, options: newOptions });
    };

    const openDetail = (item) => {
        setSelectedItem(item);
        setIsDetailModalOpen(true);
    };

    const calculateDuration = (start, end) => {
        if (!start || !end) return null;
        const diff = Math.abs(new Date(end) - new Date(start));
        const minutes = Math.floor(diff / 60000);
        const seconds = ((diff % 60000) / 1000).toFixed(0);
        return `${minutes}m ${seconds}s`;
    };

    return (
        <div className="min-h-screen bg-[#F8F9FA] flex flex-col text-zinc-900 font-sans antialiased overflow-hidden">
            {/* Header */}
            <header className="h-16 border-b border-zinc-200 px-8 flex items-center justify-between bg-white shrink-0 z-50 shadow-sm">
                <div className="flex items-center gap-8">
                    <div className="flex items-center gap-3 text-lg font-bold tracking-tighter">
                        <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" />
                        <span className="text-zinc-900 font-bold">Heco <span className="text-blue-600">Admin</span></span>
                    </div>
                    <nav className="hidden md:flex items-center gap-1">
                        <TopNavLink active={activeTab === 'dashboard'} label="Ringkasan" onClick={() => setActiveTab('dashboard')} />
                        <TopNavLink active={activeTab === 'participants'} label="Peserta" onClick={() => setActiveTab('participants')} />
                        <TopNavLink active={activeTab === 'questions'} label="Bank Soal" onClick={() => setActiveTab('questions')} />
                        <TopNavLink active={activeTab === 'categories'} label="Kategori" onClick={() => setActiveTab('categories')} />
                        <TopNavLink active={activeTab === 'access-codes'} label="Kode Akses" onClick={() => setActiveTab('access-codes')} />
                    </nav>
                </div>
                <div className="flex items-center gap-4">
                    <button onClick={handleLogoutWithConfirm} className="p-2 text-zinc-400 hover:text-red-600 transition-colors" title="Keluar"><LogOut size={20} /></button>
                    <div className="w-9 h-9 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center overflow-hidden">
                        <img src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=random`} className="w-full h-full object-cover" />
                    </div>
                </div>
            </header>

            <main className="flex-1 overflow-y-auto bg-[#F8F9FA] p-8 md:p-12 scroll-smooth">
                <div className="max-w-7xl mx-auto space-y-10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight text-zinc-900 capitalize">{activeTab === 'dashboard' ? 'Panel Pemantauan' : activeTab.replace('-', ' ')}</h1>
                            <p className="text-sm text-zinc-500 mt-1 font-medium opacity-70 tracking-wide">Sistem Kontrol & Manajemen HECO 2026</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Button variant="secondary" onClick={fetchData} className="h-10 w-10 p-0 border-zinc-200 transition-transform active:scale-90"><RefreshCw size={18} className={loading ? "animate-spin" : ""} /></Button>
                            {activeTab !== 'dashboard' && activeTab !== 'participants' && (
                                <Button onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} size="sm" className="h-10 px-5 bg-zinc-900 text-white rounded-lg font-semibold hover:bg-zinc-800 shadow-sm transition-all">
                                    <Plus size={18} className="mr-2" /> Tambah Data
                                </Button>
                            )}
                        </div>
                    </div>

                    {activeTab === 'dashboard' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <StatCard label="Pendaftar" value={stats.total_participants} icon={Users} color="blue" />
                            <StatCard label="Ujian Aktif" value={stats.active_exams} icon={Activity} color="amber" />
                            <StatCard label="Selesai" value={stats.completed_exams} icon={CheckCircle2} color="green" />
                            <StatCard label="Pelanggar" value={stats.violation_count} icon={ShieldAlert} color="red" />
                            <StatCard label="Rata-rata" value={stats.average_score} icon={Target} suffix="%" color="indigo" />
                            <StatCard label="Total Soal" value={stats.total_questions} icon={BookOpen} color="zinc" />
                        </div>
                    )}

                    <div className="space-y-6 pt-4">
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                            <h3 className="text-lg font-semibold text-zinc-900">Daftar Entri ({filteredData.length})</h3>
                            <div className="relative group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-blue-600 transition-colors" size={16} />
                                <input type="text" placeholder="Filter data..." className="bg-white border border-zinc-200 rounded-lg py-2 pl-10 pr-4 text-sm w-64 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all shadow-sm font-medium" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                            </div>
                        </div>

                        <div className="border border-zinc-200 rounded-xl overflow-hidden bg-white shadow-sm">
                            <table className="w-full text-left">
                                <thead className="bg-zinc-50/50 border-b border-zinc-200 text-zinc-500 text-xs font-bold uppercase tracking-widest">
                                    <tr>
                                        <th className="px-8 py-4">Identifikasi</th>
                                        <th className="px-8 py-4">Kategori / Status</th>
                                        <th className="px-8 py-4">{activeTab === 'access-codes' ? 'Penggunaan' : 'Metrik Skor'}</th>
                                        <th className="px-8 py-4 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="text-sm divide-y divide-zinc-100">
                                    {loading ? (
                                        <tr><td colSpan="4" className="p-20 text-center text-zinc-400 italic">Syncing with server...</td></tr>
                                    ) : paginatedData.map((item) => (
                                        <tr key={item.id} className="hover:bg-blue-50/10 transition-colors group">
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-4">
                                                    <div className="relative w-10 h-10 rounded bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0 overflow-hidden text-zinc-400 shadow-sm">
                                                        {item.avatar ? <img src={item.avatar} className="w-full h-full object-cover" /> : <span className="font-bold text-sm">{(item.name || item.code || 'R').charAt(0)}</span>}
                                                        {item.latest_exam_attempt?.proctoring_logs_count > 0 && <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full animate-pulse" />}
                                                    </div>
                                                    <div><p className="font-semibold text-zinc-900 leading-tight mb-0.5">{item.name || item.code || item.question_text?.substring(0, 40) + '...'}</p><p className="text-xs text-zinc-400 font-normal">{item.email || (item.options?.length + ' opsi terpasang')}</p></div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5"><Badge className="bg-white border-zinc-200 text-zinc-500 font-medium text-[11px] h-6 px-3 shadow-none uppercase">{item.latest_exam_attempt?.status || item.category?.name || 'Aktif'}</Badge></td>
                                            <td className="px-8 py-5 text-zinc-600 font-medium text-sm">{activeTab === 'access-codes' ? `${item.usage_count}/${item.usage_limit || '∞'}` : `${item.latest_exam_attempt?.score || item.points || 0}%`}</td>
                                            <td className="px-8 py-5 text-right">
                                                <div className="flex justify-end gap-1.5">
                                                    <button onClick={() => openDetail(item)} className="p-2 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-600 hover:text-white transition-all"><Eye size={16} /></button>
                                                    {(activeTab !== 'participants') && (<button onClick={() => openEditModal(item)} className="p-2 bg-zinc-50 text-zinc-600 rounded-md hover:bg-zinc-900 hover:text-white transition-all"><Edit2 size={16} /></button>)}
                                                    <button onClick={() => handleDeleteWithConfirm(item.id)} className="p-2 bg-red-50 text-red-500 rounded-md hover:bg-red-600 hover:text-white transition-all"><Trash2 size={16} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex items-center justify-between py-6 px-6 bg-white border-t border-zinc-100 rounded-b-xl">
                            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Halaman {currentPage} dari {totalPages || 1}</p>
                            <div className="flex items-center gap-1.5">
                                <Button disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p - 1)} variant="secondary" size="sm" className="w-9 h-9 p-0 border-zinc-200 shadow-none"><ChevronLeft size={16} /></Button>
                                <div className="flex items-center gap-1 mx-2">{renderPageNumbers()}</div>
                                <Button disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)} variant="secondary" size="sm" className="w-8 h-8 p-0 border-zinc-200 shadow-none"><ChevronRight size={16} /></Button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <ConfirmModal 
                isOpen={isConfirmOpen} 
                onClose={() => setIsConfirmOpen(false)} 
                onConfirm={() => { setIsConfirmOpen(false); confirmAction(); }} 
                {...confirmConfig}
            />

            {/* Modal Detail */}
            {isDetailModalOpen && selectedItem && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <Card className="relative w-full max-w-lg bg-white shadow-2xl rounded-xl border border-zinc-200 animate-in zoom-in-95 duration-200 overflow-hidden">
                        <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/30">
                            <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-widest">Inspeksi Data</h3>
                            <button onClick={() => setIsDetailModalOpen(false)} className="text-zinc-400 hover:text-zinc-900 transition-colors"><X size={22} /></button>
                        </div>
                        <div className="p-8 space-y-6">
                            {/* Detailed content remained same as before for better readability */}
                            <div className="flex items-center gap-5 pb-6 border-b border-zinc-50">
                                <div className="w-16 h-16 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-2xl font-bold text-blue-600 shadow-inner overflow-hidden">
                                    {selectedItem.avatar ? <img src={selectedItem.avatar} className="w-full h-full object-cover" /> : <span className="font-black">{(selectedItem.name || selectedItem.code || 'Q').charAt(0)}</span>}
                                </div>
                                <div className="flex-1 min-w-0"><h4 className="text-xl font-bold text-zinc-900 truncate">{selectedItem.name || selectedItem.code || 'Objek Sistem'}</h4><p className="text-xs font-medium text-zinc-400 truncate">{selectedItem.email || 'Ref: ' + selectedItem.id}</p></div>
                            </div>
                            {activeTab === 'participants' ? (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className={cn("p-4 rounded-xl border", selectedItem.latest_exam_attempt ? "bg-blue-50 border-blue-100" : "bg-zinc-50 border-zinc-100 opacity-60")}>
                                            <p className="text-[10px] font-bold text-zinc-400 uppercase mb-1">Skor Akhir</p>
                                            <div className="flex items-baseline gap-1"><span className={cn("text-2xl font-black", selectedItem.latest_exam_attempt ? "text-blue-700" : "text-zinc-400")}>{selectedItem.latest_exam_attempt?.score || 0}</span><span className="text-xs font-bold text-zinc-400">%</span></div>
                                        </div>
                                        <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100"><p className="text-[10px] font-bold text-zinc-400 uppercase mb-1">Durasi</p><p className="text-sm font-bold text-zinc-800">{calculateDuration(selectedItem.latest_exam_attempt?.started_at, selectedItem.latest_exam_attempt?.submitted_at) || "-"}</p></div>
                                    </div>
                                    {!selectedItem.latest_exam_attempt ? (
                                        <div className="bg-zinc-50 border border-zinc-100 p-6 rounded-xl flex flex-col items-center text-center gap-3"><Inbox size={32} className="text-zinc-300" /><p className="text-xs font-bold text-zinc-500 uppercase">Belum Ada Data Ujian</p></div>
                                    ) : (
                                        <div className="grid grid-cols-3 gap-3">
                                            <div className="text-center p-3 bg-zinc-50 rounded-lg border border-zinc-100"><Target size={14} className="mx-auto text-green-500 mb-1" /><p className="text-xs font-bold text-zinc-800">{selectedItem.latest_exam_attempt.correct_answers_count || 0}</p></div>
                                            <div className="text-center p-3 bg-zinc-50 rounded-lg border border-zinc-100"><ShieldAlert size={14} className="mx-auto text-red-500 mb-1" /><p className="text-xs font-bold text-zinc-800">{selectedItem.latest_exam_attempt.proctoring_logs_count || 0}</p></div>
                                            <div className="text-center p-3 bg-zinc-50 rounded-lg border border-zinc-100">{selectedItem.latest_exam_attempt.device_type === 'mobile' ? <Smartphone size={14} className="mx-auto text-zinc-500 mb-1" /> : <Monitor size={14} className="mx-auto text-zinc-500 mb-1" />}<p className="text-xs font-bold text-zinc-800 capitalize">{selectedItem.latest_exam_attempt.device_type || 'PC'}</p></div>
                                        </div>
                                    )}
                                </div>
                            ) : null}
                                            <div className="flex items-center gap-4 mt-8">
                                <Button onClick={() => setIsDetailModalOpen(false)} className="w-full bg-[#18181b] text-white rounded-lg h-12 font-bold shadow-sm transition-all hover:bg-zinc-900">TUTUP INSPEKSI</Button>
                            </div>
                        </div>
                    </Card>
                </div>
            )}

            {/* Modal CRUD */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/20 backdrop-blur-sm animate-in fade-in duration-200">
                    <Card className="relative w-full max-w-lg bg-white shadow-2xl rounded-xl border border-zinc-200 animate-in zoom-in-95 duration-200 overflow-hidden">
                        <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/30">
                            <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-widest">{editMode ? 'Perbarui' : 'Tambah'} {activeTab}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-zinc-900 transition-colors"><X size={22} /></button>
                        </div>
                        <form onSubmit={handleCreateOrUpdate} className="p-8 space-y-6">
                            {/* Forms remained consistent but with toast triggers */}
                            {activeTab === 'categories' && (<div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Nama Kategori</Label><Input value={formData.name || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11 font-medium text-sm focus:border-blue-500" placeholder="Misal: Kedokteran" onChange={(e) => setFormData({...formData, name: e.target.value})} required /></div>)}
                            {activeTab === 'questions' && (
                                <div className="space-y-5">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Kategori</Label><select value={formData.category_id || ''} className="w-full bg-gray-50 border border-zinc-200 rounded-lg h-11 px-4 text-sm focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 outline-none" onChange={(e) => setFormData({...formData, category_id: e.target.value})} required>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                                        <div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Poin</Label><Input type="number" value={formData.points || 1} className="bg-gray-50 border-zinc-200 h-11" onChange={(e) => setFormData({...formData, points: e.target.value})} /></div>
                                    </div>
                                    <div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Soal</Label><textarea value={formData.question_text || ''} className="w-full bg-gray-50 border border-zinc-200 rounded-lg p-4 font-medium text-sm min-h-[100px] resize-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 outline-none" placeholder="Tulis soal..." onChange={(e) => setFormData({...formData, question_text: e.target.value})} required /></div>
                                    {!editMode && (
                                        <div className="space-y-3 pt-2">
                                            <Label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Pilihan Jawaban</Label>
                                            {[0,1,2,3].map(idx => (
                                                <div key={idx} className="flex items-center gap-3">
                                                    <input type="radio" name="correct" checked={formData.options?.[idx]?.is_correct} onChange={() => handleOptionChange(idx, 'is_correct', true)} className="w-4 h-4 text-zinc-900 focus:ring-zinc-900 border-zinc-300" />
                                                    <Input placeholder={`Jawaban ${String.fromCharCode(65+idx)}`} className="bg-gray-50 border-zinc-200 h-10 px-4 text-xs" onChange={(e) => handleOptionChange(idx, 'option_text', e.target.value)} required />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                            <Button type="submit" className="w-full bg-[#18181b] text-white rounded-lg h-12 font-bold shadow-md hover:bg-zinc-900 transition-all active:scale-[0.98]">{editMode ? 'UPDATE DATA' : 'SIMPAN DATA'}</Button>
                        </form>
                    </Card>
                </div>
            )}
        </div>
    );
};

const TopNavLink = ({ active, label, onClick }) => (
    <button onClick={onClick} className={cn("px-4 py-2 text-sm font-semibold rounded-lg transition-all outline-none", active ? "bg-zinc-100 text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50")}>{label}</button>
);

const StatCard = ({ label, value, icon: Icon, color, suffix = "" }) => {
    const colorMap = { blue: "text-blue-600 bg-blue-50 border-blue-100", green: "text-green-600 bg-green-50 border-green-100", amber: "text-amber-600 bg-amber-50 border-amber-100", red: "text-red-600 bg-red-50 border-red-100", indigo: "text-indigo-600 bg-indigo-50 border-indigo-100", zinc: "text-zinc-600 bg-zinc-50 border-zinc-100" };
    return (
        <Card className="shadow-none border-zinc-200 rounded-xl bg-white p-6 relative hover:shadow-sm transition-all border-b border-b-zinc-100/50">
            <div className="flex justify-between items-start mb-4"><div className={cn("p-2.5 border rounded-lg shadow-sm", colorMap[color])}><Icon size={20} /></div></div>
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-1">{label}</p>
            <div className="flex items-baseline gap-1"><h3 className="text-2xl font-bold tracking-tight text-zinc-900">{typeof value === 'number' ? value.toLocaleString() : (value || 0)}</h3>{suffix && <span className="text-xs font-bold text-zinc-400">{suffix}</span>}</div>
        </Card>
    );
};

export default AdminDashboard;