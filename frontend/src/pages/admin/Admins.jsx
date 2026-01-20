import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useOutletContext } from 'react-router';
import { Plus, RefreshCw, Search, CheckSquare, X, Trash2, Video, Radio, ChevronDown, Check, SortAsc } from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

import api from '@/api/axios';
import { cn } from '@/utils/utils';
import { useAdminActions } from '@/hooks/useAdminActions';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { Button, Tooltip } from '@/components/ui';
import AdminTable from '@/components/admin/AdminTable';
import FormModal from '@/components/admin/FormModal';
import Pagination from '@/components/admin/Pagination';

const Admins = () => {
    const { askConfirmation } = useOutletContext();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({});
    const [formErrors, setFormErrors] = useState({});
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const [sortConfig, setSortConfig] = useState({ key: 'newest', direction: 'desc' });
    const [isSortOpen, setIsSortOpen] = useState(false);
    const sortRef = useRef(null);

    const fetchData = useCallback(async (isManual = false) => {
        setLoading(true);
        setIsError(false);
        try {
            const res = await api.get('/admin/admins');
            setData(res.data);
            if (isManual === true) toast.success('Daftar administrator diperbarui');
        } catch (err) { setIsError(true); toast.error('Gagal memuat daftar admin'); }
        finally { setLoading(false); }
    }, []);

    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);
    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(false));

    useEffect(() => { fetchData(); }, [fetchData]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (sortRef.current && !sortRef.current.contains(event.target)) setIsSortOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setFormErrors({}); // Reset errors
        const result = await createOrUpdate('admins', editMode, selectedItem?.id, formData);
        if (result.success) {
            setIsModalOpen(false);
        } else if (result.errors) {
            setFormErrors(result.errors);
        }
    };

    const openEditModal = (item) => {
        setSelectedItem(item);
        setEditMode(true);
        setFormData({ name: item.name, email: item.email, password: '' });
        setFormErrors({});
        setIsModalOpen(true);
    };

    const handleDelete = (id) => {
        askConfirmation(async () => { await deleteItem('admins', id); }, {
            title: 'Hapus Admin?', message: 'Hapus akun administrator ini?', type: 'danger'
        });
    };

    const handleBulkAction = async () => {
        askConfirmation(async () => {
            const loadToast = toast.loading(`Menghapus ${selectedIds.length} admin...`);
            try {
                await api.post('/admin/bulk-action', { type: 'delete', target: 'admins', ids: selectedIds });
                toast.update(loadToast, { render: `Berhasil dihapus`, type: "success", isLoading: false, autoClose: 3000 });
                setSelectedIds([]); setIsBulkMode(false); fetchData();
            } catch (err) {
                toast.update(loadToast, { render: err.response?.data?.message || `Gagal`, type: "error", isLoading: false, autoClose: 3000 });
            }
        }, { title: `Aksi Masal: Hapus?`, message: `Hapus ${selectedIds.length} admin sekaligus?`, type: 'danger' });
    };

    const processedData = useMemo(() => {
        let result = [...data];
        if (searchTerm) result = result.filter(item => item.name?.toLowerCase().includes(searchTerm.toLowerCase()) || item.email?.toLowerCase().includes(searchTerm.toLowerCase()));
        
        if (sortConfig.key) {
            result.sort((a, b) => {
                let aVal, bVal;
                if (sortConfig.key === 'az' || sortConfig.key === 'za') {
                    aVal = (a.name || '').toLowerCase(); bVal = (b.name || '').toLowerCase();
                    if (sortConfig.key === 'za') [aVal, bVal] = [bVal, aVal];
                } else if (sortConfig.key === 'email') {
                    aVal = (a.email || '').toLowerCase(); bVal = (b.email || '').toLowerCase();
                } else if (sortConfig.key === 'newest') {
                    aVal = new Date(b.created_at || 0); bVal = new Date(a.created_at || 0);
                } else if (sortConfig.key === 'oldest') {
                    aVal = new Date(a.created_at || 0); bVal = new Date(b.created_at || 0);
                }
                return aVal < bVal ? -1 : (aVal > bVal ? 1 : 0);
            });
        }
        
        return result;
    }, [data, searchTerm, sortConfig]);

    const paginatedData = useMemo(() => processedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage), [processedData, currentPage, itemsPerPage]);
    const totalPages = Math.max(1, Math.ceil(processedData.length / itemsPerPage));

    const sortOptions = [
        { value: 'newest', label: 'Terbaru' },
        { value: 'oldest', label: 'Terlama' },
        { value: 'az', label: 'Nama A-Z' },
        { value: 'za', label: 'Nama Z-A' },
        { value: 'email', label: 'Email' },
    ];

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Manajemen Admin</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Kelola hak akses administrator sistem</p>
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
                    <Tooltip content="Refresh Data" side="bottom">
                        <Button variant="secondary" onClick={() => fetchData(true)} disabled={loading} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm cursor-pointer active:scale-95 disabled:opacity-50">
                            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                        </Button>
                    </Tooltip>
                    <Button onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} size="sm" className="h-10 px-5 bg-zinc-900 text-white rounded-lg font-semibold hover:bg-zinc-800 shadow-sm active:scale-95"><Plus size={18} className="mr-2" /> Tambah Admin</Button>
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

                    <div className="relative flex-1 sm:ml-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input type="text" placeholder="Cari nama atau email..." className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm focus:border-zinc-400 transition-colors" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                        {searchTerm && <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full text-zinc-500 hover:bg-zinc-200 transition-all"><X size={12} /></button>}
                    </div>
                </div>

                <AnimatePresence>
                    {selectedIds.length > 0 && (
                        <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} className="fixed bottom-2 left-1/2 -translate-x-1/2 z-50 w-fit">
                            <div className="bg-zinc-900/90 backdrop-blur-md text-white px-6 py-3 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-6">
                                <div className="flex flex-col space-y-1"><span className="text-xs font-black uppercase tracking-widest text-zinc-500 leading-none">Terpilih</span><span className="text-sm font-bold">{selectedIds.length} Data</span></div>
                                <div className="h-8 w-px bg-zinc-700" />
                                <button onClick={handleBulkAction} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-red-600 hover:text-white transition-all font-bold text-xs cursor-pointer active:scale-90"><Trash2 size={14} /> Hapus Terpilih</button>
                                <button onClick={() => setSelectedIds([])} className="p-2 hover:bg-white/10 rounded-full transition-colors cursor-pointer" title="Batal"><X size={18} className="text-zinc-400" /></button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <AdminTable activeTab="admins" loading={loading} error={isError} data={paginatedData} currentPage={currentPage} itemsPerPage={itemsPerPage} isBulkMode={isBulkMode} selectedIds={selectedIds} onSelect={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])} onEdit={openEditModal} onDelete={handleDelete} />

                <Pagination 
                    currentPage={currentPage}
                    totalPages={totalPages}
                    itemsPerPage={itemsPerPage}
                    setItemsPerPage={setItemsPerPage}
                    setCurrentPage={setCurrentPage}
                    totalItems={processedData.length}
                />
            </div>

            <FormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} activeTab="admins" editMode={editMode} formData={formData} setFormData={setFormData} errors={formErrors} onSubmit={handleFormSubmit} />
        </div>
    );
};

export default Admins;
