import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useOutletContext, useLocation } from 'react-router';
import { 
    RefreshCw, Search, ChevronDown, ChevronLeft, ChevronRight,
    Filter, Check, Loader2, SortAsc, Mail, FileDown,
    Trash2, RotateCcw, CheckSquare, X, Radio, Video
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

const Participants = () => {
    const { askConfirmation, hasActiveTask, showProcessInfo } = useOutletContext();
    const location = useLocation();
    
    const [data, setData] = useState([]);
    const [totalServerItems, setTotalServerItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterRef = useRef(null); 

    const [sortConfig, setSortConfig] = useState({ key: 'az', direction: 'asc' });
    const [isSortOpen, setIsSortOpen] = useState(false);
    const sortRef = useRef(null);

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    // Get filter from URL if any
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const status = params.get('status');
        if (status) setFilterStatus(status);
        
        if (location.state?.selectedItem) {
            setSelectedItem(location.state.selectedItem);
            setIsDetailModalOpen(true);
        }
    }, [location]);

    const fetchData = useCallback(async (isManual = false) => {
        setLoading(true);
        setIsError(false);
        try {
            let serverSortKey = sortConfig.key.includes('az') || sortConfig.key.includes('name') ? 'name' : 
                                sortConfig.key.includes('score') ? 'score' : 'created_at';
            let serverSortDir = (sortConfig.key === 'az' || sortConfig.key === 'oldest' || sortConfig.key === 'score_asc') ? 'asc' : 'desc';

            const res = await api.get(`/admin/participants?page=${currentPage}&per_page=${itemsPerPage}&search=${searchTerm}&status=${filterStatus}&sort_key=${serverSortKey}&sort_dir=${serverSortDir}`);
            setData(res.data.data);
            setTotalServerItems(res.data.total);
            if (isManual === true) toast.success('Data peserta diperbarui');
        } catch (err) { 
            setIsError(true);
            toast.error('Gagal memuat data peserta'); 
        } finally { setLoading(false); }
    }, [currentPage, itemsPerPage, searchTerm, filterStatus, sortConfig]);

    const { deleteItem } = useAdminActions(fetchData);
    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(false));

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (filterRef.current && !filterRef.current.contains(event.target)) setIsFilterOpen(false);
            if (sortRef.current && !sortRef.current.contains(event.target)) setIsSortOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleDelete = (id) => {
        askConfirmation(async () => {
            await deleteItem('participants', id);
        }, {
            title: 'Konfirmasi Hapus',
            message: 'Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.',
            type: 'danger'
        });
    };

    const toggleSelect = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const handleBulkAction = async (type) => {
        const actionLabel = type === 'delete' ? 'menghapus' : 'mereset';
        askConfirmation(async () => {
            const loadToast = toast.loading(`Sedang ${actionLabel} ${selectedIds.length} peserta...`);
            try {
                await api.post('/admin/bulk-action', { type, target: 'participants', ids: selectedIds });
                toast.update(loadToast, { render: `Berhasil ${actionLabel} ${selectedIds.length} peserta`, type: "success", isLoading: false, autoClose: 3000 });
                setSelectedIds([]);
                setIsBulkMode(false);
                fetchData();
            } catch (err) {
                toast.update(loadToast, { render: err.response?.data?.message || `Gagal ${actionLabel} data`, type: "error", isLoading: false, autoClose: 3000 });
            }
        }, {
            title: `Aksi Masal: ${type === 'delete' ? 'Hapus' : 'Reset'}?`,
            message: `Anda akan ${actionLabel} ${selectedIds.length} peserta sekaligus. Tindakan ini permanen.`,
            type: 'danger',
            confirmText: 'Ya, Lanjutkan'
        });
    };

    const handleSendResults = async () => {
        askConfirmation(async () => {
            const loadToast = toast.loading("Mendaftarkan antrean...");
            try {
                const res = await api.post('/admin/participants/send-results');
                toast.dismiss(loadToast);
                showProcessInfo(res.data.message);
            } catch (err) {
                toast.update(loadToast, { render: err.response?.data?.message || "Gagal memulai proses.", type: "error", isLoading: false, autoClose: 5000 });
            }
        }, {
            title: 'Kirim Hasil Ujian Massal?',
            message: 'Konfirmasi: Laporan hasil ujian akan diproses oleh antrean server. Setiap peserta akan menerima email berisi detail skor dan lampiran sertifikat/laporan.',
            type: 'info',
            confirmText: 'Ya, Jalankan Pengiriman Otomatis'
        });
    };

    const handleExportCSV = async () => {
        try {
            const response = await api.get('/admin/participants/export', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Data_Peserta_HECO_${new Date().toISOString().split('T')[0]}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success("Data berhasil diekspor.");
        } catch (err) {
            toast.error("Gagal mengekspor data");
        }
    };

    const filterOptions = [
        { value: 'all', label: 'Semua Status' },
        { value: 'in_progress', label: 'Sedang Mengerjakan' },
        { value: 'submitted', label: 'Selesai Ujian' },
        { value: 'violation', label: 'Terindikasi Curang' },
        { value: 'idle', label: 'Belum Mulai' }
    ];

    const sortOptions = [
        { value: 'az', label: 'Nama A-Z' },
        { value: 'za', label: 'Nama Z-A' },
        { value: 'newest', label: 'Terbaru' },
        { value: 'oldest', label: 'Terlama' },
        { value: 'score_desc', label: 'Skor Tinggi' },
        { value: 'score_asc', label: 'Skor Rendah' },
    ];

    const totalPages = Math.max(1, Math.ceil(totalServerItems / itemsPerPage));

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Daftar Peserta</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Manajemen data dan status ujian peserta</p>
                </div>
                <div className="flex items-center gap-3">
                    <Tooltip content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom">
                        <button onClick={toggleAutoRefresh} className={cn("flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm cursor-pointer active:scale-95", isAutoRefresh ? "bg-red-600 text-white border-red-600" : "bg-white text-zinc-400 border-zinc-200 hover:text-zinc-600")}>
                            {isAutoRefresh ? (
                                <>
                                    <Radio size={16} className="animate-pulse" />
                                    <span>LIVE NOW ({countdown}s)</span>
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
                        <Button variant="secondary" onClick={() => fetchData(true)} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm cursor-pointer active:scale-95">
                            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                        </Button>
                    </Tooltip>
                    <Button 
                        onClick={handleSendResults} 
                        disabled={hasActiveTask || data.length === 0}
                        size="sm" 
                        className="h-10 px-5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 shadow-sm cursor-pointer active:scale-95 disabled:bg-blue-400"
                    >
                        {hasActiveTask ? <><Loader2 size={18} className="mr-2 animate-spin" /> Mengirim...</> : <><Mail size={18} className="mr-2" /> Kirim Hasil</>}
                    </Button>
                </div>
            </div>

            <div className="space-y-6 pt-2">
                <div className="flex flex-col sm:flex-row justify-end items-center gap-3">
                    <button onClick={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-full sm:w-auto justify-between cursor-pointer active:scale-[0.98]", isBulkMode ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                        <div className="flex items-center gap-2"><CheckSquare size={16} className={isBulkMode ? "text-blue-600" : "text-zinc-400"} /><span>Pilih Banyak</span></div>
                    </button>
                    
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
                            <div className="flex items-center gap-2"><Filter size={16} /> {filterOptions.find(o => o.value === filterStatus)?.label || 'Filter'}</div><ChevronDown size={14} className={cn("transition-transform", isFilterOpen && "rotate-180")} />
                        </button>
                        {isFilterOpen && (
                            <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                {filterOptions.map((opt) => (<button key={opt.value} onClick={() => { setFilterStatus(opt.value); setIsFilterOpen(false); setCurrentPage(1); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between", filterStatus === opt.value ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>{opt.label}{filterStatus === opt.value && <Check size={14} />}</button>))}
                            </div>
                        )}
                    </div>

                    <div className="relative flex-1 sm:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input type="text" placeholder="Cari nama atau email..." className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                        {searchTerm && <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full hover:bg-zinc-200 text-zinc-500 cursor-pointer active:scale-95"><X size={12} /></button>}
                    </div>
                </div>

                {/* Floating Bulk Action Bar */}
                <AnimatePresence>
                    {selectedIds.length > 0 && (
                        <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} className="fixed bottom-2 left-1/2 -translate-x-1/2 z-50 w-fit">
                            <div className="bg-zinc-900/90 backdrop-blur-md text-white px-6 py-3 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-6">
                                <div className="flex flex-col space-y-1"><span className="text-xs font-black uppercase tracking-widest text-zinc-500 leading-none">Terpilih</span><span className="text-sm font-bold">{selectedIds.length} Data</span></div>
                                <div className="h-8 w-px bg-zinc-700" />
                                <div className="flex items-center gap-2">
                                    <button onClick={() => handleBulkAction('reset')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-amber-500 hover:text-white transition-all font-bold text-xs cursor-pointer active:scale-90"><RotateCcw size={14} /> Reset Data</button>
                                    <button onClick={() => handleBulkAction('delete')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-red-600 hover:text-white transition-all font-bold text-xs cursor-pointer active:scale-90"><Trash2 size={14} /> Hapus Terpilih</button>
                                </div>
                                <button onClick={() => setSelectedIds([])} className="p-2 hover:bg-white/10 rounded-full transition-colors cursor-pointer" title="Batal"><X size={18} className="text-zinc-400" /></button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <AdminTable 
                    activeTab="participants" 
                    loading={loading} 
                    error={isError} 
                    data={data} 
                    currentPage={currentPage} 
                    itemsPerPage={itemsPerPage} 
                    isBulkMode={isBulkMode} 
                    selectedIds={selectedIds} 
                    onSelect={toggleSelect} 
                    onDetail={(item) => { setSelectedItem(item); setIsDetailModalOpen(true); }} 
                    onDelete={handleDelete} 
                />

                <Pagination 
                    currentPage={currentPage}
                    totalPages={totalPages}
                    itemsPerPage={itemsPerPage}
                    setItemsPerPage={setItemsPerPage}
                    setCurrentPage={setCurrentPage}
                    totalItems={totalServerItems}
                />
            </div>

            <DetailModal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} activeTab="participants" selectedItem={selectedItem} />
        </div>
    );
};

export default Participants;
