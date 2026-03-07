import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, ExternalLink, HelpCircle, ChevronRight, ArrowLeft } from 'lucide-react';
import { cn } from '@/utils/utils';
import { useAuth } from '@/context/AuthContext';
import { HELP_CATEGORIES, generateWALink } from '@/utils/whatsapp';

const HelpToggle = ({ isOpen, onClick }) => (
    <button
        onClick={onClick}
        className={cn(
            "w-11 h-11 sm:w-13 sm:h-13 rounded-full shadow-xl flex items-center justify-center transition-all active:scale-95 pointer-events-auto group relative",
            isOpen ? "bg-slate-800 text-white rotate-90" : "bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200/50"
        )}
    >
        {isOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />}
        {!isOpen && (
            <span className="hidden sm:block absolute right-16 px-3 py-2 bg-slate-800 text-white text-[11px] font-bold rounded-xl opacity-0 group-hover:opacity-100 translate-x-4 group-hover:translate-x-0 transition-all whitespace-nowrap shadow-xl">
                Ada Kendala?
            </span>
        )}
        {!isOpen && <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-red-500 border-2 border-white rounded-full animate-pulse" />}
    </button>
);

const FloatingHelp = () => {
    const { user } = useAuth();
    const [view, setView] = useState('menu');
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setIsOpen(false);
                setTimeout(() => setView('menu'), 300);
            }
        };
        if (isOpen) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const handleContactClick = (categoryLabel) => {
        const link = generateWALink(categoryLabel, user?.name);
        window.open(link, '_blank');
        setIsOpen(false);
        setTimeout(() => setView('menu'), 300);
    };

    return (
        <div ref={containerRef} className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[9999] flex flex-col items-end gap-3 sm:gap-4 pointer-events-none">
            <div className={cn(
                "w-[calc(100vw-32px)] sm:w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transition-all duration-300 transform origin-bottom-right pointer-events-auto",
                isOpen ? "scale-100 opacity-100 translate-y-0" : "scale-90 opacity-0 translate-y-4 pointer-events-none"
            )}>
                <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
                    {view === 'whatsapp' && (
                        <button onClick={() => setView('menu')} className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer">
                            <ArrowLeft size={16} className="text-slate-600" />
                        </button>
                    )}
                    <div className="text-left">
                        <h4 className="font-bold text-slate-800">
                            {view === 'menu' ? 'Butuh Bantuan?' : 'Pilih Kendala'}
                        </h4>
                        <p className="text-slate-500 text-[10px] uppercase tracking-wider font-semibold">
                            {view === 'menu' ? 'Tim Himakes siap membantu' : 'Agar laporan lebih cepat diproses'}
                        </p>
                    </div>
                </div>

                <div className="p-2 min-h-[160px] flex flex-col justify-center">
                    {view === 'menu' ? (
                        <>
                            <button onClick={() => setView('whatsapp')} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group cursor-pointer text-left">
                                <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 shadow-sm flex items-center justify-center shrink-0 group-hover:border-emerald-300 transition-all">
                                    <MessageCircle className="w-5 h-5 text-emerald-500" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-slate-700 truncate">Hubungi Panitia</p>
                                    <p className="text-[11px] text-slate-400 font-medium truncate">Chat langsung via WhatsApp</p>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-300" />
                            </button>
                            <a href="/faq" onClick={() => setIsOpen(false)} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group text-left">
                                <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 shadow-sm flex items-center justify-center shrink-0 group-hover:border-blue-300 transition-all">
                                    <HelpCircle className="w-5 h-5 text-blue-500" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-slate-700 truncate">Pusat Bantuan (FAQ)</p>
                                    <p className="text-[11px] text-slate-400 font-medium truncate">Panduan tata tertib & alur ujian</p>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-300" />
                            </a>
                        </>
                    ) : (
                        <div className="grid grid-cols-1 gap-1">
                            {HELP_CATEGORIES.map((cat) => (
                                <button
                                    key={cat.id}
                                    onClick={() => handleContactClick(cat.label)}
                                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors group cursor-pointer text-left"
                                >
                                    <span className="text-[13px] font-bold text-slate-600 flex items-center gap-3">
                                        <cat.icon size={16} className={cn("shrink-0", cat.color)} />
                                        {cat.label}
                                    </span>
                                    <ExternalLink size={12} className="text-slate-300 group-hover:text-blue-500" />
                                </button>
                            ))}
                        </div>                    )}
                </div>

                <div className="p-3 bg-slate-50 text-center border-t border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Pusat Bantuan Resmi HECO</p>
                </div>
            </div>
            <HelpToggle isOpen={isOpen} onClick={() => {
                setIsOpen(!isOpen);
                if (isOpen) setTimeout(() => setView('menu'), 300);
            }} />
        </div>
    );
};

export default FloatingHelp;
