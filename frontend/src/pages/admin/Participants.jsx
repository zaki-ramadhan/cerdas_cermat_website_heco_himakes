import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useOutletContext, useLocation } from 'react-router';
import { 
    RefreshCw, Search, ChevronDown, Filter, Check, SortAsc, Mail, FileDown,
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
    const { user, askConfirmation, hasActiveTask, showProcessInfo } = useOutletContext();
    const location = useLocation();
    
    const [data, setData] = useState([]);
    const [totalServerItems, setTotalServerItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [sortConfig, setSortConfig] = useState({ key: 'newest', direction: 'desc' });
    
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const filterRef = useRef(null);
    const sortRef = useRef(null);
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [isSortOpen, setIsSortOpen] = useState(false);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const fetchData = useCallback(async (isManual = false) => {
        setLoading(true);
        setIsError(false);
        try {
            const params = new URLSearchParams({
                page: currentPage,
                per_page: itemsPerPage,
                status: filterStatus,
                sort_key: sortConfig.key.includes('name') || sortConfig.key.includes('az') ? 'name' : (sortConfig.key === 'score' ? 'score' : 'created_at'),
                sort_dir: (sortConfig.key === 'az' || sortConfig.key === 'oldest' || sortConfig.key === 'score_asc') ? 'asc' : 'desc'
            });
            if (debouncedSearch) params.append('search', debouncedSearch);
            const res = await api.get(`/admin/participants?${params.toString()}`);
            setData(res.data.data || []);
            setTotalServerItems(res.data.total || 0);
            if (isManual) toast.success('Data diperbarui');
        } catch (err) { setIsError(true); toast.error('Gagal memuat data'); }
        finally { setLoading(false); }
    }, [currentPage, itemsPerPage, debouncedSearch, filterStatus, sortConfig]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(false));
    const { deleteItem } = useAdminActions(fetchData);

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const status = params.get('status');
        if (status) setFilterStatus(status);
    }, [location.search]);

    useEffect(() => {
        const handleClick = (e) => {
            if (filterRef.current && !filterRef.current.contains(e.target)) setIsFilterOpen(false);
            if (sortRef.current && !sortRef.current.contains(e.target)) setIsSortOpen(false);
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    const filterOptions = [
        { value: 'all', label: 'Semua Status' },
        { value: 'in_progress', label: 'Mengerjakan' },
        { value: 'submitted', label: 'Selesai Ujian' },
        { value: 'violation', label: 'Indikasi Curang' },
        { value: 'idle', label: 'Belum Mulai' }
    ];

    const sortOptions = [
        { v: 'az', l: 'Nama A-Z' }, { v: 'newest', l: 'Terbaru' }, { v: 'oldest', l: 'Terlama' }, { v: 'score', l: 'Skor Tertinggi' }
    ];

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Daftar Peserta</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Monitoring aktivitas dan kelola data seluruh peserta</p>
                </div>
                <div className="flex items-center gap-3">
                    <Tooltip content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom">
                        <button onClick={toggleAutoRefresh} className={cn("flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm cursor-pointer active:scale-95", isAutoRefresh ? "bg-red-600 text-white border-red-600" : "bg-white text-zinc-400 border-zinc-200 hover:text-zinc-600")}>
                            {isAutoRefresh ? <><Radio size={16} className="animate-pulse" /><span>LIVE NOW ({countdown}s)</span></> : <><Video size={16} /><span>WATCH LIVE</span></>}
                        </button>
                    </Tooltip>
                    <Tooltip content="Refresh Data" side="bottom">
                        <Button variant="secondary" onClick={() => fetchData(true)} disabled={loading} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm cursor-pointer active:scale-95 disabled:opacity-50"><RefreshCw size={18} className={loading ? "animate-spin" : ""} /></Button>
                    </Tooltip>
                </div>
            </div>

            <div className="space-y-6 pt-2">
                <div className="flex flex-col sm:flex-row justify-start items-center gap-3">
                    <button onClick={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }} className={cn("flex items-center gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-full sm:w-auto justify-between cursor-pointer active:scale-95", isBulkMode ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                        <CheckSquare size={16} className={isBulkMode ? "text-blue-600" : "text-zinc-400"} />
                        <span>Pilih Banyak</span>
                    </button>

                    <div ref={sortRef} className="relative w-full sm:w-auto">
                        <button onClick={() => setIsSortOpen(!isSortOpen)} className={cn("flex items-center justify-between gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-full cursor-pointer active:scale-95", isSortOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                            <div className="flex items-center gap-2"><SortAsc size={16} className="text-zinc-400" /><span>{sortOptions.find(o => o.v === sortConfig.key)?.l || 'Sortir'}</span></div>
                            <ChevronDown size={14} className={cn("transition-transform", isSortOpen && "rotate-180")} />
                        </button>
                        {isSortOpen && (
                            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                {sortOptions.map(opt => (
                                    <button key={opt.v} onClick={() => { setSortConfig({key: opt.v, direction: 'desc'}); setIsSortOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between", sortConfig.key === opt.v ? "text-blue-600 bg-blue-50" : "text-zinc-700")}>{opt.l}{sortConfig.key === opt.v && <Check size={14} />}</button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div ref={filterRef} className="relative w-full sm:w-auto">
                        <button onClick={() => setIsFilterOpen(!isFilterOpen)} className={cn("flex items-center justify-between gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-full cursor-pointer active:scale-95", isFilterOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                            <div className="flex items-center gap-2"><Filter size={16} className="text-zinc-400" /><span>{filterOptions.find(o => o.value === filterStatus)?.label || 'Filter'}</span></div>
                            <ChevronDown size={14} className={cn("transition-transform", isFilterOpen && "rotate-180")} />
                        </button>
                        {isFilterOpen && (
                            <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                {filterOptions.map(opt => (
                                    <button key={opt.value} onClick={() => { setFilterStatus(opt.value); setIsFilterOpen(false); setCurrentPage(1); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between", filterStatus === opt.value ? "text-blue-600 bg-blue-50" : "text-zinc-700")}>{opt.label}{filterStatus === opt.value && <Check size={14} />}</button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="relative flex-1 sm:ml-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input type="text" placeholder="Cari peserta..." className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm focus:border-zinc-400 transition-colors" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                        {searchTerm && <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full text-zinc-500 hover:bg-zinc-200 transition-all"><X size={12} /></button>}
                    </div>
                </div>

                <AnimatePresence>
                    {selectedIds.length > 0 && (
                        <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
                            <div className="bg-zinc-900 text-white px-6 py-3.5 rounded-2xl shadow-2xl flex items-center gap-6 border border-white/10">
                                <span className="text-sm font-bold">{selectedIds.length} Terpilih</span>
                                <div className="h-6 w-px bg-zinc-700" />
                                <div className="flex gap-2">
                                    <button onClick={() => handleBulkAction('reset')} className="px-4 py-2 bg-white/10 hover:bg-amber-500 rounded-lg text-xs font-bold transition-all"><RotateCcw size={14} className="inline mr-2" /> Reset</button>
                                    <button onClick={() => handleBulkAction('delete')} className="px-4 py-2 bg-white/10 hover:bg-red-600 rounded-lg text-xs font-bold transition-all"><Trash2 size={14} className="inline mr-2" /> Hapus</button>
                                </div>
                                <button onClick={() => setSelectedIds([])} className="p-1 hover:bg-white/10 rounded-full transition-all"><X size={18} /></button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <AdminTable activeTab="participants" user={user} loading={loading} error={isError} data={data} currentPage={currentPage} itemsPerPage={itemsPerPage} isBulkMode={isBulkMode} selectedIds={selectedIds} onSelect={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])} onDetail={(item) => { setSelectedItem(item); setIsDetailModalOpen(true); }} onDelete={(id) => askConfirmation(async () => await deleteItem('participants', id), {title:'Hapus?', message:'Data permanen.', type:'danger'})} />
                <Pagination currentPage={currentPage} totalPages={Math.max(1, Math.ceil(totalServerItems / itemsPerPage))} itemsPerPage={itemsPerPage} setItemsPerPage={setItemsPerPage} setCurrentPage={setCurrentPage} totalItems={totalServerItems} />
            </div>
            <DetailModal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} activeTab="participants" user={user} selectedItem={selectedItem} />
        </div>
    );
};

export default Participants;