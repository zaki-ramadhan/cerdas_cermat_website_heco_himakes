import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { cn } from '@/utils/utils';
import { useAuth } from '@/context/AuthContext';
import { PARTICIPANT_SUPPORT_TEAM } from '@/utils/participantCopy';
import { generateWALink } from '@/utils/whatsapp';
import HelpToggle from './help/HelpToggle';
import HelpHeader from './help/HelpHeader';
import { HelpMenuView, HelpWhatsAppView } from './help/HelpViews';

const FloatingHelp = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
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

    if (user?.role === 'admin' || user?.role === 'super_admin') return null;

    const handleContactClick = (categoryLabel) => {
        const link = generateWALink(categoryLabel, user?.name, user?.email);
        window.open(link, '_blank');
        setIsOpen(false);
        setTimeout(() => setView('menu'), 300);
    };

    const handleRestrictedClick = () => {
        toast.info("Silakan login untuk akses bantuan ini", { position: "top-center", autoClose: 2000 });
        setIsOpen(false);
        navigate('/login');
    };

    return (
        <div ref={containerRef} className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-3 sm:gap-4 pointer-events-none">
            <div className={cn(
                "w-[calc(100vw-32px)] sm:w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transition-all duration-300 transform origin-bottom-right pointer-events-auto",
                isOpen ? "scale-100 opacity-100 translate-y-0" : "scale-90 opacity-0 translate-y-4 pointer-events-none"
            )}>
                <HelpHeader view={view} onBack={() => setView('menu')} />

                <div className="p-2 min-h-40 flex flex-col justify-center">
                    {view === 'menu' ? (
                        <HelpMenuView onSelectWhatsApp={() => setView('whatsapp')} />
                    ) : (
                        <HelpWhatsAppView
                            user={user}
                            onContactClick={handleContactClick}
                            onRestrictedClick={handleRestrictedClick}
                        />
                    )}
                </div>

                <div className="p-3 bg-slate-50 text-center border-t border-slate-100">
                    <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Pusat Bantuan Resmi {PARTICIPANT_SUPPORT_TEAM}
                    </p>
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
