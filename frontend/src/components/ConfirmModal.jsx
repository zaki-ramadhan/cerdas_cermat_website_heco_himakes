import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

import { Button } from '@/components/ui';
import { cn } from '@/utils/utils';

const ConfirmModal = ({ 
    isOpen, 
    onClose, 
    onConfirm, 
    title, 
    message, 
    confirmText = "Ya, Lanjutkan", 
    cancelText = "Batal", 
    type = "warning",
    footerNote = null
}) => {
    const canCloseRef = useRef(false);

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

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onMouseDown={handleBackdropMouseDown}
                        onMouseUp={handleBackdropMouseUp}
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4 cursor-default"
                    >
                        {/* Modal Content */}
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 10 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 10 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white w-full max-w-md rounded-xl shadow-2xl border border-slate-200 overflow-hidden cursor-default"
                        >
                            {/* Header */}
                            <div className="flex justify-between items-start p-6 pb-4">
                                <div className="flex items-center gap-4">
                                    <div className={`p-2.5 rounded-xl ${type === 'danger' ? 'bg-red-50 text-red-600' : type === 'info' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                                        <AlertTriangle className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-semibold text-zinc-900 uppercase tracking-wider leading-tight">{title}</h3>
                                    </div>
                                </div>
                                {onClose && cancelText && (
                                    <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600 transition-colors cursor-pointer">
                                        <X className="w-5 h-5" />
                                    </button>
                                )}
                            </div>

                            {/* Body */}
                            <div className="px-6 py-2 mb-4">
                                {typeof message === 'object' && message.list ? (
                                    <div className="text-[14px] text-zinc-600 leading-relaxed space-y-2 break-words">
                                        <p>{message.top}</p>
                                        <ul className="list-disc list-inside pl-2 font-semibold text-zinc-800">
                                            {message.list.map((item, i) => (
                                                <li key={i}>{item}</li>
                                            ))}
                                        </ul>
                                        <p>{message.bottom}</p>
                                    </div>
                                ) : (
                                    <p className={cn(
                                        "text-zinc-600 leading-relaxed text-[14px] break-words",
                                        type === 'danger' ? "[&_strong]:text-red-600" : type === 'info' ? "[&_strong]:text-blue-600" : "[&_strong]:text-amber-600",
                                        "[&_strong]:font-semibold"
                                    )}>
                                        {message}
                                    </p>
                                )}

                                {footerNote && (
                                    <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-lg flex gap-3 items-start">
                                        <div className="p-1 bg-amber-100 rounded-md shrink-0">
                                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                        </div>
                                        <p className="text-xs text-amber-700 font-normal leading-normal italic">
                                            {footerNote}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="p-6 pt-2 flex flex-col sm:flex-row items-center gap-3 justify-end">
                                <div className="flex gap-3 w-full sm:w-auto">
                                    {cancelText && (
                                        <Button 
                                            variant="secondary"
                                            onClick={onClose}
                                            className="flex-1 sm:flex-none h-10 px-6 text-[10px] font-semibold uppercase tracking-widest min-w-[100px] border-zinc-200 text-zinc-500 hover:text-zinc-700"
                                        >
                                            {cancelText}
                                        </Button>
                                    )}
                                    {confirmText && (
                                        <Button 
                                            variant={type === 'danger' ? 'danger' : 'primary'}
                                            onClick={() => { onConfirm(); }}
                                            className={cn(
                                                "flex-1 sm:flex-none h-10 px-6 text-[10px] font-semibold uppercase tracking-widest min-w-[120px] shadow-none",
                                                type === 'info' && "bg-blue-600 enabled:hover:bg-blue-700 border-blue-600"
                                            )}
                                        >
                                            {confirmText}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default ConfirmModal;
