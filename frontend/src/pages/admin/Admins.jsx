import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useOutletContext } from 'react-router';
import { Plus, RefreshCw, Search, CheckSquare, X, Trash2, Video, Radio, ChevronDown, Check, SortAsc, UserCheck, Loader2 } from 'lucide-react';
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
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({});
    const [formErrors, setFormErrors] = useState({});
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const isFetching = useRef(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(window.innerWidth < 768 ? 5 : 10);

    const [sortConfig, setSortConfig] = useState({ key: 'newest', direction: 'desc' });
    const [isSortOpen, setIsSortOpen] = useState(false);
    const sortRef = useRef(null);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const fetchData = useCallback(async (isManual = false, isAuto = false) => {
        if (isFetching.current) return;
        isFetching.current = true;

        const toastId = "admins-fetch";
        // Munculkan loading toast jika manual refresh ATAU loading awal (bukan auto-refresh)
        if (isManual || (!isInitialized && !isAuto)) {
            toast.loading(
                <div className="text-left text-sm font-medium">
                    {isManual ? "Memperbarui data admin..." : "Sedang memuat data halaman..."}
                </div>, 
                { toastId }
            );
        }

        setLoading(true);
        setIsError(false);
        try {
            const res = await api.get('/admin/admins');
            setData(res.data);
            
            if (isManual || (!isInitialized && !isAuto)) {
                toast.update(toastId, { 
                    render: <div className="text-left text-sm font-medium">{isManual ? "Daftar administrator diperbarui." : "Data halaman berhasil dimuat."}</div>, 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 2000 
                });
            }
            setIsInitialized(true);
        } catch (err) { 
            setIsError(true); 
            const errorMsg = "Gagal memuat daftar admin.";
            if (isManual || (!isInitialized && !isAuto)) {
                toast.update(toastId, { render: <div className="text-left text-sm font-medium">{errorMsg}</div>, type: "error", isLoading: false, autoClose: 3000 });
            } else {
                toast.error(<div className="text-left text-sm font-medium">{errorMsg}</div>, { toastId }); 
            }
        }
        finally { 
            setLoading(false); 
            isFetching.current = false;
        }
    }, [isInitialized, debouncedSearch]);

    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);
    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(false, true));

    const handleSelectAll = async (currentPageIds, shouldSelect) => {
        if (shouldSelect) {
            const loadToast = toast.loading("Memilih seluruh data dari server...");
            try {
                const res = await api.get(`/admin/all-ids?target=admins&search=${debouncedSearch}`);
                setSelectedIds(res.data);
                toast.update(loadToast, { render: `${res.data.length} admin terpilih`, type: "success", isLoading: false, autoClose: 2000 });
            } catch (err) {
                toast.update(loadToast, { render: "Gagal memilih seluruh data", type: "error", isLoading: false, autoClose: 3000 });
            }
        } else {
            setSelectedIds([]);
        }
    };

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
        setFormErrors({});
        const result = await createOrUpdate('admins', editMode, selectedItem?.id, formData);
        if (result.success) {
            setIsModalOpen(false);
            toast.success(<div className="text-left text-sm font-medium">Data administrator berhasil {editMode ? 'diperbarui' : 'ditambahkan'}.</div>);
        } else if (result.errors) {
            setFormErrors(result.errors);
            toast.error(<div className="text-left text-sm font-medium">Mohon periksa kembali input Anda.</div>);
        } else {
            toast.error(<div className="text-left text-sm font-medium">Terjadi kesalahan saat menyimpan data.</div>);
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
            title: 'Hapus Admin?', 
            message: (
                <>
                    Hapus akun administrator ini? Pengguna tersebut akan <span className="font-medium text-red-600">kehilangan seluruh akses</span> ke dashboard admin.
                </>
            ),
            type: 'danger'
        });
    };

    const handleBulkAction = async () => {
        askConfirmation(async () => {
            const loadToast = toast.loading(`Menghapus ${selectedIds.length} admin...`);
            try {
                await api.post('/admin/bulk-action', { type: 'delete', target: 'admins', ids: selectedIds });
                toast.update(loadToast, { 
                    render: <div className="text-left text-sm font-medium">Aksi masal berhasil!<br/>{selectedIds.length} admin telah dihapus.</div>, 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 3000 
                });
                setSelectedIds([]); setIsBulkMode(false); fetchData();
            } catch (err) {
                toast.update(loadToast, { render: <div className="text-left text-sm font-medium">{err.response?.data?.message || "Gagal memproses aksi masal."}</div>, type: "error", isLoading: false, autoClose: 3000 });
            }
        }, { 
            title: `Hapus Masal Admin?`, 
            message: (
                <>Anda akan menghapus <span className="font-medium text-zinc-900">{selectedIds.length} administrator</span> sekaligus. Seluruh <span className="font-medium text-red-600">hak akses sistem</span> mereka akan dicabut permanen.</>
            ), 
            type: 'danger',
            confirmText: 'Ya, Hapus Semua'
        });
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
                } else if (sortConfig.key === 'email_asc' || sortConfig.key === 'email_desc') {
                    aVal = (a.email || '').toLowerCase(); bVal = (b.email || '').toLowerCase();
                    if (sortConfig.key === 'email_desc') [aVal, bVal] = [bVal, aVal];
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
        { value: 'email_asc', label: 'Email A-Z' },
        { value: 'email_desc', label: 'Email Z-A' },
    ];

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Manajemen Admin</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Kelola hak akses administrator sistem</p>
                </div>
                <div className="flex items-center flex-wrap gap-3">
                    <Tooltip content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom" disabled={loading}>
                        <button 
                            onClick={toggleAutoRefresh} 
                            disabled={loading}
                            className={cn(
                                "flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait", 
                                isAutoRefresh ? "bg-red-600 text-white border-red-600" : "bg-white text-zinc-400 border-zinc-200 enabled:hover:text-zinc-600",
                                !loading && "enabled:cursor-pointer"
                            )}
                        >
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
                    <Tooltip content="Refresh Data" side="bottom" disabled={loading}>
                        <Button variant="secondary" onClick={() => fetchData(true)} disabled={loading} className="h-10 w-10 p-0 bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait">
                            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                        </Button>
                    </Tooltip>
                    <Button 
                        onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} 
                        disabled={loading}
                        className="h-10 pl-3 pr-5 bg-zinc-900 text-white rounded-lg font-semibold enabled:hover:bg-zinc-800 shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait whitespace-nowrap"
                    >
                        <Plus size={18} className="mr-2" /> Tambah Admin
                    </Button>
                </div>
            </div>

            <div className="space-y-4">
                <div className="flex flex-row flex-wrap items-center gap-2 sm:gap-3">
                    <button onClick={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit justify-between cursor-pointer active:scale-[0.98]", isBulkMode ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                        <div className="flex items-center gap-2"><CheckSquare size={16} className={isBulkMode ? "text-blue-600" : "text-zinc-400"} /><span className="whitespace-nowrap">Pilih Banyak</span></div>
                    </button>
                    
                    <div ref={sortRef} className="relative w-fit">
                        <button onClick={() => setIsSortOpen(!isSortOpen)} className={cn("flex items-center justify-between gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit cursor-pointer active:scale-95", isSortOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                            <div className="flex items-center gap-2"><SortAsc size={16} /> <span className="whitespace-nowrap">{sortOptions.find(o => o.value === sortConfig.key)?.label || 'Sortir'}</span></div><ChevronDown size={14} className={cn("transition-transform", isSortOpen && "rotate-180")} />
                        </button>
                        {isSortOpen && (
                            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                {sortOptions.map((opt) => (<button key={opt.value} onClick={() => { setSortConfig({ key: opt.value, direction: 'asc' }); setIsSortOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between", sortConfig.key === opt.value ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>{opt.label}{sortConfig.key === opt.value && <Check size={14} />}</button>))}
                            </div>
                        )}
                    </div>

                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input 
                            type="text" 
                            placeholder="Cari admin..." 
                            className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm focus:border-zinc-400 transition-colors disabled:cursor-wait" 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            disabled={loading}
                        />
                        {searchTerm && (
                            <button 
                                onClick={() => setSearchTerm('')} 
                                disabled={loading}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full text-zinc-500 enabled:hover:bg-zinc-200 transition-all enabled:cursor-pointer disabled:cursor-wait"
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
                                <div className="flex gap-2 md:gap-3">
                                    <button onClick={handleBulkAction} className="flex flex-col md:flex-row items-center gap-1 md:gap-2 p-2.5 px-4 bg-white/5 enabled:hover:bg-red-500/20 rounded-lg transition-all group min-w-[70px] md:min-w-0 enabled:cursor-pointer enabled:active:scale-95">
                                        <Trash2 size={16} className="md:w-[18px] enabled:group-hover:text-red-400 transition-colors" />
                                        <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-wider enabled:group-hover:text-red-400 transition-colors">Hapus</span>
                                    </button>
                                </div>
                                <div className="h-8 md:h-10 w-px bg-zinc-700" />
                                <button onClick={() => setSelectedIds([])} className="p-1.5 md:p-2 enabled:hover:bg-white/10 rounded-full transition-all text-zinc-400 enabled:hover:text-white">
                                    <X size={18} className="md:w-5 md:h-5" />
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <AdminTable 
                    activeTab="admins" 
                    loading={loading} 
                    error={isError} 
                    data={paginatedData} 
                    currentPage={currentPage} 
                    itemsPerPage={itemsPerPage} 
                    isBulkMode={isBulkMode} 
                    selectedIds={selectedIds} 
                    onSelect={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])} 
                    onSelectAll={handleSelectAll}
                    onEdit={openEditModal} 
                    onDelete={handleDelete} 
                />

                {data.length === 0 && !loading && !isError && !searchTerm && (
                    <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-20 text-center">
                        <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-zinc-100 shadow-sm">
                            <UserCheck size={32} className="text-zinc-300" />
                        </div>
                        <h3 className="text-lg font-bold text-zinc-900">Belum Ada Admin</h3>
                        <p className="text-sm text-zinc-500 max-w-xs mx-auto mt-2 mb-6 leading-relaxed">
                            Tambahkan administrator baru untuk membantu manajemen sistem ujian.
                        </p>
                        <Button onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} className="bg-zinc-900 text-white px-6">
                            <Plus size={18} className="mr-2" /> Tambah Admin Pertama
                        </Button>
                    </div>
                )}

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
