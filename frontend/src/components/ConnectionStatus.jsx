import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui';
import { participantMicroTextStrongClass } from '@/utils/participantTypography';

const ConnectionStatus = () => {
    const [isOffline, setIsOffline] = useState(!navigator.onLine);

    useEffect(() => {
        const handleOnline = () => setIsOffline(false);
        const handleOffline = () => setIsOffline(true);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    return (
        <AnimatePresence>
            {isOffline && (
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[9999] bg-zinc-950/60 backdrop-blur-md flex items-center justify-center p-4"
                >
                    <motion.div 
                        initial={{ scale: 0.9, y: 20 }}
                        animate={{ scale: 1, y: 0 }}
                        className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-zinc-200 text-center space-y-6"
                    >
                        <div className="w-20 h-20 bg-red-50 rounded-2xl flex items-center justify-center mx-auto ring-8 ring-red-50/50">
                            <WifiOff className="w-10 h-10 text-red-600" />
                        </div>

                        <div className="space-y-2">
                            <h2 className="text-xl font-bold text-zinc-900">Koneksi Terputus</h2>
                            <p className="text-sm text-zinc-500 font-medium leading-relaxed">
                                Internet Anda tidak terdeteksi. Jangan menyegarkan halaman agar progres ujian Anda tidak hilang.
                            </p>
                        </div>

                        <div className="flex flex-col gap-2 pt-2">
                            <div className="flex items-center justify-center gap-2 px-4 py-3 bg-zinc-50 rounded-xl border border-zinc-100">
                                <RefreshCw className="w-4 h-4 text-zinc-400 animate-spin" />
                                <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Mencari Sinyal...</span>
                            </div>
                            
                            <Button 
                                onClick={() => window.location.reload()}
                                className="h-11 w-full rounded-xl bg-red-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:ring-2 focus-visible:ring-red-200"
                            >
                                Paksa Segarkan Halaman
                            </Button>
                        </div>

                        <div className="flex items-center gap-2 justify-center pt-2">
                            <AlertCircle className="w-3 h-3 text-amber-500" />
                            <span className={`text-amber-600 uppercase ${participantMicroTextStrongClass}`}>Progres yang sempat tersimpan tetap aman</span>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default ConnectionStatus;
