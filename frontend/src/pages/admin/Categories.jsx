import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useOutletContext } from 'react-router';
import { 
    Plus, RefreshCw, Search, ChevronDown, Filter, Check, SortAsc, CheckSquare, X, Trash2, Radio, Video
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
import FormModal from '@/components/admin/FormModal';
import { CategoryForm } from '@/components/admin/AdminForms';

const Categories = () => {
    const { askConfirmation } = useOutletContext();
    
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [sortConfig, setSortConfig] = useState({ key: 'score_desc', direction: 'desc' });

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(window.innerWidth < 768 ? 5 : 10);

    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({});
    const [formErrors, setErrors] = useState({});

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
            const res = await api.get(`/admin/categories?sort_dir=${sortConfig.direction}`);
            setData(res.data);
            if (isManual) toast.success(<div className="text-left text-sm font-medium">Daftar kategori diperbarui.</div>);
        } catch (err) { 
            setIsError(true);
            toast.error(<div className="text-left text-sm font-medium">Gagal memuat daftar kategori.</div>); 
        } finally { setLoading(false); }
    }, [sortConfig]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(false));
    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);

    const handleAction = async (e) => {
        e.preventDefault();
        const success = await createOrUpdate('categories', formData, editMode ? formData.id : null);
        if (success) {
            setIsModalOpen(false);
            setFormData({});
        }
    };

    const handleDelete = (id) => {
        askConfirmation(async () => await deleteItem('categories', id), {
            title: 'Hapus Kategori?',
            message: 'Tindakan ini tidak dapat dibatalkan.',
            type: 'danger'
        });
    };

    const processedData = useMemo(() => {
        let result = [...data];
        if (debouncedSearch) {
            const s = debouncedSearch.toLowerCase();
            result = result.filter(item => item.name?.toLowerCase().includes(s));
        }
        return result;
    }, [data, debouncedSearch]);

    const paginatedData = useMemo(() => processedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage), [processedData, currentPage, itemsPerPage]);

    useEffect(() => {
        const handleClick = (e) => {
            if (filterRef.current && !filterRef.current.contains(e.target)) setIsFilterOpen(false);
            if (sortRef.current && !sortRef.current.contains(e.target)) setIsSortOpen(false);
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    const sortOptions = [
        { v: 'score_desc', l: 'Skor Rerata Tertinggi', d: 'desc' },
        { v: 'score_asc', l: 'Skor Rerata Terendah', d: 'asc' },
    ];

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Kategori Soal</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Manajemen pengelompokan pertanyaan kuis</p>
                </div>
                <div className="flex items-center gap-3">
                    <Tooltip content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom">
                        <button onClick={toggleAutoRefresh} className={cn("flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm cursor-pointer active:scale-95", isAutoRefresh ? "bg-red-600 text-white border-red-600" : "bg-white text-zinc-400 border-zinc-200 hover:text-zinc-600")}>
                            {isAutoRefresh ? <><Radio size={16} className="animate-pulse" /><span>LIVE NOW ({countdown}s)</span></> : <><Video size={16} /><span>WATCH LIVE</span></>}
                        </button>
                    </Tooltip>
                    <Tooltip content="Refresh Data" side="bottom">
                        <Button variant="secondary" onClick={() => fetchData(true)} disabled={loading} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm active:scale-95 disabled:opacity-50"><RefreshCw size={18} className={loading ? "animate-spin" : ""} /></Button>
                    </Tooltip>
                    <Button onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} size="sm" className="h-10 px-5 bg-zinc-900 text-white rounded-lg font-semibold hover:bg-zinc-800 shadow-sm active:scale-95"><Plus size={18} className="mr-2" /> Tambah Kategori</Button>
                </div>
            </div>

            <div className="space-y-4">
                <div className="flex flex-row flex-wrap items-center gap-2 sm:gap-3">
                    <button onClick={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }} className={cn("flex items-center gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit justify-between cursor-pointer active:scale-95", isBulkMode ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                        <CheckSquare size={16} className={isBulkMode ? "text-blue-600" : "text-zinc-400"} />
                        <span className="whitespace-nowrap">Pilih Banyak</span>
                    </button>

                    <div ref={sortRef} className="relative w-fit">
                        <button onClick={() => setIsSortOpen(!isSortOpen)} className={cn("flex items-center justify-between gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit cursor-pointer active:scale-95", isSortOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                            <div className="flex items-center gap-2"><SortAsc size={16} className="text-zinc-400" /><span>{sortOptions.find(o => o.d === sortConfig.direction)?.l || 'Sortir'}</span></div>
                            <ChevronDown size={14} className={cn("transition-transform", isSortOpen && "rotate-180")} />
                        </button>
                        {isSortOpen && (
                            <div className="absolute top-full left-0 mt-1 w-52 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                {sortOptions.map(opt => (
                                    <button key={opt.v} onClick={() => { setSortConfig({key: opt.v, direction: opt.d}); setIsSortOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between", sortConfig.direction === opt.d ? "text-blue-600 bg-blue-50" : "text-zinc-700")}>{opt.l}{sortConfig.direction === opt.d && <Check size={14} />}</button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input type="text" placeholder="Cari kategori..." className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm focus:border-zinc-400 transition-colors" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                        {searchTerm && <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full text-zinc-500 hover:bg-zinc-200 transition-all"><X size={12} /></button>}
                    </div>
                </div>

                <AdminTable activeTab="categories" loading={loading} error={isError} data={paginatedData} currentPage={currentPage} itemsPerPage={itemsPerPage} isBulkMode={isBulkMode} selectedIds={selectedIds} onSelect={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])} onDetail={(item) => { setSelectedItem(item); setIsDetailModalOpen(true); }} onEdit={(item) => { setFormData(item); setEditMode(true); setIsModalOpen(true); }} onDelete={handleDelete} />
                <Pagination currentPage={currentPage} totalPages={Math.max(1, Math.ceil(processedData.length / itemsPerPage))} itemsPerPage={itemsPerPage} setItemsPerPage={setItemsPerPage} setCurrentPage={setCurrentPage} totalItems={processedData.length} />
            </div>

            <FormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editMode ? 'Edit Kategori' : 'Tambah Kategori'} onSubmit={handleAction}>
                <CategoryForm formData={formData} setFormData={setFormData} errors={formErrors} />
            </FormModal>

            <DetailModal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} activeTab="categories" selectedItem={selectedItem} />
        </div>
    );
};

export default Categories;