import { useState } from 'react';
import { toast } from 'react-toastify';

import api from '@/api/axios';

export const useAdminActions = (fetchData) => {
    const [loading, setLoading] = useState(false);

    const getSubject = (activeTab) => {
        const subjects = {
            'questions': 'soal',
            'access-codes': 'kode akses',
            'categories': 'kategori',
            'admins': 'admin',
            'participants': 'peserta',
            'results': 'hasil ujian'
        };
        return subjects[activeTab] || 'data';
    };

    const deleteItem = async (activeTab, id, localUpdater = null) => {
        const subject = getSubject(activeTab);
        const loadToast = toast.loading(`Sedang menghapus ${subject}...`);
        try {
            const url = activeTab === 'questions' ? `/admin/questions/${id}` : 
                        activeTab === 'access-codes' ? `/admin/access-codes/${id}` : 
                        activeTab === 'categories' ? `/admin/categories/${id}` :
                        activeTab === 'admins' ? `/admin/admins/${id}` :
                        activeTab === 'results' ? `/admin/participants/reset/${id}` :
                        activeTab === 'participants' ? `/admin/participants/${id}` :
                        `/admin/participants/reset/${id}`;
            
            await api.delete(url);
            
            // OPTIMISTIC UPDATE: Jika ada fungsi updater lokal, hapus data INSTAN dari UI
            if (localUpdater && typeof localUpdater === 'function') {
                localUpdater(id);
            }

            // Tetap panggil fetchData untuk sinkronisasi final dengan server
            fetchData();

            toast.update(loadToast, { 
                render: `${subject.charAt(0).toUpperCase() + subject.slice(1)} berhasil dihapus.`, 
                type: "success", 
                isLoading: false, 
                autoClose: 3000 
            });
            return true;
        } catch (err) { 
            toast.update(loadToast, { 
                render: `Gagal menghapus ${subject}. ` + (err.response?.data?.message || ""), 
                type: "error", 
                isLoading: false, 
                autoClose: 3000 
            });
            return false;
        }
    };

    const createOrUpdate = async (activeTab, editMode, selectedItemId, formData) => {
        const subject = getSubject(activeTab);
        const loadToast = toast.loading(editMode ? `Sedang memperbarui ${subject}...` : `Sedang menambahkan ${subject}...`);
        try {
            let url = `/admin/${activeTab === 'access-codes' ? 'access-codes' : activeTab}`;
            const payload = { ...formData };
            
            if (editMode) {
                await api.put(`${url}/${selectedItemId}`, payload);
                fetchData();
                toast.update(loadToast, { 
                    render: `${subject.charAt(0).toUpperCase() + subject.slice(1)} berhasil diperbarui.`, 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 3000 
                });
            } else {
                await api.post(url, payload);
                fetchData();
                toast.update(loadToast, { 
                    render: `${subject.charAt(0).toUpperCase() + subject.slice(1)} baru berhasil ditambahkan.`, 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 3000 
                });
            }
            return { success: true };
        } catch (err) { 
            const message = err.response?.data?.message || `Gagal memproses ${subject}.`;
            toast.update(loadToast, { 
                render: message, 
                type: "error", 
                isLoading: false, 
                autoClose: 3000 
            });
            return { success: false, errors: err.response?.data?.errors };
        }
    };

    return { deleteItem, createOrUpdate };
};