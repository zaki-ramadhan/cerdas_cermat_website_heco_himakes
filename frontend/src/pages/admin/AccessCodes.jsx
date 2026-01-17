import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useOutletContext } from 'react-router';
import { Plus, RefreshCw, Search, ChevronDown, ChevronLeft, ChevronRight, CheckSquare, X, Trash2, ShieldAlert, Zap, Radio, Video } from 'lucide-react';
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

const AccessCodes = () => {
    const { askConfirmation } = useOutletContext();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({});
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setIsError(false);
        try {
            const res = await api.get('/admin/access-codes');
            setData(res.data);
        } catch (err) { setIsError(true); toast.error('Gagal memuat kode akses'); }
        finally { setLoading(false); }
    }, []);

    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);
    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(fetchData);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        const success = await createOrUpdate('access-codes', editMode, selectedItem?.id, formData);
        if (success) setIsModalOpen(false);
    };

    const openEditModal = (item) => {
        setSelectedItem(item);
        setEditMode(true);
        const formatForInput = (isoString) => isoString ? new Date(isoString).toISOString().slice(0, 16) : '';
        setFormData({ code: item.code, duration: item.duration, usage_limit: item.usage_limit, start_at: formatForInput(item.start_at), expires_at: formatForInput(item.expires_at) });
        setIsModalOpen(true);
    };

    const handleToggleActive = async (id) => {
        try {
            const res = await api.patch(`/admin/access-codes/toggle/${id}`);
            toast.success(res.data.message);
            fetchData();
        } catch (err) { toast.error(err.response?.data?.message || "Gagal mengubah status kode."); }
    };

    const handleSendAccessCode = (code) => {
        askConfirmation(async () => {
            const loadToast = toast.loading(`Mengirim kode ${code.code}...`);
            try {
                const res = await api.post('/admin/access-codes/send', { access_code_id: code.id });
                toast.update(loadToast, { render: res.data.message, type: "success", isLoading: false, autoClose: 5000 });
            } catch (err) {
                toast.update(loadToast, { render: "Gagal mengirim kode.", type: "error", isLoading: false, autoClose: 5000 });
            }
        }, { title: 'Kirim Kode?', message: `Kirim '${code.code}' ke seluruh peserta terverifikasi?`, type: 'info' });
    };

    const handleDelete = (id) => {
        askConfirmation(async () => { await deleteItem('access-codes', id); }, {
            title: 'Konfirmasi Hapus', message: 'Hapus kode akses ini?', type: 'danger'
        });
    };

    const handleBulkAction = async () => {
        askConfirmation(async () => {
            const loadToast = toast.loading(`Menghapus ${selectedIds.length} kode...`);
            try {
                await api.post('/admin/bulk-action', { type: 'delete', target: 'access-codes', ids: selectedIds });
                toast.update(loadToast, { render: `Berhasil dihapus`, type: "success", isLoading: false, autoClose: 3000 });
                setSelectedIds([]); setIsBulkMode(false); fetchData();
            } catch (err) {
                toast.update(loadToast, { render: `Gagal`, type: "error", isLoading: false, autoClose: 3000 });
            }
        }, { title: `Aksi Masal: Hapus?`, message: `Hapus ${selectedIds.length} kode sekaligus?`, type: 'danger' });
    };

    const processedData = useMemo(() => {
        let result = [...data];
        if (searchTerm) result = result.filter(item => item.code?.toLowerCase().includes(searchTerm.toLowerCase()));
        return result;
    }, [data, searchTerm]);

    const paginatedData = useMemo(() => processedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage), [processedData, currentPage, itemsPerPage]);
    const totalPages = Math.max(1, Math.ceil(processedData.length / itemsPerPage));

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Kode Akses</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Manajemen token masuk ujian</p>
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
                        <Button variant="secondary" onClick={fetchData} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm active:scale-95"><RefreshCw size={18} className={loading ? "animate-spin" : ""} /></Button>
                    </Tooltip>
                    <Button onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} size="sm" className="h-10 px-5 bg-zinc-900 text-white rounded-lg font-semibold hover:bg-zinc-800 shadow-sm active:scale-95"><Plus size={18} className="mr-2" /> Tambah Kode</Button>
                </div>
            </div>

            {data.length === 0 && !loading && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-50 border border-red-100 p-5 rounded-xl flex flex-col sm:flex-row sm:items-center gap-5">
                    <div className="flex items-center gap-4 flex-1">
                        <div className="bg-red-100 p-2.5 rounded-lg text-red-600 shrink-0"><ShieldAlert size={22} /></div>
                        <div>
                            <h4 className="text-sm font-bold text-red-900 tracking-tight">Peringatan Kritikal</h4>
                            <p className="text-xs text-red-600 font-medium mt-0.5">Sistem belum memiliki kode akses.</p>
                        </div>
                    </div>
                    <Button onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} size="sm" className="bg-red-600 hover:bg-red-700 text-white font-bold text-[10px] uppercase h-10 px-6 rounded-lg shadow-none active:scale-95 shrink-0 border-0">Buat Kode Pertama</Button>
                </motion.div>
            )}

            {data.length > 0 && !data.some(c => c.is_active) && !loading && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-amber-50 border border-amber-100 p-5 rounded-xl flex flex-col sm:flex-row sm:items-center gap-5">
                    <div className="flex items-center gap-4 flex-1">
                        <div className="bg-amber-100 p-2.5 rounded-lg text-amber-600 shrink-0"><Zap size={22} fill="currentColor" /></div>
                        <div>
                            <h4 className="text-sm font-bold text-amber-900 tracking-tight">Otomatisasi Pengiriman Mati</h4>
                            <p className="text-xs text-amber-700 font-medium mt-0.5">Tidak ada kode yang aktif.</p>
                        </div>
                    </div>
                    <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-amber-100/50 rounded-lg border border-amber-200/50">
                        <div className="w-2 h-2 rounded-full bg-amber-500" />
                        <p className="text-[10px] font-black text-amber-800 uppercase tracking-widest">Aktifkan salah satu kode di bawah</p>
                    </div>
                </motion.div>
            )}

            <div className="space-y-6 pt-2">
                <div className="flex flex-col sm:flex-row justify-end items-center gap-3">
                    <button onClick={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-full sm:w-auto justify-between cursor-pointer active:scale-[0.98]", isBulkMode ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                        <div className="flex items-center gap-2"><CheckSquare size={16} className={isBulkMode ? "text-blue-600" : "text-zinc-400"} /><span>Pilih Banyak</span></div>
                    </button>
                    <div className="relative flex-1 sm:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input type="text" placeholder="Cari kode akses..." className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                        {searchTerm && <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full hover:bg-zinc-200 text-zinc-500 cursor-pointer active:scale-95"><X size={12} /></button>}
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

                <AdminTable activeTab="access-codes" loading={loading} error={isError} data={paginatedData} currentPage={currentPage} itemsPerPage={itemsPerPage} isBulkMode={isBulkMode} selectedIds={selectedIds} onSelect={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])} onDetail={handleSendAccessCode} onEdit={openEditModal} onDelete={handleDelete} onToggleActive={handleToggleActive} />

                <Pagination 
                    currentPage={currentPage}
                    totalPages={totalPages}
                    itemsPerPage={itemsPerPage}
                    setItemsPerPage={setItemsPerPage}
                    setCurrentPage={setCurrentPage}
                    totalItems={processedData.length}
                />
            </div>

            <FormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} activeTab="access-codes" editMode={editMode} formData={formData} setFormData={setFormData} onSubmit={handleFormSubmit} />
        </div>
    );
};

export default AccessCodes;
