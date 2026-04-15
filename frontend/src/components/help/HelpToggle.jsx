import React from 'react';
import { MessageCircle, X } from 'lucide-react';
import { cn } from '@/utils/utils';
import { participantMicroLabelClass } from '@/utils/participantTypography';

const HelpToggle = ({ isOpen, onClick }) => (
    <button
        onClick={onClick}
        className={cn(
            "w-11 h-11 sm:w-13 sm:h-13 rounded-full shadow-xl flex items-center justify-center transition-all active:scale-95 pointer-events-auto group relative",
            isOpen ? "bg-slate-800 hover:bg-slate-900 text-white rotate-90" : "bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200/50"
        )}
    >
        {isOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />}
        {!isOpen && (
            <span className={`hidden sm:block absolute right-16 px-3 py-2 bg-slate-800 text-white rounded-xl opacity-0 group-hover:opacity-100 translate-x-4 group-hover:translate-x-0 transition-all whitespace-nowrap shadow-xl ${participantMicroLabelClass}`}>
                Ada Kendala?
            </span>
        )}
        {!isOpen && <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-red-500 border-2 border-white rounded-full animate-pulse" />}
    </button>
);

export default HelpToggle;
