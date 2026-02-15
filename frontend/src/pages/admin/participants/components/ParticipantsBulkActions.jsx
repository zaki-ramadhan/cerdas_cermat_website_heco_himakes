import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, RotateCcw, X } from "lucide-react";

const ParticipantsBulkActions = ({ selectedIds = [], onBulkAction, onClearSelection, isProcessing }) => {
    return (
        <AnimatePresence>
            {selectedIds.length > 0 && (
                <motion.div
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 50, opacity: 0 }}
                    className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-fit max-w-[95%]"
                >
                    <div className="bg-zinc-900/95 backdrop-blur-md text-white px-4 md:px-6 py-2.5 md:py-2 rounded-2xl shadow-2xl flex items-center gap-3 md:gap-6 border border-white/10">
                        <div className="flex flex-col items-center gap-1 min-w-[45px] md:min-w-0">
                            <span className="text-base md:text-lg font-black leading-none">{selectedIds.length}</span>
                            <span className="text-[8px] md:text-[9px] font-bold uppercase tracking-widest text-zinc-500 whitespace-nowrap">
                                Terpilih
                            </span>
                        </div>
                        <div className="h-8 md:h-10 w-px bg-zinc-700" />
                        <div className="flex gap-2 md:gap-3">
                            <button
                                disabled={isProcessing}
                                onClick={() => onBulkAction("reset")}
                                className="flex flex-col md:flex-row items-center gap-1 md:gap-2 p-2 md:py-2 md:px-4 bg-white/5 enabled:hover:bg-amber-500/20 rounded-lg transition-all group min-w-[60px] md:min-w-0 enabled:cursor-pointer enabled:active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <RotateCcw size={16} className="md:w-[18px] enabled:group-hover:text-amber-400 transition-colors" />
                                <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-wider enabled:group-hover:text-amber-400 transition-colors">
                                    Reset
                                </span>
                            </button>
                            <button
                                disabled={isProcessing}
                                onClick={() => onBulkAction("delete")}
                                className="flex flex-col md:flex-row items-center gap-1 md:gap-2 p-2 md:py-2 md:px-4 bg-white/5 enabled:hover:bg-red-500/20 rounded-lg transition-all group min-w-[60px] md:min-w-0 enabled:cursor-pointer enabled:active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Trash2 size={16} className="md:w-[18px] enabled:group-hover:text-red-400 transition-colors" />
                                <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-wider enabled:group-hover:text-red-400 transition-colors">
                                    Hapus
                                </span>
                            </button>
                        </div>
                        <div className="h-8 md:h-10 w-px bg-zinc-700" />
                        <button
                            onClick={onClearSelection}
                            className="p-1.5 md:p-2 hover:bg-white/10 rounded-full transition-all text-zinc-400 hover:text-white"
                        >
                            <X size={18} className="md:w-5 md:h-5" />
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default ParticipantsBulkActions;
