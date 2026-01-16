import React, { useState, useEffect, useMemo, useRef } from 'react';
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
    Inbox, Info, UserCheck, PanelLeftClose, PanelLeftOpen, Filter,
    CheckCircle, Circle, Timer, Ban, Check, Loader2, Hash, HelpCircle, AlertTriangle, Mail, Image as ImageIcon, Copy,
    ArrowUp, ArrowDown, ArrowUpDown, Minus, SortAsc
} from 'lucide-react';
import { Card, CardHeader, CardContent, Button, Input, Label, Badge } from '../components/ui';
import { toast } from 'react-toastify';
import ConfirmModal from '../components/ConfirmModal';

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
    
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterRef = useRef(null); 

    // Sorting States
    const [sortConfig, setSortConfig] = useState({ key: 'id', direction: 'desc' });
    const [isSortOpen, setIsSortOpen] = useState(false);
    const sortRef = useRef(null);

    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 7;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [confirmConfig, setConfirmConfig] = useState({ title: '', message: '', type: 'danger' });

    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({});
    const [categories, setCategories] = useState([]);

    const { user, logout } = useAuth();

    // --- EFFECTS ---
    useEffect(() => {
        setSearchTerm('');
        setFilterStatus('all');
        setSortConfig({ key: 'id', direction: 'desc' });
        setIsFilterOpen(false);
        setIsSortOpen(false);
        fetchData();
        fetchCategories();
        setCurrentPage(1);
    }, [activeTab]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (filterRef.current && !filterRef.current.contains(event.target)) setIsFilterOpen(false);
            if (sortRef.current && !sortRef.current.contains(event.target)) setIsSortOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // --- DATA FETCHING ---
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
                               activeTab === 'admins' ? '/admin/admins' :
                               '/admin/access-codes';
                const res = await api.get(endpoint);
                setData(res.data);
            }
        } catch (err) { toast.error('Gagal memuat data'); }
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
            const loadToast = toast.loading("Memproses data...");
            try {
                const url = activeTab === 'questions' ? `/admin/questions/${id}` : 
                            activeTab === 'access-codes' ? `/admin/access-codes/${id}` : 
                            activeTab === 'categories' ? `/admin/categories/${id}` :
                            activeTab === 'admins' ? `/admin/admins/${id}` :
                            `/admin/participants/reset/${id}`;
                await api.delete(url);
                toast.update(loadToast, { render: "Data berhasil dihapus", type: "success", isLoading: false, autoClose: 3000 });
                fetchData();
            } catch (err) { 
                toast.update(loadToast, { render: err.response?.data?.message || "Gagal memproses data", type: "error", isLoading: false, autoClose: 3000 });
            }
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
                toast.update(loadToast, { render: "Data berhasil diperbarui", type: "success", isLoading: false, autoClose: 3000 });
            } else {
                await api.post(url, payload);
                toast.update(loadToast, { render: "Data berhasil ditambahkan", type: "success", isLoading: false, autoClose: 3000 });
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

    // --- RENDER HELPERS ---
    const getTabTitle = () => {
        switch(activeTab) {
            case 'dashboard': return 'Panel Pemantauan';
            case 'participants': return 'Daftar Peserta';
            case 'questions': return 'Bank Soal';
            case 'categories': return 'Kategori Soal';
            case 'access-codes': return 'Manajemen Kode Akses';
            case 'admins': return 'Manajemen Administrator';
            default: return 'Dasbor Admin';
        }
    };

    const renderStatusBadge = (item) => {
        let text = "Tersedia";
        let colorClass = "bg-green-50 text-green-700 border-green-100";
        if (activeTab === 'participants' || activeTab === 'dashboard') {
            const status = item.latest_exam_attempt?.status;
            if (status === 'submitted') {
                text = "Selesai"; colorClass = "bg-green-50 text-green-700 border-green-100";
            } else if (status === 'in_progress') {
                text = "Mengerjakan"; colorClass = "bg-blue-50 text-blue-700 border-blue-100";
            } else if (status === 'forced_submitted') {
                text = "Selesai Otomatis"; colorClass = "bg-amber-50 text-amber-700 border-amber-100";
            } else {
                text = "Belum Ujian"; colorClass = "bg-zinc-100 text-zinc-500 border-zinc-200";
            }
        } else if (activeTab === 'access-codes') {
            const isFull = item.usage_limit > 0 && item.usage_count >= item.usage_limit;
            if (isFull) {
                text = "Kuota Penuh"; colorClass = "bg-red-50 text-red-700 border-red-100";
            } else {
                text = "Aktif"; colorClass = "bg-green-50 text-green-700 border-green-100";
            }
        } else if (activeTab === 'admins') {
            text = "Administrator"; colorClass = "bg-indigo-50 text-indigo-700 border-indigo-100";
        } else if (activeTab === 'questions') {
            text = item.category?.name || "-";
            colorClass = "bg-zinc-100 text-zinc-600 border-zinc-200";
        }
        return <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold whitespace-nowrap", colorClass)}>{text}</span>;
    };

    const renderTableHeaders = () => {
        const noHeader = <th className="px-6 py-4 w-16 text-center text-zinc-400 font-bold">No</th>;
        if (activeTab === 'participants' || activeTab === 'dashboard') {
            return (
                <tr className="text-xs">
                    {noHeader}
                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Peserta</th>
                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Kode Akses</th>
                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Status Ujian</th>
                    <th className="px-6 py-4 font-bold text-center text-zinc-500">Skor</th>
                    <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'admins') {
            return (
                <tr className="text-xs">
                    {noHeader}
                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Administrator</th>
                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Peran</th>
                    <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'questions') {
            return (
                <tr className="text-xs">
                    {noHeader}
                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Pertanyaan</th>
                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Kategori</th>
                    <th className="px-6 py-4 font-bold text-center text-zinc-500">Poin</th>
                    <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'categories') {
            return (
                <tr className="text-xs">
                    {noHeader}
                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Nama Kategori</th>
                    <th className="px-6 py-4 font-bold text-center text-zinc-500">Total Soal</th>
                    <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        return (
            <tr className="text-xs">
                {noHeader}
                <th className="px-6 py-4 font-bold text-zinc-500 text-left">Kode Akses</th>
                <th className="px-6 py-4 font-bold text-zinc-500 text-left">Status</th>
                <th className="px-6 py-4 font-bold text-center text-zinc-500">Penggunaan</th>
                <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>
            </tr>
        );
    };

    const renderTableRow = (item, index) => {
        const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
        const noCell = <td className="px-6 py-4 text-center text-sm text-zinc-400 font-medium w-16">{rowNumber}</td>;

        if (activeTab === 'participants' || activeTab === 'dashboard') {
            return (
                <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors group text-zinc-700">
                    {noCell}
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                            <div className="relative w-10 h-10 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-center shrink-0 overflow-hidden text-zinc-400 shadow-sm">
                                {item.avatar ? <img src={item.avatar} className="w-full h-full object-cover" /> : <span className="font-bold text-sm">{(item.name || 'U').charAt(0).toUpperCase()}</span>}
                                {item.latest_exam_attempt?.proctoring_logs_count > 0 && <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full animate-pulse" />}
                            </div>
                            <div>
                                <p className="font-bold text-zinc-900 leading-tight mb-0.5 truncate max-w-[180px] text-sm">{item.name || "-"}</p>
                                {item.latest_exam_attempt?.proctoring_logs_count > 0 && <Badge className="bg-red-50 text-red-600 border-red-100 text-[10px] px-1.5 py-0 h-4 shadow-none font-bold">PELANGGARAN</Badge>}
                            </div>
                        </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-600 font-medium truncate max-w-[180px]">{item.email || "-"}</td>
                    <td className="px-6 py-4">
                        {item.latest_exam_attempt?.access_code ? (
                            <button onClick={() => handleCopy(item.latest_exam_attempt.access_code.code, 'Kode Akses')} className="group/code flex items-center gap-2 font-mono text-sm font-bold text-zinc-600 hover:text-zinc-900 transition-colors bg-zinc-100/50 hover:bg-zinc-100 border border-zinc-200 px-2 py-1 rounded cursor-pointer">
                                <Hash size={12} className="text-zinc-400 group-hover/code:text-zinc-600" />
                                {item.latest_exam_attempt.access_code.code}
                                <Copy size={10} className="opacity-0 group-hover/code:opacity-100 transition-opacity" />
                            </button>
                        ) : <span className="text-zinc-400 text-sm font-medium">-</span>}
                    </td>
                    <td className="px-6 py-4">{renderStatusBadge(item)}</td>
                    <td className="px-6 py-4 text-zinc-900 font-bold text-sm text-center">{item.latest_exam_attempt?.score !== undefined ? `${item.latest_exam_attempt.score}%` : '0%'}</td>
                    <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                            <button onClick={() => openDetail(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg hover:bg-zinc-50 hover:text-zinc-900 shadow-sm transition-all"><Eye size={16} /></button>
                            <button onClick={() => handleDeleteWithConfirm(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg hover:bg-red-100 shadow-sm transition-all"><Trash2 size={16} /></button>
                        </div>
                    </td>
                </tr>
            );
        }

        if (activeTab === 'admins') {
            return (
                <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors group text-zinc-700">
                    {noCell}
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                            <div className="relative w-10 h-10 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-center shrink-0 overflow-hidden text-zinc-400 shadow-sm"><span className="font-bold text-sm">{(item.name || 'A').charAt(0).toUpperCase()}</span></div>
                            <p className="font-bold text-zinc-900 text-sm">{item.name || "-"}</p>
                        </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-600 font-medium">{item.email || "-"}</td>
                    <td className="px-6 py-4">{renderStatusBadge(item)}</td>
                    <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                            <button onClick={() => openEditModal(item)} className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg hover:bg-blue-100 transition-all shadow-sm"><Edit2 size={16} /></button>
                            <button onClick={() => handleDeleteWithConfirm(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg hover:bg-red-100 transition-all shadow-sm"><Trash2 size={16} /></button>
                        </div>
                    </td>
                </tr>
            );
        }

        return (
            <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors group text-zinc-700">
                {noCell}
                <td className="px-6 py-4 text-sm">
                    {activeTab === 'access-codes' ? (
                        <div className="flex flex-col items-start gap-1">
                            <button onClick={() => handleCopy(item.code, 'Kode Akses')} className="group/code flex items-center gap-2 font-mono text-sm font-bold text-zinc-700 hover:text-zinc-900 transition-colors cursor-pointer">
                                <Hash size={16} className="text-zinc-400 group-hover/code:text-zinc-600" />{item.code || "-"}<Copy size={12} className="opacity-0 group-hover/code:opacity-100 transition-opacity text-zinc-400" />
                            </button>
                            <span className="text-xs text-zinc-400 font-medium pl-6">Durasi: {item.duration || 0} Menit</span>
                        </div>
                    ) : (
                        <div className="flex items-start gap-3">
                            {activeTab === 'questions' && (item.image_url ? (<div className="w-12 h-12 shrink-0 rounded-lg overflow-hidden border border-zinc-200 bg-zinc-50 cursor-pointer" onClick={() => openDetail(item)}><img src={item.image_url} alt="Thumb" className="w-full h-full object-cover" /></div>) : (<div className="mt-0.5 text-zinc-400"><HelpCircle size={18} /></div>))}
                            <div className="min-w-0"><p className="font-bold text-zinc-900 leading-tight mb-0.5 truncate max-w-[350px]">{activeTab === 'categories' ? (item.name || "-") : (item.question_text?.substring(0, 60) + (item.question_text?.length > 60 ? '...' : ''))}</p>{activeTab === 'questions' && <p className="text-xs text-zinc-400 font-medium">{`${item.options?.length || 0} Opsi Jawaban`}</p>}</div>
                        </div>
                    )}
                </td>
                {activeTab !== 'categories' && <td className="px-6 py-4">{renderStatusBadge(item)}</td>}
                <td className="px-6 py-4 text-zinc-900 font-bold text-sm text-center">
                    {activeTab === 'categories' ? <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-600">{item.questions_count || 0} Soal</span> : (activeTab === 'access-codes' ? `${item.usage_count || 0}/${item.usage_limit || '∞'}` : (item.points !== undefined ? `${item.points} Poin` : '0 Poin'))}
                </td>
                <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                        {activeTab !== 'access-codes' && <button onClick={() => openDetail(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg hover:bg-zinc-50 hover:text-zinc-900 shadow-sm transition-all"><Eye size={16} /></button>}
                        <button onClick={() => openEditModal(item)} className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg hover:bg-blue-100 transition-all shadow-sm"><Edit2 size={16} /></button>
                        <button onClick={() => handleDeleteWithConfirm(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg hover:bg-red-100 transition-all shadow-sm"><Trash2 size={16} /></button>
                    </div>
                </td>
            </tr>
        );
    };

    // --- SORT & FILTER LOGIC ---
    const filteredData = useMemo(() => {
        if (!Array.isArray(data)) return [];
        let processedData = [...data];

        // 1. Search
        if (searchTerm) {
            const s = searchTerm.toLowerCase();
            processedData = processedData.filter(item => {
                if (activeTab === 'participants' || activeTab === 'dashboard' || activeTab === 'admins') return item.name?.toLowerCase().includes(s) || item.email?.toLowerCase().includes(s);
                if (activeTab === 'questions') return item.question_text?.toLowerCase().includes(s);
                if (activeTab === 'access-codes') return item.code?.toLowerCase().includes(s);
                if (activeTab === 'categories') return item.name?.toLowerCase().includes(s);
                return true;
            });
        }

        // 2. Filter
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
                return true;
            });
        }

        // 3. Sorting Logic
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
    }, [data, searchTerm, activeTab, filterStatus, sortConfig]);

    const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    const renderPageNumbers = () => {
        const pages = [];
        for (let i = 1; i <= totalPages; i++) {
            pages.push(<button key={i} onClick={() => setCurrentPage(i)} className={cn("w-8 h-8 rounded-lg text-xs font-bold transition-all border", currentPage === i ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-500 border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900")}>{i}</button>);
        }
        return pages;
    };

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
            const catOptions = categories.map(c => ({ value: c.id.toString(), label: c.name }));
            return [{ value: 'all', label: 'Semua Kategori' }, ...catOptions];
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
            <aside className={cn("hidden md:flex flex-col bg-white border-r border-zinc-200 shrink-0 z-50 transition-all duration-300 ease-in-out relative", isSidebarCollapsed ? "w-20" : "w-72")}>
                <button onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} className="absolute -right-4 top-10 bg-white border border-zinc-200 rounded-full w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-900 hover:border-zinc-300 transition-all z-50 shadow-md active:scale-90">{isSidebarCollapsed ? <ChevronRight size={18} strokeWidth={2.5} /> : <ChevronLeft size={18} strokeWidth={2.5} />}</button>
                <div className={cn("h-20 flex items-center border-b border-zinc-100 overflow-hidden whitespace-nowrap", isSidebarCollapsed ? "justify-center px-0" : "px-6")}><div className="flex items-center gap-3"><img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain shrink-0" /><div className={cn("transition-opacity duration-300", isSidebarCollapsed ? "opacity-0 w-0" : "opacity-100")}><h1 className="text-lg font-extrabold text-zinc-900 leading-none">Heco</h1><span className="text-xs font-semibold text-blue-600">Admin Portal</span></div></div></div>
                <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-1">{!isSidebarCollapsed && <div className="mb-2 px-3 text-xs font-bold text-zinc-400 uppercase tracking-normal">Menu Utama</div>}<SidebarLink collapsed={isSidebarCollapsed} active={activeTab === 'dashboard'} label="Ringkasan" icon={LayoutDashboard} onClick={() => setActiveTab('dashboard')} /><SidebarLink collapsed={isSidebarCollapsed} active={activeTab === 'participants'} label="Peserta" icon={Users} onClick={() => setActiveTab('participants')} /><SidebarLink collapsed={isSidebarCollapsed} active={activeTab === 'questions'} label="Bank Soal" icon={BookOpen} onClick={() => setActiveTab('questions')} /><SidebarLink collapsed={isSidebarCollapsed} active={activeTab === 'categories'} label="Kategori" icon={Layers} onClick={() => setActiveTab('categories')} /><SidebarLink collapsed={isSidebarCollapsed} active={activeTab === 'access-codes'} label="Kode Akses" icon={Key} onClick={() => setActiveTab('access-codes')} />{user?.role === 'super_admin' && (<>{!isSidebarCollapsed && <div className="mt-6 mb-2 px-3 text-xs font-bold text-zinc-400 uppercase tracking-normal">Sistem</div>}<div className={cn(isSidebarCollapsed && "mt-4 pt-4 border-t border-zinc-100")}><SidebarLink collapsed={isSidebarCollapsed} active={activeTab === 'admins'} label="Kelola Admin" icon={UserCheck} onClick={() => setActiveTab('admins')} /></div></>)}</div>
                <div className="p-3 border-t border-zinc-100 bg-zinc-50/30"><div className={cn("flex items-center gap-3 rounded-xl bg-white border border-zinc-200 overflow-hidden transition-all", isSidebarCollapsed ? "justify-center p-2" : "p-3")}><div className="w-8 h-8 rounded-full bg-zinc-100 overflow-hidden border border-zinc-100 shrink-0"><img src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=random`} className="w-full h-full object-cover" /></div><div className={cn("flex-1 min-w-0 transition-opacity duration-300", isSidebarCollapsed ? "hidden" : "block")}><p className="text-sm font-bold text-zinc-900 truncate">{user?.name}</p><p className="text-xs font-medium text-zinc-500 truncate">{user?.email}</p></div><button onClick={handleLogoutWithConfirm} className={cn("text-zinc-400 hover:text-red-600 transition-colors", isSidebarCollapsed ? "hidden" : "p-2")} title="Keluar"><LogOut size={16} /></button></div>{isSidebarCollapsed && <button onClick={handleLogoutWithConfirm} className="w-full mt-2 p-2 flex justify-center text-zinc-400 hover:text-red-600 transition-colors"><LogOut size={18} /></button>}</div>
            </aside>

            <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[#F4F4F5]">
                <header className="md:hidden h-16 border-b border-zinc-200 px-4 flex items-center justify-between bg-white shrink-0 z-40"><div className="flex items-center gap-3"><img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" /><span className="text-zinc-900 font-bold">Heco Admin</span></div><Button variant="outline" size="icon" onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}><Menu size={20} /></Button></header>
                <main className="flex-1 overflow-y-auto p-6 md:p-10 scroll-smooth">
                    <div className="max-w-7xl mx-auto space-y-8">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/60 pb-6"><div><h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">{getTabTitle()}</h1><p className="text-sm text-zinc-500 mt-1 font-medium">Sistem Kontrol & Manajemen HECO 2026</p></div><div className="flex items-center gap-3"><Button variant="secondary" onClick={fetchData} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm transition-transform active:scale-95"><RefreshCw size={18} className={loading ? "animate-spin" : ""} /></Button>{activeTab !== 'dashboard' && activeTab !== 'participants' && (<Button onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} size="sm" className="h-10 px-5 bg-zinc-900 text-white rounded-lg font-semibold hover:bg-zinc-800 shadow-sm transition-all"><Plus size={18} className="mr-2" /> Tambah Data</Button>)}</div></div>
                        {activeTab === 'dashboard' && (<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"><StatCard label="Pendaftar" value={stats.total_participants} icon={Users} color="blue" /><StatCard label="Ujian Aktif" value={stats.active_exams} icon={Activity} color="amber" /><StatCard label="Selesai" value={stats.completed_exams} icon={CheckCircle2} color="green" /><StatCard label="Pelanggar" value={stats.violation_count} icon={ShieldAlert} color="red" /><StatCard label="Rata-rata Skor" value={stats.average_score} icon={Target} suffix="%" color="indigo" /><StatCard label="Total Soal" value={stats.total_questions} icon={BookOpen} color="zinc" /></div>)}
                        <div className="space-y-6 pt-2">
                            <div className="flex flex-col sm:flex-row justify-end items-center gap-3">
                                {/* SORT DROPDOWN */}
                                <div ref={sortRef} className="relative w-full sm:w-auto">
                                    <button onClick={() => setIsSortOpen(!isSortOpen)} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-lg shadow-sm text-sm font-medium transition-colors w-full sm:w-auto justify-between", isSortOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                                        <div className="flex items-center gap-2"><SortAsc size={16} /> {sortOptions.find(o => o.value === sortConfig.key)?.label || 'Sortir'}</div><ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isSortOpen && "rotate-180")} />
                                    </button>
                                    {isSortOpen && (<div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">{sortOptions.map((opt) => (<button key={opt.value} onClick={() => { setSortConfig({ key: opt.value, direction: 'asc' }); setIsSortOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 transition-colors flex items-center justify-between", sortConfig.key === opt.value ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>{opt.label}{sortConfig.key === opt.value && <Check size={14} />}</button>))}</div>)}
                                </div>
                                {/* FILTER DROPDOWN */}
                                <div ref={filterRef} className="relative w-full sm:w-auto">
                                    <button onClick={() => setIsFilterOpen(!isFilterOpen)} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-lg shadow-sm text-sm font-medium transition-colors w-full sm:w-auto justify-between", isFilterOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                                        <div className="flex items-center gap-2"><Filter size={16} /> {currentFilterOptions.find(o => o.value === filterStatus)?.label || 'Filter'}</div><ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isFilterOpen && "rotate-180")} />
                                    </button>
                                    {isFilterOpen && (<div className="absolute top-full left-0 mt-1 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">{currentFilterOptions.map((opt) => (<button key={opt.value} onClick={() => { setFilterStatus(opt.value); setIsFilterOpen(false); setCurrentPage(1); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 transition-colors flex items-center justify-between", filterStatus === opt.value ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>{opt.label}{filterStatus === opt.value && <Check size={14} />}</button>))}</div>)}
                                </div>
                                {/* SEARCH */}
                                <div className="relative flex-1 sm:w-72"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} /><input type="text" placeholder="Cari data..." className="bg-white border border-zinc-200 rounded-lg py-2.5 pl-10 pr-10 text-sm w-full focus:ring-2 focus:ring-zinc-900/5 outline-none transition-all font-medium shadow-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />{searchTerm && <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full hover:bg-zinc-200 text-zinc-500 transition-colors"><X size={12} /></button>}</div>
                            </div>
                            <div className="border border-zinc-200 rounded-xl overflow-hidden bg-white shadow-[0_10px_40px_rgba(0,0,0,0.04)]"><table className="w-full text-left"><thead className="bg-zinc-50/50 border-b border-zinc-200 text-zinc-500 text-xs font-bold uppercase tracking-normal">{renderTableHeaders()}</thead><tbody className="text-sm divide-y divide-zinc-100">{loading ? (<tr><td colSpan="7" className="p-20 text-center"><div className="flex flex-col items-center justify-center gap-3 text-blue-600"><Loader2 size={32} className="animate-spin" /><p className="font-medium text-sm text-zinc-500">Memuat data...</p></div></td></tr>) : paginatedData.length === 0 ? (<tr><td colSpan="7" className="p-20 text-center"><div className="flex flex-col items-center justify-center gap-3"><div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center border border-zinc-100"><Inbox size={32} className="text-zinc-300" /></div><p className="text-zinc-900 font-semibold">Data tidak ditemukan</p><p className="text-zinc-400 text-sm max-w-xs font-medium">Tidak ada data yang cocok dengan kriteria saat ini.</p></div></td></tr>) : paginatedData.map((item, idx) => renderTableRow(item, idx))}</tbody></table></div>
                            <div className="flex items-center justify-between py-4 px-1"><p className="text-xs font-bold text-zinc-400 uppercase">Hal {currentPage} / {totalPages || 1}</p><div className="flex items-center gap-1.5"><Button disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p - 1)} variant="secondary" size="sm" className="w-8 h-8 p-0 bg-white border border-zinc-200 shadow-none hover:bg-zinc-50 transition-all"><ChevronLeft size={14} /></Button><div className="flex items-center gap-1 mx-2">{renderPageNumbers()}</div><Button disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)} variant="secondary" size="sm" className="w-8 h-8 p-0 bg-white border border-zinc-200 shadow-none hover:bg-zinc-50 transition-all"><ChevronRight size={14} /></Button></div></div>
                        </div>
                    </div>
                </main>
            </div>
            <ConfirmModal isOpen={isConfirmOpen} onClose={() => setIsConfirmOpen(false)} onConfirm={() => { setIsConfirmOpen(false); confirmAction(); }} {...confirmConfig} />
            {isDetailModalOpen && selectedItem && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setIsDetailModalOpen(false)}>
                    <Card className="relative w-full max-w-lg bg-white shadow-xl rounded-xl border border-zinc-200 animate-in zoom-in-95 duration-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
                        <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/30"><h3 className="text-xs font-bold text-zinc-900 uppercase">Inspeksi Data</h3><button onClick={() => setIsDetailModalOpen(false)} className="text-zinc-400 hover:text-zinc-900 transition-colors"><X size={22} /></button></div>
                        <div className="p-8 space-y-6 text-zinc-800">
                            {activeTab === 'questions' && (
                                <div className="space-y-4">
                                    <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100"><p className="text-xs font-bold text-zinc-400 uppercase mb-2">Pertanyaan</p><p className="text-sm font-medium">{selectedItem.question_text}</p>{selectedItem.image_url && (<div className="mt-4 rounded-lg overflow-hidden border border-zinc-200 shadow-sm bg-white"><img src={selectedItem.image_url} alt="Soal" className="w-full h-auto object-contain max-h-[300px]" /></div>)}</div>
                                    <div className="space-y-2"><p className="text-xs font-bold text-zinc-400 uppercase">Pilihan Jawaban</p>{selectedItem.options?.map((opt, i) => (<div key={i} className={cn("p-3 rounded-lg border flex items-center gap-3", opt.is_correct ? "bg-green-50 border-green-200 text-green-800" : "bg-white border-zinc-200 text-zinc-600")}><div className={cn("w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold border", opt.is_correct ? "bg-green-600 text-white border-green-600" : "bg-zinc-100 border-zinc-200")}>{String.fromCharCode(65+i)}</div><span className="text-sm">{opt.option_text}</span>{opt.is_correct && <CheckCircle2 size={16} className="ml-auto text-green-600" />}</div>))}</div>
                                </div>
                            )}
                            {activeTab !== 'questions' && (
                                <div className="flex items-center gap-5 pb-6 border-b border-zinc-50">
                                    {selectedItem.image_url ? (<div className="w-32 h-32 rounded-xl border border-gray-100 shadow-sm overflow-hidden bg-gray-50"><img src={selectedItem.image_url} alt="Detail" className="w-full h-full object-contain" /></div>) : (<div className="w-16 h-16 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-2xl font-bold text-blue-600 shadow-inner overflow-hidden">{selectedItem.avatar ? <img src={selectedItem.avatar} className="w-full h-full object-cover" /> : <span className="font-black">{(selectedItem.name || selectedItem.code || 'Q').charAt(0)}</span>}</div>)}
                                    <div className="flex-1 min-w-0"><h4 className="text-xl font-bold text-zinc-900 truncate">{selectedItem.name || selectedItem.code || 'Objek Sistem'}</h4><div className="mt-1">{renderStatusBadge(selectedItem)}</div></div>
                                </div>
                            )}
                            {activeTab === 'participants' && (
                                <div className="space-y-6 font-medium">
                                    <div className="grid grid-cols-2 gap-4"><div className={cn("p-4 rounded-xl border", selectedItem.latest_exam_attempt ? "bg-blue-50 border-blue-100 text-blue-700" : "bg-zinc-50 border-zinc-100 opacity-60")}><p className="text-xs font-bold text-zinc-400 uppercase mb-1">Skor Akhir</p><div className="flex items-baseline gap-1"><span className="text-2xl font-black">{selectedItem.latest_exam_attempt?.score || 0}</span><span className="text-xs font-bold text-zinc-400">%</span></div></div><div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100"><p className="text-xs font-bold text-zinc-400 uppercase mb-1">Durasi</p><p className="text-sm font-bold text-zinc-800">{calculateDuration(selectedItem.latest_exam_attempt?.started_at, selectedItem.latest_exam_attempt?.submitted_at) || "-"}</p></div></div>
                                    {selectedItem.latest_exam_attempt?.proctoring_logs && selectedItem.latest_exam_attempt.proctoring_logs.length > 0 ? (
                                        <div className="mt-4 border-t border-zinc-100 pt-4"><h5 className="text-xs font-bold text-red-600 uppercase mb-3 flex items-center gap-2"><AlertTriangle size={14} /> Riwayat Pelanggaran</h5><div className="space-y-2 max-h-[150px] overflow-y-auto pr-2">{selectedItem.latest_exam_attempt.proctoring_logs.map((log, i) => (<div key={i} className="flex items-start gap-3 p-2 bg-red-50/50 rounded-lg border border-red-100 text-xs"><div className="mt-0.5 text-red-500 font-bold shrink-0">{i+1}.</div><div><p className="font-semibold text-red-800 capitalize">{log.event_type.replace(/_/g, ' ')}</p><p className="text-red-500 text-[10px]">{new Date(log.created_at).toLocaleTimeString()}</p></div></div>))}</div></div>
                                    ) : (!selectedItem.latest_exam_attempt ? (<div className="bg-zinc-50 border border-zinc-100 p-6 rounded-xl flex flex-col items-center text-center gap-3"><Inbox size={32} className="text-zinc-300" /><p className="text-xs font-bold text-zinc-500 uppercase tracking-normal">Belum Ada Data Ujian</p></div>) : (<div className="grid grid-cols-3 gap-3"><div className="text-center p-3 bg-zinc-50 rounded-lg border border-zinc-100"><Target size={14} className="mx-auto text-green-500 mb-1" /><p className="text-xs font-bold text-zinc-800">{selectedItem.latest_exam_attempt.correct_answers_count || 0}</p></div><div className="text-center p-3 bg-zinc-50 rounded-lg border border-zinc-100"><ShieldAlert size={14} className="mx-auto text-red-500 mb-1" /><p className="text-xs font-bold text-zinc-800">{selectedItem.latest_exam_attempt.proctoring_logs_count || 0}</p></div><div className="text-center p-3 bg-zinc-50 rounded-lg border border-zinc-100">{selectedItem.latest_exam_attempt.device_type === 'mobile' ? <Smartphone size={14} className="mx-auto text-zinc-500 mb-1" /> : <Monitor size={14} className="mx-auto text-zinc-500 mb-1" />}<p className="text-xs font-bold text-zinc-800 capitalize">{selectedItem.latest_exam_attempt.device_type || 'PC'}</p></div></div>))}
                                </div>
                            )}
                            <div className="flex items-center gap-4 mt-8"><Button onClick={() => setIsDetailModalOpen(false)} className="w-full bg-zinc-900 text-white rounded-lg h-12 font-bold shadow-none hover:bg-zinc-800 transition-all">Tutup Inspeksi</Button></div>
                        </div>
                    </Card>
                </div>
            )}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/20 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setIsModalOpen(false)}>
                    <Card className="relative w-full max-w-lg bg-white shadow-xl rounded-xl border border-zinc-200 animate-in zoom-in-95 duration-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
                        <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/30"><h3 className="text-xs font-bold text-zinc-900 uppercase">{editMode ? 'Perbarui' : 'Tambah'} {activeTab === 'admins' ? 'Admin' : activeTab === 'questions' ? 'Soal' : activeTab === 'categories' ? 'Kategori' : 'Kode'}</h3><button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-zinc-900 transition-colors"><X size={22} /></button></div>
                        <form onSubmit={handleCreateOrUpdate} className="p-8 space-y-6 font-medium">
                            {activeTab === 'admins' && (<div className="space-y-4"><div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Nama Lengkap</Label><Input value={formData.name || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11" onChange={(e) => setFormData({...formData, name: e.target.value})} required /></div><div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Email Admin</Label><Input type="email" value={formData.email || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11" onChange={(e) => setFormData({...formData, email: e.target.value})} required /></div><div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Password</Label><Input type="password" value={formData.password || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11" placeholder="Minimal 8 karakter" onChange={(e) => setFormData({...formData, password: e.target.value})} required={!editMode} /></div></div>)}
                            {activeTab === 'categories' && (<div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Nama Kategori</Label><Input value={formData.name || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11 focus:border-blue-500" placeholder="Misal: Kedokteran" onChange={(e) => setFormData({...formData, name: e.target.value})} required /></div>)}
                            {activeTab === 'questions' && (<div className="space-y-5"><div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Kategori</Label><select value={formData.category_id || ''} className="w-full bg-gray-50 border border-zinc-200 rounded-lg h-11 px-4 text-sm focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 outline-none" onChange={(e) => setFormData({...formData, category_id: e.target.value})} required><option value="">Pilih Kategori</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div><div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Poin</Label><Input type="number" value={formData.points || 1} className="bg-gray-50 border-zinc-200 h-11" onChange={(e) => setFormData({...formData, points: e.target.value})} /></div></div><div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Soal</Label><textarea value={formData.question_text || ''} className="w-full bg-gray-50 border border-zinc-200 rounded-lg p-4 font-medium text-sm min-h-[100px] resize-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 outline-none" placeholder="Tulis soal..." onChange={(e) => setFormData({...formData, question_text: e.target.value})} required /></div><div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">URL Gambar (Opsional)</Label><Input value={formData.image_url || ''} className="bg-gray-50 border-zinc-200" placeholder="https://link-gambar.com/soal.jpg" onChange={(e) => setFormData({...formData, image_url: e.target.value})} />{formData.image_url && (<div className="mt-2 w-20 h-20 rounded border overflow-hidden bg-white"><img src={formData.image_url} alt="Preview" className="w-full h-full object-cover" /></div>)}</div>{!editMode && (<div className="space-y-3 pt-2"><Label className="text-xs font-bold text-zinc-400 uppercase tracking-normal">Pilihan Jawaban</Label>{[0,1,2,3].map(idx => (<div key={idx} className="flex items-center gap-3"><input type="radio" name="correct" checked={formData.options?.[idx]?.is_correct} onChange={() => handleOptionChange(idx, 'is_correct', true)} className="w-4 h-4 text-zinc-900 focus:ring-zinc-900 border-zinc-300" /><Input placeholder={`Jawaban ${String.fromCharCode(65+idx)}`} className="bg-gray-50 border-zinc-200 h-10 px-4 text-xs" onChange={(e) => handleOptionChange(idx, 'option_text', e.target.value)} required /></div>))}</div>)}</div>)}
                            {activeTab === 'access-codes' && (<div className="space-y-4"><div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Kode Akses</Label><Input value={formData.code || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11 font-mono uppercase tracking-widest" placeholder="TOKEN-2026" onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})} required /></div><div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Durasi (Menit)</Label><Input type="number" value={formData.duration || 60} className="bg-gray-50 border-zinc-200 h-11" onChange={(e) => setFormData({...formData, duration: e.target.value})} required /></div><div className="space-y-2"><Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Limit Penggunaan</Label><Input type="number" value={formData.usage_limit || 0} className="bg-gray-50 border-zinc-200 h-11" placeholder="0 = Tak terbatas" onChange={(e) => setFormData({...formData, usage_limit: e.target.value})} required /></div></div></div>)}
                            <Button type="submit" className="w-full bg-zinc-900 text-white rounded-lg h-12 font-bold shadow-none hover:bg-zinc-800 transition-all active:scale-[0.98]">{editMode ? 'Perbarui Data' : 'Simpan Data'}</Button>
                        </form>
                    </Card>
                </div>
            )}
        </div>
    );
};

const SidebarLink = ({ active, label, icon: Icon, onClick, collapsed }) => (<button onClick={onClick} className={cn("w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all", active ? "bg-zinc-900 text-white shadow-sm" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900", collapsed && "justify-center px-0 py-3")} title={collapsed ? label : undefined}><Icon size={18} className={cn(active ? "text-zinc-300" : "text-zinc-400", collapsed && active && "text-white")} />{!collapsed && <span>{label}</span>}</button>);

const StatCard = ({ label, value, icon: Icon, color, suffix = "" }) => {
    const colorMap = { blue: "text-blue-600 bg-blue-50 border-blue-100", green: "text-green-600 bg-green-50 border-green-100", amber: "text-amber-600 bg-amber-50 border-amber-100", red: "text-red-600 bg-red-50 border-red-100", indigo: "text-indigo-600 bg-indigo-50 border-indigo-100", zinc: "text-zinc-600 bg-zinc-50 border-zinc-100" };
    return (<Card className="shadow-[0_8px_30px_rgba(0,0,0,0.03)] border-zinc-200 rounded-xl bg-white p-6 relative hover:bg-zinc-50/50 transition-all overflow-hidden group"><div className={cn("absolute -right-4 -bottom-4 opacity-[0.04] transition-colors duration-300", colorMap[color].split(' ')[0])}><Icon size={110} strokeWidth={1.5} /></div><div className="relative z-10"><div className="flex justify-between items-start mb-4"><div className={cn("p-2.5 border rounded-lg", colorMap[color])}><Icon size={20} /></div></div><p className="text-xs font-bold text-zinc-400 uppercase mb-1">{label}</p><div className="flex items-baseline gap-1"><h3 className="text-2xl font-bold tracking-tight text-zinc-900">{typeof value === 'number' ? value.toLocaleString() : (value || 0)}</h3>{suffix && <span className="text-xs font-bold text-zinc-400">{suffix}</span>}</div></div></Card>);
};

export default AdminDashboard;
