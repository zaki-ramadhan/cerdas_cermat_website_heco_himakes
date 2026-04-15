import React from 'react';
import { MessageCircle, HelpCircle, ChevronRight, ExternalLink, Lock } from 'lucide-react';
import { cn } from '@/utils/utils';
import { HELP_CATEGORIES } from '@/utils/whatsapp';
import {
    participantCompactActionClass,
    participantMicroTextStrongClass,
} from '@/utils/participantTypography';

export const HelpMenuView = ({ onSelectWhatsApp }) => (
    <>
        <button onClick={onSelectWhatsApp} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group cursor-pointer text-left">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 shadow-sm flex items-center justify-center shrink-0 group-hover:border-emerald-300 transition-all">
                <MessageCircle className="w-5 h-5 text-emerald-500" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-700 truncate">Hubungi Panitia</p>
                <p className={`text-slate-400 truncate ${participantMicroTextStrongClass}`}>Chat langsung via WhatsApp</p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300" />
        </button>
        <a href="/faq" className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group text-left">
            <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 shadow-sm flex items-center justify-center shrink-0 group-hover:border-blue-300 transition-all">
                <HelpCircle className="w-5 h-5 text-blue-500" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-700 truncate">Pusat Bantuan (FAQ)</p>
                <p className={`text-slate-400 truncate ${participantMicroTextStrongClass}`}>Panduan aturan, konsekuensi & status hasil</p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300" />
        </a>
    </>
);

export const HelpWhatsAppView = ({ user, onContactClick, onRestrictedClick }) => (
    <div className="grid grid-cols-1 gap-1">
        {HELP_CATEGORIES.map((cat) => {
            const isRestricted = cat.requiresAuth && !user;
            return (
                <button
                    key={cat.id}
                    onClick={() => isRestricted ? onRestrictedClick() : onContactClick(cat.label)}
                    className={cn(
                        "w-full flex items-center justify-between p-2.5 rounded-xl transition-all group text-left cursor-pointer",
                        isRestricted ? "opacity-50 grayscale bg-zinc-50/50" : "hover:bg-slate-50"
                    )}
                >
                    <span className={cn(
                        `flex items-center gap-3 ${participantCompactActionClass}`,
                        isRestricted ? "text-slate-400" : "text-slate-600"
                    )}>
                        <cat.icon size={16} className={cn("shrink-0", cat.color)} />
                        {cat.label}
                    </span>
                    {isRestricted ? (
                        <Lock size={12} className="text-slate-300" />
                    ) : (
                        <ExternalLink size={12} className="text-slate-300 group-hover:text-blue-500" />
                    )}
                </button>
            );
        })}
    </div>
);
