import { useState } from 'react';
import { toast } from 'react-toastify';
import { useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';

export const useAdminActions = (fetchData) => {
    const queryClient = useQueryClient();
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
        const subjectCapitalized = subject.charAt(0).toUpperCase() + subject.slice(1);
        const loadToast = toast.loading(`Sedang menghapus ${subject}...`);
        setLoading(true);
        try {
            const url = activeTab === 'questions' ? `/admin/questions/${id}` :
                        activeTab === 'access-codes' ? `/admin/access-codes/${id}` :
                        activeTab === 'categories' ? `/admin/categories/${id}` :
                        activeTab === 'admins' ? `/admin/admins/${id}` :
                        activeTab === 'results' ? `/admin/participants/reset/${id}` :
                        activeTab === 'participants' ? `/admin/participants/${id}` :
                        `/admin/participants/reset/${id}`;

            await api.delete(url);

            if (localUpdater && typeof localUpdater === 'function') {
                localUpdater(id);
            }

            queryClient.invalidateQueries({ queryKey: ['admin_table'] });
            if (fetchData) fetchData(true);

            toast.update(loadToast, {
                render: `${subjectCapitalized} berhasil dihapus permanen`,
                type: "success",
                isLoading: false,
                autoClose: 3000
            });
            return true;
        } catch (err) {
            toast.update(loadToast, {
                render: `Gagal menghapus ${subject}: ` + (err.response?.data?.message || "Terjadi kesalahan"),
                type: "error",
                isLoading: false,
                autoClose: 3000
            });
            return false;
        } finally {
            setLoading(false);
        }
    };

    const createOrUpdate = async (activeTab, editMode, selectedItemId, formData) => {
        const subject = getSubject(activeTab);
        const subjectCapitalized = subject.charAt(0).toUpperCase() + subject.slice(1);
        const actionText = editMode ? 'memperbarui' : 'menambahkan';
        const loadToast = toast.loading(`Sedang ${actionText} ${subject}...`);
        setLoading(true);

        try {
            let url = `/admin/${activeTab === 'access-codes' ? 'access-codes' : activeTab}`;
            const payload = { ...formData };

            let response;
            if (editMode) {
                response = await api.put(`${url}/${selectedItemId}`, payload);
            } else {
                response = await api.post(url, payload);
            }

            queryClient.invalidateQueries({ queryKey: ['admin_table'] });
            if (fetchData) fetchData(true);

            toast.update(loadToast, {
                render: response.data?.message || `${subjectCapitalized} berhasil ${editMode ? 'diperbarui' : 'ditambahkan'}`,
                type: "success",
                isLoading: false,
                autoClose: 3000
            });

            return { success: true, data: response.data?.data };
        } catch (err) {
            const message = err.response?.data?.message || `Gagal ${actionText} ${subject}`;
            toast.update(loadToast, {
                render: message,
                type: "error",
                isLoading: false,
                autoClose: 3000
            });
            return { success: false, errors: err.response?.data?.errors };
        } finally {
            setLoading(false);
        }
    };

    return { deleteItem, createOrUpdate, loading };
};
