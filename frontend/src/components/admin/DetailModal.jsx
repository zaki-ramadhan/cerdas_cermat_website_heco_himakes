import React, { useRef } from 'react';
import { X } from 'lucide-react';
import 'katex/dist/katex.min.css';

import { Card, Button } from '@/components/ui';
import { cn } from '@/utils/utils';
import { useEscapeToClose } from '@/hooks/useEscapeToClose';

import QuestionDetailView from "./detail/QuestionDetailView";
import CategoryDetailView from "./detail/CategoryDetailView";
import ParticipantDetailView from "./detail/ParticipantDetailView";

const DetailModal = ({ isOpen, onClose, activeTab, user, selectedItem, loading = false }) => {
    const canCloseRef = useRef(false);

    useEscapeToClose(isOpen, onClose);

    if (!isOpen || !selectedItem) return null;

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
        <div
            className="fixed inset-0 z-110 flex items-center justify-center p-4 md:p-6 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200 cursor-default"
            onMouseDown={handleBackdropMouseDown}
            onMouseUp={handleBackdropMouseUp}
        >
            <Card className={cn(
                "relative w-full bg-white shadow-2xl rounded-2xl border border-zinc-200 animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col max-h-[90vh] cursor-default",
                (activeTab === 'questions' || activeTab === 'participants' || activeTab === 'results' || activeTab === 'violations') ? "max-w-2xl" : "max-w-lg"
            )} onClick={(e) => e.stopPropagation()}>
                <div className="px-6 py-4 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/30 shrink-0">
                    <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">Inspeksi Data</h3>
                    <button onClick={onClose} className="text-zinc-400 hover:text-zinc-900 transition-all p-1 hover:bg-zinc-100 rounded-full cursor-pointer"><X size={20} /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                    {activeTab === 'questions' && <QuestionDetailView item={selectedItem} />}
                    {activeTab === 'categories' && <CategoryDetailView item={selectedItem} />}
                    {(activeTab === 'participants' || activeTab === 'results' || activeTab === 'violations') && (
                        <ParticipantDetailView item={selectedItem} user={user} loading={loading} activeTab={activeTab} />
                    )}
                </div>

                <div className="p-6 border-t border-zinc-100 bg-white shrink-0">
                    <Button
                        onClick={onClose}
                        variant="dark"
                        className="w-full py-3 bg-zinc-800! hover:bg-zinc-900! rounded-lg font-semibold shadow-none transition-all cursor-pointer text-sm capitalize tracking-wide"
                    >
                        Tutup Inspeksi
                    </Button>
                </div>
            </Card>
        </div>
    );
};

export default DetailModal;
