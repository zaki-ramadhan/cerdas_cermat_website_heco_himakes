import React, { useState } from 'react';
import { MessageCircle, ShieldCheck, ArrowLeft, ExternalLink, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import PublicLayout from '@/components/PublicLayout';
import { Card, CardContent, Button } from '@/components/ui';
import { cn } from '@/utils/utils';
import { useAuth } from '@/context/AuthContext';
import { HELP_CATEGORIES, generateWALink } from '@/utils/whatsapp';
import { PARTICIPANT_FAQ_SECTIONS } from '@/utils/participantHelpContent';
import { participantMicroLabelClass, participantNumberBadgeClass } from '@/utils/participantTypography';

const FAQHeader = ({ onBack }) => (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-10 px-1">
        <div className="flex items-center gap-4">
            <button onClick={onBack} className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 active:scale-90 transition-all cursor-pointer shadow-sm">
                <ArrowLeft size={20} />
            </button>
            <div className="text-left">
                <h1 className="text-2xl font-bold text-slate-800 leading-none">Pusat Bantuan</h1>
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mt-2">FAQ & Panduan HECO <span>by Himakes</span></p>
            </div>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 px-3.5 py-1.5 rounded-full border border-blue-200">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-xs font-medium text-blue-700 capitalize">Panduan Resmi</span>
        </div>
    </div>
);

const FAQSection = ({ section, isOpen, onToggle }) => {
    const Icon = section.icon;

    return (
        <div className="space-y-4">
            <button onClick={onToggle} className="w-full flex items-center justify-between gap-3 px-1 group cursor-pointer outline-none">
            <div className="flex items-center gap-2.5">
                <Icon className={cn("w-5 h-5", section.iconClassName)} />
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide group-hover:text-blue-600 transition-colors">{section.title}</h2>
            </div>
            <div className={cn("w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300", isOpen ? "bg-blue-100 rotate-180" : "bg-slate-50 group-hover:bg-slate-100")}>
                <ChevronDown size={14} className={cn(isOpen ? "text-blue-600" : "text-slate-400")} />
            </div>
            </button>
            <AnimatePresence>
                {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
                        <div className="grid grid-cols-1 gap-4 pb-4">
                            {section.items.map((item, i) => (
                                <Card key={i} className="border border-slate-200 shadow-sm hover:border-blue-200 transition-colors">
                                    <CardContent className="p-5 sm:p-6 flex gap-4 text-left">
                                        <div className="w-6 h-6 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                                            <span className={`${participantNumberBadgeClass} text-slate-400`}>{i + 1}</span>
                                        </div>
                                        <div className="space-y-1.5">
                                            <h3 className="text-sm font-bold text-slate-800 leading-tight">{item.q}</h3>
                                            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-medium">{item.a}</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const ContactCTA = () => {
    const { user } = useAuth();
    const [showOptions, setShowOptions] = useState(false);

    const handleContactClick = (categoryLabel) => {
        window.open(generateWALink(categoryLabel, user?.name, user?.email), '_blank');
        setShowOptions(false);
    };

    return (
        <div className="mt-12 p-6 sm:p-10 bg-slate-900 rounded-[2rem] text-center space-y-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-16 -mt-16" />
            <MessageCircle className="w-12 h-12 text-blue-400 mx-auto bg-slate-800 p-2.5 rounded-2xl border border-slate-700 mb-2" />
            <h3 className="text-lg font-bold text-white">Masih ada kendala?</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto font-medium">Panitia HECO Himakes siap membantu kendala teknis, klarifikasi status ujian, dan informasi hasil resmi Anda.</p>
            
            <div className="pt-4 flex flex-col items-center justify-center gap-4">
                {!showOptions ? (
                    <Button className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 px-8 py-6 rounded-xl text-white font-bold" onClick={() => setShowOptions(true)}>
                        Hubungi Panitia
                    </Button>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg animate-in zoom-in-95 duration-300">
                        {HELP_CATEGORIES.map((cat) => (
                            <button 
                                key={cat.id} 
                                onClick={() => handleContactClick(cat.label)}
                                className="flex items-center justify-between p-4 bg-slate-800 border border-slate-700 rounded-xl hover:bg-slate-700 transition-all text-left group cursor-pointer"
                            >
                                <span className="text-xs font-bold text-slate-200 flex items-center gap-3">
                                    <cat.icon size={16} className={cn("shrink-0", cat.color)} />
                                    {cat.label}
                                </span>
                                <ExternalLink size={12} className="text-slate-500 group-hover:text-blue-400" />
                            </button>
                        ))}
                        <button onClick={() => setShowOptions(false)} className={`sm:col-span-2 text-slate-500 hover:text-slate-300 mt-2 cursor-pointer ${participantMicroLabelClass}`}>Batal</button>
                    </div>
                )}
            </div>
        </div>
    );
};

const FAQ = () => {
    const navigate = useNavigate();
    const [openIndex, setOpenIndex] = useState(0);

    return (
        <PublicLayout>
            <div className="w-full max-w-3xl mx-auto py-8 px-4 sm:px-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <FAQHeader onBack={() => navigate(-1)} />
                <div className="space-y-6">
                    {PARTICIPANT_FAQ_SECTIONS.map((section, idx) => (
                        <FAQSection 
                            key={section.id} 
                            section={section} 
                            isOpen={openIndex === idx} 
                            onToggle={() => setOpenIndex(openIndex === idx ? -1 : idx)} 
                        />
                    ))}
                </div>
                <ContactCTA />
            </div>
        </PublicLayout>
    );
};

export default FAQ;
