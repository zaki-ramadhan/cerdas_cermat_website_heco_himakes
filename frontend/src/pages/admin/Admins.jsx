import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useOutletContext } from 'react-router';
import { Plus, RefreshCw, Search, CheckSquare, X, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

import api from '@/api/axios';
import { cn } from '@/utils/utils';
import { useAdminActions } from '@/hooks/useAdminActions';
import { Button, Tooltip } from '@/components/ui';
import AdminTable from '@/components/admin/AdminTable';
import FormModal from '@/components/admin/FormModal';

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
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setIsError(false);
        try {
            const res = await api.get('/admin/admins');
            setData(res.data);
        } catch (err) { setIsError(true); toast.error('Gagal memuat daftar admin'); }
        finally { setLoading(false); }
    }, []);

    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        const success = await createOrUpdate('admins', editMode, selectedItem?.id, formData);
        if (success) setIsModalOpen(false);
    };

    const openEditModal = (item) => {
        setSelectedItem(item);
        setEditMode(true);
        setFormData({ name: item.name, email: item.email, password: '' });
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
        return result;
    }, [data, searchTerm]);

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Manajemen Admin</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Kelola hak akses administrator sistem</p>
                </div>
                <div className="flex items-center gap-3">
                    <Tooltip content="Refresh Data" side="bottom">
                        <Button variant="secondary" onClick={fetchData} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm active:scale-95"><RefreshCw size={18} className={loading ? "animate-spin" : ""} /></Button>
                    </Tooltip>
                    <Button onClick={() => { setEditMode(false); setFormData({}); setIsModalOpen(true); }} size="sm" className="h-10 px-5 bg-zinc-900 text-white rounded-lg font-semibold hover:bg-zinc-800 shadow-sm active:scale-95"><Plus size={18} className="mr-2" /> Tambah Admin</Button>
                </div>
            </div>

            <div className="space-y-6 pt-2">
                <div className="flex flex-col sm:flex-row justify-end items-center gap-3">
                    <button onClick={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }} className={cn("flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-full sm:w-auto justify-between cursor-pointer active:scale-[0.98]", isBulkMode ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                        <div className="flex items-center gap-2"><CheckSquare size={16} className={isBulkMode ? "text-blue-600" : "text-zinc-400"} /><span>Pilih Banyak</span></div>
                    </button>
                    <div className="relative flex-1 sm:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input type="text" placeholder="Cari nama atau email..." className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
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

                <AdminTable activeTab="admins" loading={loading} error={isError} data={processedData} isBulkMode={isBulkMode} selectedIds={selectedIds} onSelect={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])} onEdit={openEditModal} onDelete={handleDelete} />
            </div>

            <FormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} activeTab="admins" editMode={editMode} formData={formData} setFormData={setFormData} onSubmit={handleFormSubmit} />
        </div>
    );
};

export default Admins;
