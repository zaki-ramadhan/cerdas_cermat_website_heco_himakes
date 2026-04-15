import React from 'react';
import { ShieldCheck, Clock, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import StateScreen from '@/components/StateScreen';
import { getCachedMaintenanceDuration } from '@/utils/maintenanceStatus';
import { participantMicroLabelClass, participantMicroTextStrongClass } from '@/utils/participantTypography';

const Maintenance = () => {
    const [duration] = React.useState(getCachedMaintenanceDuration());

    return (
        <StateScreen
            className="p-6 text-center"
            contentClassName="max-w-md"
            footer={(
                <p className={`font-black text-zinc-300 tracking-[0.2em] ${participantMicroLabelClass}`}>
                    HECO BY HIMAKES &copy; 2026
                </p>
            )}
        >
            <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full"
            >
                <div className="w-24 h-24 bg-red-100 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-sm border border-red-200">
                    <ShieldCheck size={48} className="text-red-600" />
                </div>

                <h1 className="text-3xl font-black text-zinc-900 mb-4 tracking-tight">Sistem Sedang Dalam Pemeliharaan</h1>
                <p className="text-zinc-500 mb-6 leading-relaxed font-medium">
                    Kami sedang melakukan penyesuaian sistem agar layanan ujian tetap stabil dan aman. Harap tunggu beberapa saat lagi.
                </p>

                <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 mb-8 text-left flex gap-3">
                    <RefreshCw size={18} className="text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-800 font-bold leading-relaxed">
                        PENTING: Progres jawaban Anda telah tersimpan dengan aman di database. Jangan menutup tab ini agar Anda dapat langsung melanjutkan ujian saat sistem kembali aktif.
                    </p>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm space-y-4">
                    <div className="flex items-center gap-4 text-left">
                        <div className="p-2 bg-zinc-100 rounded-lg text-zinc-500"><Clock size={20} /></div>
                        <div>
                            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Estimasi Selesai</p>
                            <p className="text-sm font-bold text-zinc-800">Sekitar {duration}</p>
                            <p className={`text-zinc-400 italic mt-1 ${participantMicroTextStrongClass}`}>*Layanan dapat kembali normal lebih cepat jika proses pemeliharaan selesai lebih awal.</p>
                        </div>
                    </div>
                    <div className="h-px bg-zinc-100 w-full" />
                    <div className="flex items-center gap-4 text-left">
                        <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><RefreshCw size={20} className="animate-spin" /></div>
                        <div>
                            <p className="text-xs font-bold text-blue-400 uppercase tracking-widest">Status Saat Ini</p>
                            <p className="text-sm font-bold text-blue-700">Sedang menyiapkan sistem...</p>
                        </div>
                    </div>
                </div>

                <button 
                    onClick={() => window.location.reload()} 
                    className="mt-8 px-8 py-3 bg-zinc-950 text-white rounded-xl font-bold text-sm hover:bg-zinc-800 transition-all active:scale-95 shadow-lg"
                >
                    Segarkan Halaman
                </button>
            </motion.div>
        </StateScreen>
    );
};

export default Maintenance;
