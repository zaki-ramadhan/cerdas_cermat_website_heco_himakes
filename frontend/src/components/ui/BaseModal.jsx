import React, { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/utils/utils";
import { useEscapeToClose } from "@/hooks/useEscapeToClose";

const BaseModal = ({
    isOpen,
    onClose,
    children,
    title,
    icon: Icon,
    iconClassName,
    className,
    maxWidth = "max-w-md",
    showCloseButton = true,
    preventClose = false,
}) => {
    const canCloseRef = useRef(false);

    useEscapeToClose(isOpen, onClose, { disabled: preventClose });

    const handleBackdropMouseDown = (e) => {
        if (preventClose) return;
        if (e.target !== e.currentTarget) {
            canCloseRef.current = false;
            return;
        }
        const activeElement = document.activeElement;
        const isInputActive = activeElement && (
            ["INPUT", "TEXTAREA", "SELECT"].includes(activeElement.tagName) ||
            activeElement.isContentEditable ||
            activeElement.closest(".ql-editor")
        );
        canCloseRef.current = !isInputActive;
    };

    const handleBackdropMouseUp = (e) => {
        if (preventClose) return;
        if (e.target === e.currentTarget && canCloseRef.current) {
            onClose && onClose();
        }
        canCloseRef.current = false;
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-9900 flex items-center justify-center p-4 cursor-default">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onMouseDown={handleBackdropMouseDown}
                        onMouseUp={handleBackdropMouseUp}
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 10 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 10 }}
                        onClick={(e) => e.stopPropagation()}
                        className={cn(
                            "relative bg-white w-full rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]",
                            maxWidth,
                            className
                        )}
                    >
                        {/* Header */}
                        {(title || showCloseButton) && (
                            <div className="flex justify-between items-start p-4 sm:p-6 pb-3 sm:pb-4 border-b border-zinc-50 shrink-0">
                                <div className="flex items-center gap-3 sm:gap-4">
                                    {Icon && (
                                        <div className={cn("p-2 sm:p-2.5 rounded-xl shrink-0", iconClassName)}>
                                            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                                        </div>
                                    )}
                                    {title && (
                                        <h3 className="text-base sm:text-lg font-bold text-zinc-900 tracking-tight leading-tight line-clamp-1">
                                            {title}
                                        </h3>
                                    )}
                                </div>
                                {showCloseButton && onClose && (
                                    <button
                                        onClick={onClose}
                                        disabled={preventClose}
                                        className="text-zinc-400 hover:text-zinc-600 transition-colors cursor-pointer p-1 rounded-full hover:bg-zinc-100 shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
                                    >
                                        <X className="w-4 h-4 sm:w-5 sm:h-5" />
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Content */}
                        <div className="px-4 sm:px-6 py-2 sm:py-3 overflow-y-auto custom-scrollbar">
                            {children}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default BaseModal;
