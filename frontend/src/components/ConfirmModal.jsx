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
                                    <div className={`p-2.5 rounded-full ${type === 'danger' ? 'bg-red-50 text-red-600' : type === 'info' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                                        <AlertTriangle className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-900 leading-tight">{title}</h3>
                                    </div>
                                </div>
                                {onClose && cancelText && (
                                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
                                        <X className="w-5 h-5" />
                                    </button>
                                )}
                            </div>

                            {/* Body */}
                            <div className="px-6 py-2 mb-4">
                                {typeof message === 'object' && message.list ? (
                                    <div className="text-[15px] text-slate-600 leading-relaxed space-y-2">
                                        <p>{message.top}</p>
                                        <ul className="list-disc list-inside pl-2 font-bold text-slate-800">
                                            {message.list.map((item, i) => (
                                                <li key={i}>{item}</li>
                                            ))}
                                        </ul>
                                        <p>{message.bottom}</p>
                                    </div>
                                ) : (
                                    <p className={cn(
                                        "text-slate-600 leading-relaxed text-[15px]",
                                        type === 'danger' ? "[&_strong]:text-red-600" : type === 'info' ? "[&_strong]:text-blue-600" : "[&_strong]:text-amber-600",
                                        "[&_strong]:font-bold"
                                    )}>
                                        {message}
                                    </p>
                                )}

                                {footerNote && (
                                    <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-lg flex gap-3 items-start">
                                        <div className="p-1 bg-amber-100 rounded-md shrink-0">
                                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                        </div>
                                        <p className="text-xs text-amber-700 font-medium leading-normal italic">
                                            {footerNote}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="p-6 pt-0 flex flex-col sm:flex-row items-center gap-3 justify-end">
                                <div className="flex gap-3 w-full sm:w-auto">
                                    {cancelText && (
                                        <Button 
                                            onClick={onClose}
                                            className="flex-1 sm:flex-none bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold h-10 text-xs"
                                        >
                                            {cancelText}
                                        </Button>
                                    )}
                                    {confirmText && (
                                        <Button 
                                            onClick={() => { onConfirm(); }}
                                            className={`flex-1 sm:flex-none ${type === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'} text-white font-semibold h-10 text-xs`}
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
