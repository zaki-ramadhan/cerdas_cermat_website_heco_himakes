import React from 'react';
import { X } from 'lucide-react';
import { Card, Button } from '../ui';
import { AdminForm, CategoryForm, QuestionForm, AccessCodeForm } from './AdminForms';

const FormModal = ({ 
    isOpen, 
    onClose, 
    activeTab, 
    editMode, 
    formData, 
    setFormData, 
    categories, 
    onSubmit 
}) => {
    if (!isOpen) return null;

    const renderForm = () => {
        switch (activeTab) {
            case 'admins':
                return <AdminForm formData={formData} setFormData={setFormData} editMode={editMode} />;
            case 'categories':
                return <CategoryForm formData={formData} setFormData={setFormData} />;
            case 'questions':
                return <QuestionForm formData={formData} setFormData={setFormData} categories={categories} editMode={editMode} />;
            case 'access-codes':
                return <AccessCodeForm formData={formData} setFormData={setFormData} />;
            default:
                return null;
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/20 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
            <Card className="relative w-full max-w-lg bg-white shadow-xl rounded-xl border border-zinc-200 animate-in zoom-in-95 duration-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
                <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/30">
                    <h3 className="text-xs font-bold text-zinc-900 uppercase">
                        {editMode ? 'Perbarui' : 'Tambah'} {
                            activeTab === 'admins' ? 'Admin' : 
                            activeTab === 'questions' ? 'Soal' : 
                            activeTab === 'categories' ? 'Kategori' : 'Kode'
                        }
                    </h3>
                    <button onClick={onClose} className="text-zinc-400 hover:text-zinc-900 transition-colors"><X size={22} /></button>
                </div>
                <form onSubmit={onSubmit} className="p-8 space-y-6 font-medium">
                    {renderForm()}
                    <Button type="submit" className="w-full bg-zinc-900 text-white rounded-lg h-12 font-bold shadow-none hover:bg-zinc-800 transition-all active:scale-[0.98]">
                        {editMode ? 'Perbarui Data' : 'Simpan Data'}
                    </Button>
                </form>
            </Card>
        </div>
    );
};

export default FormModal;
