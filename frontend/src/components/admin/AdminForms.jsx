import React, { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { Button } from "@/components/ui";
import { useEscapeToClose } from "@/hooks/useEscapeToClose";

import AdminForm from "@/components/admin/forms/AdminForm";
import CategoryForm from "@/pages/admin/categories/components/CategoryForm";
import QuestionForm from "@/pages/admin/questions/components/QuestionForm";
import AccessCodeForm from "@/pages/admin/access-codes/components/AccessCodeForm";

const AdminForms = ({ isOpen, onClose, type, mode, data, onSuccess, categories }) => {
    const [formData, setFormData] = useState(data || {});
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setFormData(data || {});
            setErrors({});
        }
    }, [data, isOpen]);

    useEscapeToClose(isOpen, onClose, { disabled: loading });

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        setLoading(true);
        setErrors({});

        try {
            const endpoint = mode === "edit" ? `/admin/${type}/${data.id}` : `/admin/${type}`;
            const method = mode === "edit" ? "put" : "post";
            await api[method](endpoint, formData);
            toast.success(`${mode === "edit" ? "Berhasil diperbarui" : "Berhasil ditambahkan"}`);
            onSuccess();
        } catch (err) {
            if (err.response?.data?.errors) setErrors(err.response.data.errors);
            else toast.error(err.response?.data?.message || "Terjadi kesalahan sistem");
        } finally { setLoading(false); }
    };

    const titles = {
        admins: "Administrator",
        categories: "Kategori Soal",
        questions: "Pertanyaan Ujian",
        "access-codes": "Kode Akses"
    };

    return (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => !loading && onClose()}>
            <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
                    <div>
                        <h3 className="text-lg font-bold text-zinc-900">{mode === "edit" ? "Edit" : "Tambah"} {titles[type] || "Data"}</h3>
                        <p className="text-xs text-zinc-500 font-medium">Silakan lengkapi formulir di bawah ini</p>
                    </div>
                    <button onClick={onClose} disabled={loading} className="p-2 hover:bg-zinc-100 rounded-full text-zinc-400 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"><X size={20} /></button>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                    {type === "admins" && <AdminForm formData={formData} setFormData={setFormData} editMode={mode === "edit"} errors={errors} />}
                    {type === "categories" && <CategoryForm formData={formData} setFormData={setFormData} errors={errors} />}
                    {type === "questions" && <QuestionForm formData={formData} setFormData={setFormData} categories={categories || []} editMode={mode === "edit"} errors={errors} />}
                    {type === "access-codes" && <AccessCodeForm formData={formData} setFormData={setFormData} errors={errors} />}
                </div>
                <div className="px-6 py-4 border-t border-zinc-100 flex items-center justify-end gap-3 bg-zinc-50/50">
                    <Button variant="secondary" onClick={onClose} disabled={loading}>Batal</Button>
                    <Button onClick={handleSubmit} disabled={loading} className="min-w-[120px]">
                        {loading ? <><Loader2 size={16} className="mr-2 animate-spin" /><span>Menyimpan...</span></> : "Simpan Data"}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default AdminForms;
