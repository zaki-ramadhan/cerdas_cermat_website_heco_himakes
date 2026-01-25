import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useOutletContext } from 'react-router';
import {
    Plus, RefreshCw, Search, ChevronDown, ChevronLeft, ChevronRight,
    Filter, Check, SortAsc, CheckSquare, X, Radio, Video, Trash2, Loader2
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
import FormModal from '@/components/admin/FormModal';
import Pagination from '@/components/admin/Pagination';

const Questions = () => {
    const { askConfirmation } = useOutletContext();

    const [data, setData] = useState([]);
    const [categories, setCategories] = useState([]);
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

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({});
    const [formErrors, setFormErrors] = useState({});

    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const isFetching = useRef(false);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const fetchCategories = useCallback(async () => {
        try {
            const res = await api.get('/admin/categories');
            setCategories(res.data);
        } catch (err) { console.error(err); }
    }, []);

    const fetchData = useCallback(async (mode = false) => {
        // mode: false (initial), 'manual' (button), true (background)
        const isBackground = mode === true;
        const isManual = mode === 'manual';
        
        if (isFetching.current) return;
        isFetching.current = true;

        const toastId = "questions-fetch";

        // Munculkan loading toast jika manual refresh ATAU loading awal (bukan auto-refresh)
        if (isManual || (!isInitialized && !isBackground)) {
            toast.loading(
                <div className="text-left text-sm font-medium">
                    {isManual ? "Memperbarui bank soal..." : "Sedang memuat data halaman..."}
                </div>, 
                { toastId }
            );
        }

        if (!isBackground) setLoading(true);
        setIsError(false);

        // Timer untuk memastikan loading terlihat minimal 500ms jika loading aktif
        const startTime = Date.now();

        try {
            // Gunakan debouncedSearch dalam request ke backend
            const res = await api.get(`/admin/questions?search=${debouncedSearch}`);

            // Jeda tambahan jika terlalu cepat dan bukan background process
            if (!isBackground) {
                const elapsed = Date.now() - startTime;
                if (elapsed < 500) await new Promise(resolve => setTimeout(resolve, 500 - elapsed));
            }

            setData(res.data);
            
            if (isManual || (!isInitialized && !isBackground)) {
                toast.update(toastId, { 
                    render: <div className="text-left text-sm font-medium">{isManual ? "Bank soal diperbarui." : "Data halaman berhasil dimuat."}</div>, 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 2000 
                });
            }
            setIsInitialized(true);
        } catch (err) {
            setIsError(true);
            const errorMsg = "Gagal memuat daftar soal.";
            if (isManual || (!isInitialized && !isBackground)) {
                toast.update(toastId, { render: <div className="text-left text-sm font-medium">{errorMsg}</div>, type: "error", isLoading: false, autoClose: 3000 });
            } else if (!isBackground) {
                toast.error(<div className="text-left text-sm font-medium">{errorMsg}</div>, { toastId });
            }
        } finally {
            if (!isBackground) setLoading(false);
            isFetching.current = false;
        }
    }, [isInitialized, debouncedSearch]);

    // Gunakan true agar tabel tidak nge-blur saat update data setelah aksi CRUD
    const { deleteItem, createOrUpdate } = useAdminActions(() => fetchData(true));

    // Auto refresh juga gunakan mode background (true)
    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(true));

    useEffect(() => {
        fetchCategories();
        fetchData(false); // Initial load tetap butuh loading state
    }, [fetchCategories, fetchData]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (filterRef.current && !filterRef.current.contains(event.target)) setIsFilterOpen(false);
            if (sortRef.current && !sortRef.current.contains(event.target)) setIsSortOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSelectAll = async (currentPageIds, shouldSelect) => {
        if (shouldSelect) {
            const loadToast = toast.loading("Memilih seluruh data dari server...");
            try {
                const res = await api.get(`/admin/all-ids?target=questions&search=${debouncedSearch}&category_id=${filterStatus}`);
                setSelectedIds(res.data);
                toast.update(loadToast, { render: `${res.data.length} pertanyaan terpilih`, type: "success", isLoading: false, autoClose: 2000 });
            } catch (err) {
                toast.update(loadToast, { render: "Gagal memilih seluruh data", type: "error", isLoading: false, autoClose: 3000 });
            }
        } else {
            setSelectedIds([]);
        }
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setFormErrors({});

        // Helper untuk cek konten HTML kosong
        const isHtmlEmpty = (html) => {
            if (!html) return true;
            if (typeof html !== 'string') return true;

            // Bersihkan tag HTML
            const doc = new DOMParser().parseFromString(html, 'text/html');
            let text = doc.body.textContent || "";

            // Bersihkan whitespace bandel (nbsp, zero-width space, dll)
            text = text.replace(/[\u200B-\u200D\uFEFF]/g, ''); // Hapus zero-width chars
            text = text.replace(/\u00A0/g, ' '); // Ganti nbsp dengan spasi biasa

            return text.trim().length === 0 && !doc.body.querySelector('img');
        };

        // Validasi Manual Sebelum Submit
        const errors = {};

        // 1. Cek Soal Kosong
        if (isHtmlEmpty(formData.question_text)) {
            errors.question_text = ["Isi pertanyaan wajib diisi."];
        }

        // 2. Cek Opsi Jawaban
        if (!formData.options || !Array.isArray(formData.options) || formData.options.length < 4) {
            errors.options = ["Soal harus memiliki 4 opsi jawaban."];
        } else {
            let hasCorrectAnswer = false;

            formData.options.forEach((opt, idx) => {
                if (isHtmlEmpty(opt.option_text)) {
                    errors[`options.${idx}.option_text`] = ["Opsi ini tidak boleh kosong."];
                }
                if (opt.is_correct) hasCorrectAnswer = true;
            });

            if (!hasCorrectAnswer) {
                errors.options = ["Harap tentukan satu kunci jawaban."];
            }
        }

        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            toast.error('Mohon lengkapi data soal dengan benar.');
            return;
        }

        const result = await createOrUpdate('questions', editMode, selectedItem?.id, formData);
        if (result.success) {
            setIsModalOpen(false);
            toast.success(<div className="text-left text-sm font-medium">Pertanyaan berhasil {editMode ? 'diperbarui' : 'ditambahkan'}.</div>);
        } else if (result.errors) {
            setFormErrors(result.errors);
            toast.error(<div className="text-left text-sm font-medium">Mohon periksa kembali input Anda.</div>);
        }
    };

    const openEditModal = (item) => {
        setSelectedItem(item);
        setEditMode(true);
        setFormData({
            category_id: item.category_id,
            question_text: item.question_text,
            points: item.points,
            image_url: item.image_url || '',
            options: item.options || []
        });
        setFormErrors({});
        setIsModalOpen(true);
    };

    const openDetail = (item) => {
        setSelectedItem(item);
        setIsDetailModalOpen(true);
    };

    const handleDelete = (id) => {
        askConfirmation(async () => {
            await deleteItem('questions', id);
        }, {
            title: 'Hapus Pertanyaan?',
            message: (
                <>
                    Apakah Anda yakin ingin menghapus soal ini? 
                    Tindakan ini <span className="font-medium text-red-600">tidak dapat dibatalkan</span> dan soal akan hilang dari bank soal.
                </>
            ),
            type: 'danger'
        });
    };

    const toggleSelect = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const handleBulkAction = async (type) => {
        askConfirmation(async () => {
            const loadToast = toast.loading(`Sedang menghapus ${selectedIds.length} soal...`);
            try {
                await api.post('/admin/bulk-action', { type: 'delete', target: 'questions', ids: selectedIds });
                toast.update(loadToast, {
                    render: <div className="text-left text-sm font-medium">Aksi masal berhasil!<br/>{selectedIds.length} pertanyaan telah dihapus.</div>,
                    type: "success",
                    isLoading: false,
                    autoClose: 3000
                });
                setSelectedIds([]);
                setIsBulkMode(false);
                fetchData();
            } catch (err) {
                toast.update(loadToast, { render: 'Gagal memproses aksi masal.', type: "error", isLoading: false, autoClose: 3000 });
            }
        }, {
            title: `Hapus ${selectedIds.length} Soal?`,
            message: (
                <>
                    Anda akan menghapus <span className="font-medium text-zinc-900">{selectedIds.length} pertanyaan</span> sekaligus. 
                    Data yang sudah dihapus <span className="font-medium text-red-600">tidak dapat dikembalikan</span>.
                </>
            ),
            type: 'danger',
            confirmText: 'Ya, Hapus Semua'
        });
    };

    const processedData = useMemo(() => {
        let result = [...data];
        if (filterStatus !== 'all') {
            result = result.filter(item => item.category_id.toString() === filterStatus);
        }
        if (sortConfig.key) {
            result.sort((a, b) => {
                let aVal, bVal;
                if (sortConfig.key === 'newest') { aVal = new Date(b.created_at || 0); bVal = new Date(a.created_at || 0); }
                else if (sortConfig.key === 'oldest') { aVal = new Date(a.created_at || 0); bVal = new Date(b.created_at || 0); }
                else if (sortConfig.key === 'az' || sortConfig.key === 'za') {
                    aVal = (a.question_text || '').toLowerCase(); bVal = (b.question_text || '').toLowerCase();
                    if (sortConfig.key === 'za') [aVal, bVal] = [bVal, aVal];
                }
                else if (sortConfig.key === 'cat_az' || sortConfig.key === 'cat_za') {
                    aVal = (a.category?.name || '').toLowerCase(); bVal = (b.category?.name || '').toLowerCase();
                    if (sortConfig.key === 'cat_za') [aVal, bVal] = [bVal, aVal];
                }
                return aVal < bVal ? -1 : (aVal > bVal ? 1 : 0);
            });
        }
        return result;
    }, [data, debouncedSearch, filterStatus, sortConfig]);

    const paginatedData = useMemo(() => {
        return processedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
    }, [processedData, currentPage, itemsPerPage]);

    const filterOptions = [
        { value: 'all', label: 'Semua Kategori' },
        ...categories.map(c => ({ value: c.id.toString(), label: c.name }))
    ];

    const sortOptions = [
        { value: 'newest', label: 'Terbaru' },
        { value: 'oldest', label: 'Terlama' },
        { value: 'az', label: 'Soal A-Z' },
        { value: 'za', label: 'Soal Z-A' },
        { value: 'cat_az', label: 'Kategori A-Z' },
        { value: 'cat_za', label: 'Kategori Z-A' }
    ];

    const totalPages = Math.max(1, Math.ceil(processedData.length / itemsPerPage));

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Bank Soal</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Manajemen pertanyaan kuis</p>
                </div>
                <div className="flex items-center flex-wrap gap-3">
                    <Tooltip content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom" disabled={loading}>
                        <button 
                            onClick={toggleAutoRefresh} 
                            disabled={loading}
                            className={cn(
                                "flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95 disabled:cursor-wait", 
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
                        <Button variant="secondary" onClick={() => fetchData('manual')} disabled={loading} className="h-10 w-10 p-0 bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm enabled:active:scale-95 disabled:cursor-wait">
                            <RefreshCw size={18} className={cn("transition-all", loading && "animate-spin")} />
                        </Button>
                    </Tooltip>
                    <Button
                        onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }}
                        disabled={loading}
                        className="h-10 pl-3 pr-5 bg-zinc-900 text-white rounded-lg font-semibold enabled:hover:bg-zinc-800 shadow-sm enabled:active:scale-95 disabled:cursor-wait whitespace-nowrap"
                    >
                        <Plus size={18} className="mr-2" /> Tambah Soal
                    </Button>
                </div>
            </div>

            <div className="space-y-4">
                <div className="flex flex-row flex-wrap items-center gap-2 sm:gap-3">
                    <button onClick={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit justify-between cursor-pointer active:scale-[0.98]", isBulkMode ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                        <div className="flex items-center gap-2"><CheckSquare size={16} className={isBulkMode ? "text-blue-600" : "text-zinc-400"} /><span className="whitespace-nowrap">Pilih Banyak</span></div>
                    </button>

                    <div ref={sortRef} className="relative w-fit">
                        <button onClick={() => setIsSortOpen(!isSortOpen)} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit justify-between cursor-pointer active:scale-95", isSortOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                            <div className="flex items-center gap-2"><SortAsc size={16} /> <span className="whitespace-nowrap">{sortOptions.find(o => o.value === sortConfig.key)?.label || 'Sortir'}</span></div><ChevronDown size={14} className={cn("transition-transform", isSortOpen && "rotate-180")} />
                        </button>
                        {isSortOpen && (
                            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                {sortOptions.map((opt) => (<button key={opt.value} onClick={() => { setSortConfig({ key: opt.value, direction: 'asc' }); setIsSortOpen(false); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between", sortConfig.key === opt.value ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>{opt.label}{sortConfig.key === opt.value && <Check size={14} />}</button>))}
                            </div>
                        )}
                    </div>

                    <div ref={filterRef} className="relative w-fit">
                        <button onClick={() => setIsFilterOpen(!isFilterOpen)} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit justify-between cursor-pointer active:scale-95", isFilterOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                            <div className="flex items-center gap-2"><Filter size={16} /> <span className="whitespace-nowrap">{filterOptions.find(o => o.value === filterStatus)?.label || 'Filter'}</span></div><ChevronDown size={14} className={cn("transition-transform", isFilterOpen && "rotate-180")} />
                        </button>
                        {isFilterOpen && (
                            <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                {filterOptions.map((opt) => (<button key={opt.value} onClick={() => { setFilterStatus(opt.value); setIsFilterOpen(false); setCurrentPage(1); }} className={cn("w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between", filterStatus === opt.value ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}>{opt.label}{filterStatus === opt.value && <Check size={14} />}</button>))}
                            </div>
                        )}
                    </div>

                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input 
                            type="text" 
                            placeholder="Cari pertanyaan..." 
                            className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm focus:border-zinc-400 transition-colors disabled:cursor-wait" 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            disabled={loading}
                        />
                        {searchTerm && (
                            <button 
                                onClick={() => setSearchTerm('')} 
                                disabled={loading}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full enabled:hover:bg-zinc-200 text-zinc-500 transition-all disabled:cursor-wait"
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
                                <button onClick={() => handleBulkAction('delete')} className="flex flex-col md:flex-row items-center gap-1 md:gap-2 p-2.5 px-4 bg-white/5 enabled:hover:bg-red-500/20 rounded-lg transition-all group min-w-[70px] md:min-w-0 enabled:cursor-pointer enabled:active:scale-95">
                                    <Trash2 size={16} className="md:w-[18px] enabled:group-hover:text-red-400 transition-colors" />
                                    <span className="text-[10px] font-bold uppercase tracking-wider enabled:group-hover:text-red-400 transition-colors">Hapus</span>
                                </button>
                                <div className="h-8 md:h-10 w-px bg-zinc-700" />
                                <button onClick={() => setSelectedIds([])} className="p-1.5 md:p-2 hover:bg-white/10 rounded-full transition-all text-zinc-400 hover:text-white">
                                    <X size={18} className="md:w-5 md:h-5" />
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <AdminTable
                    activeTab="questions"
                    loading={loading}
                    error={isError}
                    data={paginatedData}
                    currentPage={currentPage}
                    itemsPerPage={itemsPerPage}
                    isBulkMode={isBulkMode}
                    selectedIds={selectedIds}
                    onSelect={toggleSelect}
                    onSelectAll={handleSelectAll}
                    onDetail={openDetail}
                    onEdit={openEditModal}
                    onDelete={handleDelete}
                />

                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    itemsPerPage={itemsPerPage}
                    setItemsPerPage={setItemsPerPage}
                    setCurrentPage={setCurrentPage}
                    totalItems={processedData.length}
                />
            </div>

            <DetailModal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} activeTab="questions" selectedItem={selectedItem} />
            <FormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} activeTab="questions" editMode={editMode} formData={formData} setFormData={setFormData} categories={categories} errors={formErrors} onSubmit={handleFormSubmit} />
        </div>
    );
};

export default Questions;
