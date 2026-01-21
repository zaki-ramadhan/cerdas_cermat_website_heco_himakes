import { useState } from 'react';
import { toast } from 'react-toastify';

import api from '@/api/axios';

export const useAdminActions = (fetchData) => {
    const [loading, setLoading] = useState(false);

    const deleteItem = async (activeTab, id) => {
        const loadToast = toast.loading("Memproses data...");
        try {
            const url = activeTab === 'questions' ? `/admin/questions/${id}` : 
                        activeTab === 'access-codes' ? `/admin/access-codes/${id}` : 
                        activeTab === 'categories' ? `/admin/categories/${id}` :
                        activeTab === 'admins' ? `/admin/admins/${id}` :
                        `/admin/participants/reset/${id}`;
            await api.delete(url);
            toast.update(loadToast, { 
                render: "Data berhasil dihapus dari sistem.", 
                type: "success", 
                isLoading: false, 
                autoClose: 3000 
            });
            fetchData();
            return true;
        } catch (err) { 
            toast.update(loadToast, { 
                render: "Gagal menghapus data.\n" + (err.response?.data?.message || "Terjadi kesalahan sistem."), 
                type: "error", 
                isLoading: false, 
                autoClose: 3000 
            });
            return false;
        }
    };

    const createOrUpdate = async (activeTab, editMode, selectedItemId, formData) => {
        const loadToast = toast.loading("Memproses data...");
        try {
            let url = `/admin/${activeTab === 'access-codes' ? 'access-codes' : activeTab}`;
            const payload = { ...formData };
            
            if (editMode) {
                await api.put(`${url}/${selectedItemId}`, payload);
                toast.update(loadToast, { 
                    render: "Data berhasil diperbarui.", 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 3000 
                });
            } else {
                await api.post(url, payload);
                toast.update(loadToast, { 
                    render: "Data baru berhasil ditambahkan.", 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 3000 
                });
            }
            fetchData();
            return { success: true };
        } catch (err) { 
            const message = err.response?.data?.message || "Gagal memproses data.";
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
