import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Wrench, CheckCircle2, Power, Settings, ChevronRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Tooltip, HeaderDropdown } from "@/components/ui";
import { cn } from "@/utils/utils";

const SystemStatusDropdown = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [status, setStatus] = useState({ isMaintenance: false, examInactive: false, duration: "15-30 Menit" });

    useEffect(() => {
        const handleStatus = (e) => setStatus(prev => ({ ...prev, ...e.detail }));
        window.addEventListener('admin-system-status', handleStatus);
        return () => window.removeEventListener('admin-system-status', handleStatus);
    }, []);

    const getStatusInfo = () => {
        if (status.isMaintenance) return {
            color: "text-red-500",
            lightColor: "bg-red-50 text-red-600",
            icon: Wrench,
            title: "Mode Pemeliharaan Sistem",
            desc: `Sistem sedang dalam pemeliharaan (Est. ${status.duration}). Seluruh akses peserta dikunci demi keamanan data. Matikan 'Mode Pemeliharaan Sistem' di Pengaturan jika sudah selesai.`,
            shadow: "drop-shadow-[0_0_3px_rgba(239,68,68,0.3)]"
        };
        if (status.examInactive) return {
            color: "text-amber-500",
            lightColor: "bg-amber-50 text-amber-600",
            icon: Power,
            title: "Akses Ujian Tutup",
            desc: "Pengerjaan ujian ditangguhkan sementara oleh panitia. Peserta tidak bisa mulai ujian sebelum 'Akses Pengerjaan Ujian' di Pengaturan diaktifkan kembali.",
            shadow: "drop-shadow-[0_0_3px_rgba(245,158,11,0.3)]"
        };
        return {
            color: "text-emerald-500",
            lightColor: "bg-emerald-50 text-emerald-600",
            icon: CheckCircle2,
            title: "Sistem Live",
            desc: "Aplikasi berjalan normal. Peserta dapat login dan mengerjakan soal ujian tanpa kendala sistem.",
            shadow: ""
        };
    };

    const info = getStatusInfo();
    const StatusIcon = info.icon;

    return (
        <HeaderDropdown
            className="w-72"
            trigger={(isOpen) => (
                <Tooltip content={info.title} side="bottom">
                    <button className={cn("w-10 h-10 flex items-center justify-center rounded-xl transition-all cursor-pointer relative group", isOpen ? "bg-zinc-100 shadow-inner" : "hover:bg-zinc-100")}>
                        <StatusIcon size={20} className={cn("transition-all duration-500", info.color, info.shadow, (status.isMaintenance || status.examInactive) && "animate-pulse")} strokeWidth={2.5} />
                    </button>
                </Tooltip>
            )}
        >
            {(close) => (
                <>
                    <div className="p-5 flex flex-col items-center text-center">
                        <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-4 border border-zinc-100/50 shadow-sm", info.lightColor)}>
                            <StatusIcon size={28} strokeWidth={1.5} />
                        </div>
                        <h4 className="text-sm font-extrabold text-zinc-900 tracking-tight mb-1 uppercase">{info.title}</h4>
                        <p className="text-[12px] text-zinc-500 font-medium leading-relaxed px-2">{info.desc}</p>
                    </div>
                    {user?.role === 'super_admin' && (
                        <div className="p-2 bg-zinc-50 border-t border-zinc-100">
                            <button onClick={() => { close(); navigate('/admin/settings'); }} className="w-full flex items-center justify-between gap-3 px-3 py-2.5 bg-white border border-zinc-200 rounded-xl hover:border-zinc-400 hover:shadow-sm transition-all group cursor-pointer">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-600 group-hover:bg-zinc-900 group-hover:text-white transition-colors">
                                        <Settings size={14} />
                                    </div>
                                    <span className="text-[13px] font-bold text-zinc-700 group-hover:text-zinc-900">Buka Pengaturan</span>
                                </div>
                                <ChevronRight size={14} className="text-zinc-300 group-hover:text-zinc-900 transition-all group-hover:translate-x-0.5" />
                            </button>
                        </div>
                    )}
                </>
            )}
        </HeaderDropdown>
    );
};

export default SystemStatusDropdown;
