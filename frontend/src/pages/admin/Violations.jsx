import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useOutletContext, useLocation } from 'react-router';
import { 
    RefreshCw, Search, ChevronDown, Filter, Check, SortAsc, CheckSquare, X, Trash2, Radio, Video,
    LayoutDashboard, ListOrdered, FileDown, Loader2
} from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

import api from '@/api/axios';
import { cn } from '@/utils/utils';
import { useAdminActions } from '@/hooks/useAdminActions';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { Button, Tooltip } from '@/components/ui';
import AdminTable from '@/components/admin/AdminTable';
import DetailModal from '@/components/admin/DetailModal';
import Pagination from '@/components/admin/Pagination';

const Violations = () => {
    const { user, askConfirmation } = useOutletContext();
    const [viewMode, setViewMode] = useState('summary'); 
    const [isViewModeOpen, setIsViewModeOpen] = useState(false);
    const viewModeRef = useRef(null);

    const [data, setData] = useState([]);
    const [totalServerItems, setTotalServerItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterRef = useRef(null);
    const [sortConfig, setSortConfig] = useState({ key: 'newest', direction: 'desc' });
    const [isSortOpen, setIsSortOpen] = useState(false);
    const sortRef = useRef(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(window.innerWidth < 768 ? 5 : 10);
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const location = useLocation();

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const searchParam = params.get('search');
        const statusParam = params.get('status');

        if (searchParam) {
            setSearchTerm(searchParam);
            setDebouncedSearch(searchParam);
        }
        
        if (statusParam) {
            setFilterStatus(statusParam);
            // Jika ada status spesifik, otomatis pindah ke tab "Log Kejadian" agar filter status valid
            // karena "Daftar Pelanggar" (summary) tidak punya filter per event_type
            if (statusParam !== 'all') {
                setViewMode('logs');
            }
        }

        setIsInitialized(true);
    }, [location.search]);

    const fetchData = useCallback(async (isManual = false, isAuto = false) => {
        if (!isInitialized && !isManual) return;
        
        const toastId = "violations-fetch";
        // Munculkan loading toast jika manual refresh ATAU loading awal (bukan auto-refresh)
        if (isManual || (loading && !isAuto)) {
            toast.loading(
                <div className="text-left text-sm font-medium">
                    {isManual ? "Memperbarui data pelanggaran..." : "Sedang memuat data halaman..."}
                </div>, 
                { toastId }
            );
        }

        setLoading(true);
        setIsError(false);
        try {
            const endpoint = viewMode === 'summary' ? '/admin/proctoring-summary' : '/admin/proctoring-logs';
            
            // Mapping Sort Key & Direction
            let serverSortKey = 'created_at';
            let serverSortDir = 'desc';

            if (viewMode === 'summary') {
                serverSortKey = 'updated_at'; // Default
                if (sortConfig.key === 'newest') { serverSortKey = 'updated_at'; serverSortDir = 'desc'; }
                if (sortConfig.key === 'oldest') { serverSortKey = 'updated_at'; serverSortDir = 'asc'; }
                if (sortConfig.key === 'violations_desc') { serverSortKey = 'violations_count'; serverSortDir = 'desc'; }
                if (sortConfig.key === 'violations_asc') { serverSortKey = 'violations_count'; serverSortDir = 'asc'; }
                if (sortConfig.key === 'name_asc') { serverSortKey = 'name'; serverSortDir = 'asc'; }
                if (sortConfig.key === 'name_desc') { serverSortKey = 'name'; serverSortDir = 'desc'; }
            } else {
                serverSortKey = 'created_at'; // Default
                if (sortConfig.key === 'newest') { serverSortKey = 'created_at'; serverSortDir = 'desc'; }
                if (sortConfig.key === 'oldest') { serverSortKey = 'created_at'; serverSortDir = 'asc'; }
                if (sortConfig.key === 'type_asc') { serverSortKey = 'event_type'; serverSortDir = 'asc'; }
                if (sortConfig.key === 'type_desc') { serverSortKey = 'event_type'; serverSortDir = 'desc'; }
                if (sortConfig.key === 'name_asc') { serverSortKey = 'name'; serverSortDir = 'asc'; }
                if (sortConfig.key === 'name_desc') { serverSortKey = 'name'; serverSortDir = 'desc'; }
            }

            const res = await api.get(`${endpoint}?page=${currentPage}&per_page=${itemsPerPage}&search=${debouncedSearch}&status=${filterStatus}&sort_key=${serverSortKey}&sort_dir=${serverSortDir}`);
            
            const formatted = viewMode === 'summary' 
                ? res.data.data.map(item => ({ ...item, id: item.id, user_id: item.user_id, attempt_id: item.id, name: item.user?.name || 'Unknown', email: item.user?.email || '-', violations_count: item.violations_count, status: item.status, last_violation: item.updated_at }))
                : res.data.data.map(log => ({ id: log.id, name: log.attempt?.user?.name ?? 'Unknown', email: log.attempt?.user?.email ?? '-', status: log.attempt?.status ?? null, event_type: log.event_type, severity: log.severity, details: log.details, media_url: log.media?.[0] ? `${import.meta.env.VITE_API_URL}/storage/${log.media[0].file_path}` : null, media_type: log.media?.[0]?.media_type, created_at: log.created_at }));

            setData(formatted);
            setTotalServerItems(res.data.total);
            
            if (isManual || (loading && !isAuto)) {
                toast.update(toastId, { 
                    render: <div className="text-left text-sm font-medium">{isManual ? "Data pelanggaran diperbarui." : "Data halaman berhasil dimuat."}</div>, 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 2000 
                });
            }
        } catch (err) { 
            setIsError(true); 
            const errorMsg = "Gagal memuat data pelanggaran.";
            if (isManual || (loading && !isAuto)) {
                toast.update(toastId, { render: <div className="text-left text-sm font-medium">{errorMsg}</div>, type: "error", isLoading: false, autoClose: 3000 });
            } else {
                toast.error(<div className="text-left text-sm font-medium">{errorMsg}</div>, { toastId });
            }
        }
        finally { setLoading(false); }
    }, [currentPage, itemsPerPage, debouncedSearch, filterStatus, viewMode, sortConfig, isInitialized]);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const { toggleAutoRefresh, countdown, isAutoRefresh } = useAutoRefresh(() => fetchData(false, true));
    const { deleteItem } = useAdminActions(fetchData);

    const handleExportViolations = async () => {
        try {
            toast.info(<div className="text-left text-sm font-medium">Sedang menyiapkan data pelanggaran...<br/>Mohon tunggu sejenak.</div>);
            const response = await api.get('/admin/proctoring/export', { 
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
            link.setAttribute('download', `Laporan_Pelanggaran_HECO_by_Himakes_${new Date().toISOString().split('T')[0]}.xlsx`);
            document.body.appendChild(link);
            link.click();
            
            setTimeout(() => {
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
            }, 100);
            
            toast.success(<div className="text-left text-sm font-medium">Data pelanggaran berhasil diekspor.</div>);
        } catch (err) {
            console.error('Export error:', err);
            toast.error(<div className="text-left text-sm font-medium">{err.message || "Gagal mengekspor data pelanggaran."}</div>);
        }
    };

    useEffect(() => {
        const handleClick = (e) => {
            if (filterRef.current && !filterRef.current.contains(e.target)) setIsFilterOpen(false);
            if (sortRef.current && !sortRef.current.contains(e.target)) setIsSortOpen(false);
            if (viewModeRef.current && !viewModeRef.current.contains(e.target)) setIsViewModeOpen(false);
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    const handleDelete = (id) => {
        const item = data.find(d => d.id === id);
        const name = item ? (item.name || 'Peserta') : 'Peserta';

        const actionLabel = viewMode === 'summary' ? `Reset Ujian ${name}?` : 'Hapus Log Pelanggaran?';
        const targetType = viewMode === 'summary' ? 'proctoring-summary' : 'violations';
        
        askConfirmation(async () => { 
            const type = viewMode === 'summary' ? 'reset' : 'delete';
            await api.post('/admin/bulk-action', { type, target: targetType, ids: [id] });
            
            // Remove from selection if it was selected
            setSelectedIds(prev => prev.filter(i => i !== id));
            
            toast.success(viewMode === 'summary' ? "Riwayat peserta berhasil direset." : "Log pelanggaran berhasil dihapus.");
            fetchData();
        }, {
            title: actionLabel, 
            message: viewMode === 'summary' 
                ? (
                    <>
                        Anda akan menghapus seluruh data ujian milik <span className="font-medium text-zinc-900">{name}</span>. 
                        Peserta dapat <span className="font-medium text-blue-600">login kembali</span> untuk ujian ulang, namun nilai dan bukti pelanggaran sebelumnya akan <span className="font-medium text-red-600">dihapus permanen</span>.
                    </>
                )
                : (
                    <>
                        Apakah Anda yakin ingin menghapus <span className="font-medium text-zinc-900">satu data log</span> ini? 
                        Bukti pelanggaran akan <span className="font-medium text-red-600">hilang permanen</span> dari sistem dan tidak dapat dikembalikan.
                    </>
                ), 
            type: 'danger'
        });
    };

    const handleSelectAll = async (currentPageIds, shouldSelect) => {
        if (shouldSelect) {
            const loadToast = toast.loading("Memilih seluruh data dari server...");
            try {
                // Use 'proctoring-summary' target for summary view to get User IDs of violators
                const target = viewMode === 'summary' ? 'proctoring-summary' : 'violations'; 
                
                const params = new URLSearchParams({
                    target: target,
                    search: debouncedSearch,
                    status: filterStatus
                });
                
                const res = await api.get(`/admin/all-ids?${params.toString()}`);
                setSelectedIds(res.data);
                toast.update(loadToast, { render: `${res.data.length} data terpilih`, type: "success", isLoading: false, autoClose: 2000 });
            } catch (err) {
                toast.update(loadToast, { render: "Gagal memilih seluruh data", type: "error", isLoading: false, autoClose: 3000 });
            }
        } else {
            setSelectedIds([]);
        }
    };

    const handleBulkAction = async () => {
        if (selectedIds.length === 0) return;
        
        const isSummary = viewMode === 'summary';
        
        askConfirmation(async () => {
            const loadToast = toast.loading(`Memproses ${selectedIds.length} data...`);
            try {
                // For summary (reset), use 'proctoring-summary' target to delete by Attempt ID.
                const target = isSummary ? 'proctoring-summary' : 'violations';
                const type = isSummary ? 'reset' : 'delete';

                await api.post('/admin/bulk-action', { type, target, ids: selectedIds });
                
                toast.update(loadToast, { 
                    render: (
                        <div className="text-left text-sm font-medium">
                            Aksi masal berhasil!<br />
                            {selectedIds.length} data telah diproses.
                        </div>
                    ), 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 3000 
                });
                setSelectedIds([]); setIsBulkMode(false); fetchData();
            } catch (err) {
                toast.update(loadToast, { render: "Gagal memproses aksi masal.", type: "error", isLoading: false, autoClose: 3000 });
            }
        }, { 
            title: isSummary ? `Reset ${selectedIds.length} Peserta?` : `Hapus ${selectedIds.length} Log?`, 
            message: isSummary ? (
                <>
                    Anda akan mereset ujian untuk <span className="font-medium text-zinc-900">{selectedIds.length} peserta</span> terpilih. 
                    Seluruh riwayat nilai dan pelanggaran mereka akan <span className="font-medium text-red-600">dihapus</span> dan mereka wajib <span className="font-medium text-amber-600">mengulang ujian</span> dari awal.
                </>
            ) : (
                <>
                    Anda akan menghapus <span className="font-medium text-zinc-900">{selectedIds.length} log pelanggaran</span> secara permanen. 
                    Data yang dihapus <span className="font-medium text-red-600">tidak dapat dikembalikan</span>.
                </>
            ),
            type: 'danger',
            confirmText: isSummary ? 'Ya, Reset Semua' : 'Ya, Hapus Semua'
        });
    };

    const totalPages = Math.max(1, Math.ceil(totalServerItems / itemsPerPage));

    const viewOptions = [
        { value: 'summary', label: 'Daftar Pelanggar', icon: LayoutDashboard },
        { value: 'logs', label: 'Log Kejadian', icon: ListOrdered }
    ];

    const filterOptions = [
        { value: 'all', label: 'Semua Jenis' },
        { value: 'tab_switch', label: 'Pindah Tab' },
        { value: 'fullscreen_exit', label: 'Keluar Layar Penuh' },
        { value: 'window_blur', label: 'Buka Aplikasi Lain' },
        { value: 'periodic_snapshot', label: 'Snapshot Kamera' }
    ];

    const sortOptions = viewMode === 'summary' ? [
        { v: 'newest', l: 'Terbaru' },
        { v: 'oldest', l: 'Terlama' },
        { v: 'violations_desc', l: 'Terbanyak' },
        { v: 'violations_asc', l: 'Tersedikit' },
        { v: 'name_asc', l: 'Nama A-Z' },
        { v: 'name_desc', l: 'Nama Z-A' }
    ] : [
        { v: 'newest', l: 'Terbaru' },
        { v: 'oldest', l: 'Terlama' },
        { v: 'type_asc', l: 'Jenis A-Z' },
        { v: 'type_desc', l: 'Jenis Z-A' },
        { v: 'name_asc', l: 'Nama A-Z' },
        { v: 'name_desc', l: 'Nama Z-A' }
    ];

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Daftar Pelanggaran</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Monitoring aktivitas mencurigakan peserta</p>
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
                            {isAutoRefresh ? <><Radio size={16} className="animate-pulse" /><span className="whitespace-nowrap">LIVE NOW ({countdown}s)</span></> : <><Video size={16} /><span className="whitespace-nowrap">WATCH LIVE</span></>}
                        </button>
                    </Tooltip>
                    <Tooltip content="Refresh Data" side="bottom" disabled={loading}>
                        <Button variant="secondary" onClick={() => fetchData(true)} disabled={loading} className="h-10 w-10 p-0 enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm"><RefreshCw size={18} className={loading ? "animate-spin" : ""} /></Button>
                    </Tooltip>
                    <Tooltip content="Ekspor Data Pelanggaran ke Excel" side="bottom" disabled={loading}>
                        <button 
                            disabled={loading}
                            onClick={handleExportViolations} 
                            className="h-10 w-10 flex items-center justify-center rounded-lg transition-all bg-emerald-600 text-white border border-emerald-600 shadow-sm enabled:cursor-pointer enabled:active:scale-90 enabled:hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-wait"
                        >
                            <FileDown size={18} />
                        </button>
                    </Tooltip>
                </div>
            </div>

            <div className="space-y-4">
                <div className="flex flex-row flex-wrap justify-start items-center gap-2 sm:gap-3">
                    <div ref={viewModeRef} className="relative w-fit">
                        <button onClick={() => setIsViewModeOpen(!isViewModeOpen)} className={cn("flex items-center justify-between gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit enabled:cursor-pointer enabled:active:scale-95", isViewModeOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600")}>
                            <div className="flex items-center gap-2.5">{React.createElement(viewOptions.find(o => o.value === viewMode)?.icon, { size: 16, className: "text-zinc-400" })}<span className="whitespace-nowrap">{viewOptions.find(o => o.value === viewMode)?.label}</span></div>
                            <ChevronDown size={14} className={cn("transition-transform", isViewModeOpen && "rotate-180")} />
                        </button>
                        {isViewModeOpen && (
                            <div className="absolute top-full left-0 mt-1 w-52 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1">
                                                            {viewOptions.map(opt => (
                                                                <button key={opt.value} onClick={() => { setViewMode(opt.value); setIsViewModeOpen(false); setCurrentPage(1); setSelectedIds([]); setIsBulkMode(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium enabled:hover:bg-zinc-50 flex items-center justify-between", viewMode === opt.value ? "text-blue-600 bg-blue-50" : "text-zinc-700")}>                                        <div className="flex items-center gap-2.5">
                                            <opt.icon size={16} className="text-zinc-400" />
                                            <span>{opt.label}</span>
                                        </div>
                                        {viewMode === opt.value && <Check size={14} />}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button onClick={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }} className={cn("flex items-center gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit justify-between enabled:cursor-pointer enabled:active:scale-95", isBulkMode ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 enabled:hover:border-zinc-300")}>
                        <CheckSquare size={16} className={isBulkMode ? "text-blue-600" : "text-zinc-400"} />
                        <span className="whitespace-nowrap">Pilih Banyak</span>
                    </button>

                    {viewMode === 'logs' && (
                        <div ref={filterRef} className="relative w-fit">
                            <button onClick={() => setIsFilterOpen(!isFilterOpen)} className={cn("flex items-center justify-between gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit enabled:cursor-pointer enabled:active:scale-95", isFilterOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 enabled:hover:border-zinc-300")}>
                                <div className="flex items-center gap-2"><Filter size={16} className="text-zinc-400" /><span className="whitespace-nowrap">{filterOptions.find(o => o.value === filterStatus)?.label || 'Filter'}</span></div>
                                <ChevronDown size={14} className={cn("transition-transform", isFilterOpen && "rotate-180")} />
                            </button>
                            {isFilterOpen && (
                                <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                    {filterOptions.map(opt => (
                                        <button key={opt.value} onClick={() => { setFilterStatus(opt.value); setIsFilterOpen(false); setCurrentPage(1); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium enabled:hover:bg-zinc-50 flex items-center justify-between", filterStatus === opt.value ? "text-blue-600 bg-blue-50" : "text-zinc-700")}>{opt.label}{filterStatus === opt.value && <Check size={14} />}</button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <div ref={sortRef} className="relative w-fit">
                        <button onClick={() => setIsSortOpen(!isSortOpen)} className={cn("flex items-center justify-between gap-2 px-4 py-2.5 bg-white border border-zinc-200 rounded-xl shadow-sm text-sm font-medium w-fit enabled:cursor-pointer enabled:active:scale-95", isSortOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 enabled:hover:border-zinc-300")}>
                            <div className="flex items-center gap-2"><SortAsc size={16} className="text-zinc-400" /><span className="whitespace-nowrap">{sortOptions.find(o => o.v === sortConfig.key)?.l || 'Sortir'}</span></div>
                            <ChevronDown size={14} className={cn("transition-transform", isSortOpen && "rotate-180")} />
                        </button>
                        {isSortOpen && (
                            <div className="absolute top-full left-0 mt-1 w-52 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                {sortOptions.map(opt => (<button key={opt.v} onClick={() => { setSortConfig({key: opt.v, direction: 'desc'}); setIsSortOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium enabled:hover:bg-zinc-50 flex items-center justify-between", sortConfig.key === opt.v ? "text-blue-600 bg-blue-50" : "text-zinc-700")}>{opt.l}{sortConfig.key === opt.v && <Check size={14} />}</button>))}
                            </div>
                        )}
                    </div>

                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input 
                            type="text" 
                            placeholder={viewMode === 'summary' ? "Cari nama pelanggar..." : "Cari kejadian..."} 
                            className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm focus:border-zinc-400 transition-colors disabled:opacity-50 disabled:cursor-wait" 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            disabled={loading}
                        />
                        {searchTerm && (
                            <button 
                                onClick={() => setSearchTerm('')} 
                                disabled={loading}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full text-zinc-500 enabled:hover:bg-zinc-200 transition-all enabled:cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                            >
                                {loading ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />}
                            </button>
                        )}
                    </div>
                </div>

                <AnimatePresence>
                    {selectedIds.length > 0 && (
                        <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-fit max-w-[95%]">
                            <div className="bg-zinc-900/95 backdrop-blur-md text-white px-4 md:px-6 py-2.5 md:py-2 rounded-2xl shadow-2xl flex items-center gap-3 md:gap-6 border border-white/10">
                                <div className="flex flex-col items-center gap-1 min-w-[45px] md:min-w-0">
                                    <span className="text-base md:text-lg font-black leading-none">{selectedIds.length}</span>
                                    <span className="text-[8px] md:text-[9px] font-bold uppercase tracking-widest text-zinc-500 whitespace-nowrap">Terpilih</span>
                                </div>
                                <div className="h-8 md:h-10 w-px bg-zinc-700" />
                                <button onClick={() => handleBulkAction()} className="flex flex-col md:flex-row items-center gap-1 md:gap-2 p-2 md:py-2 md:px-3 md:px-4 bg-white/5 enabled:hover:bg-red-500/20 rounded-lg transition-all group min-w-[60px] md:min-w-0 enabled:cursor-pointer enabled:active:scale-95">
                                    <Trash2 size={16} className="md:w-[18px] enabled:group-hover:text-red-400 transition-colors" />
                                    <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-wider enabled:group-hover:text-red-400 transition-colors whitespace-nowrap">{viewMode === 'summary' ? 'Reset' : 'Hapus'}</span>
                                </button>
                                <div className="h-8 md:h-10 w-px bg-zinc-700" />
                                <button onClick={() => setSelectedIds([])} className="p-1.5 md:p-2 enabled:hover:bg-white/10 rounded-full transition-all text-zinc-400 enabled:hover:text-white">
                                    <X size={18} className="md:w-5 md:h-5" />
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                    )}
                </AnimatePresence>

                <AdminTable 
                    activeTab="violations" 
                    violationViewMode={viewMode} 
                    user={user} 
                    loading={loading} 
                    error={isError} 
                    data={data} 
                    currentPage={currentPage} 
                    itemsPerPage={itemsPerPage} 
                    isBulkMode={isBulkMode} 
                    selectedIds={selectedIds} 
                    onSelect={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])} 
                    onSelectAll={handleSelectAll}
                    onDetail={(item) => { setSelectedItem(item); setIsDetailModalOpen(true); }} 
                    onDelete={handleDelete} 
                />
                <Pagination currentPage={currentPage} totalPages={Math.max(1, Math.ceil(totalServerItems / itemsPerPage))} itemsPerPage={itemsPerPage} setItemsPerPage={setItemsPerPage} setCurrentPage={setCurrentPage} totalItems={totalServerItems} />
            </div>
            <DetailModal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} activeTab={viewMode === 'summary' ? 'participants' : 'violations'} user={user} selectedItem={selectedItem} />
        </div>
    );
};

export default Violations;