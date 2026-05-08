import React, { useRef } from 'react';
import { X } from 'lucide-react';

import { cn } from '@/utils/utils';
import { Card, Button } from '@/components/ui';
import { useEscapeToClose } from '@/hooks/useEscapeToClose';

import AdminForm from "@/components/admin/forms/AdminForm";
import CategoryForm from "@/pages/admin/categories/components/CategoryForm";
import QuestionForm from "@/pages/admin/questions/components/QuestionForm";
import AccessCodeForm from "@/pages/admin/access-codes/components/AccessCodeForm";

const FormModal = ({ 
    isOpen, 
    onClose, 
    activeTab, 
    editMode, 
    formData, 
    setFormData,
    errors, 
    categories, 
    onSubmit,
    isSubmitting = false
}) => {
    const canCloseRef = useRef(false);

    useEscapeToClose(isOpen, onClose, { disabled: isSubmitting });

    if (!isOpen) return null;

    const handleBackdropMouseDown = (e) => {
        if (e.target !== e.currentTarget) {
            canCloseRef.current = false;
            return;
        }

        const activeElement = document.activeElement;
        const isInputActive = activeElement && (
            ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeElement.tagName) ||
            activeElement.isContentEditable ||
            activeElement.closest('.ql-editor')
        );

        canCloseRef.current = !isInputActive;
    };

    const handleBackdropMouseUp = (e) => {
        if (e.target === e.currentTarget && canCloseRef.current) {
            onClose();
        }
        canCloseRef.current = false;
    };

    const renderForm = () => {
        switch (activeTab) {
            case 'admins':
                return <AdminForm formData={formData} setFormData={setFormData} editMode={editMode} errors={errors} />;
            case 'categories':
                return <CategoryForm formData={formData} setFormData={setFormData} errors={errors} />;
            case 'questions':
                return <QuestionForm formData={formData} setFormData={setFormData} categories={categories} editMode={editMode} errors={errors} />;
            case 'access-codes':
                return <AccessCodeForm formData={formData} setFormData={setFormData} errors={errors} />;
            default:
                return null;
        }
    };

    return (
        <div 
            className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-6 bg-zinc-950/20 backdrop-blur-sm animate-in fade-in duration-200 cursor-default"
            onMouseDown={handleBackdropMouseDown}
            onMouseUp={handleBackdropMouseUp}
        >
            <Card className={cn(
                "relative w-full bg-white shadow-xl rounded-xl border border-zinc-200 animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col max-h-[90vh] cursor-default",
                activeTab === 'questions' ? "md:max-w-3xl" : "md:max-w-lg"
            )} onClick={(e) => e.stopPropagation()}>
                <div className="px-6 py-4 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/30 shrink-0">
                    <h3 className="text-sm font-semibold text-zinc-900 uppercase tracking-wide">
                        {editMode ? 'Perbarui' : 'Tambah'} {
                            activeTab === 'admins' ? 'Admin' : 
                            activeTab === 'questions' ? 'Soal' : 
                            activeTab === 'categories' ? 'Kategori' : 'Kode'
                        }
                    </h3>
                    <button onClick={onClose} className="text-zinc-400 hover:text-zinc-900 transition-colors cursor-pointer"><X size={22} /></button>
                </div>
                
                <form onSubmit={onSubmit} className="flex flex-col flex-1 overflow-hidden">
                    <div className="p-4 md:p-8 space-y-6 font-medium overflow-y-auto flex-1 custom-scrollbar">
                        {renderForm()}
                    </div>
                    
                    <div className="p-4 md:p-6 border-t border-zinc-100 bg-white shrink-0">
                        <Button 
                            type="submit" 
                            disabled={isSubmitting}
                            className="w-full bg-zinc-900 text-white rounded-lg h-11 font-bold text-xs shadow-none hover:bg-zinc-800 transition-all active:scale-[0.98] cursor-pointer"
                        >
                            {isSubmitting ? (
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>Menyimpan...</span>
                                </div>
                            ) : (
                                editMode ? 'Perbarui Data' : 'Simpan Data'
                            )}
                        </Button>
                    </div>
                </form>
            </Card>
        </div>
    );
};

export default FormModal;
