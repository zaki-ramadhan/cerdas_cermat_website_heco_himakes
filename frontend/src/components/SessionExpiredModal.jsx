import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui';

const SessionExpiredModal = ({ isOpen, onConfirm }) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-zinc-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-zinc-200 overflow-hidden"
                    >
                        <div className="p-8 flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4 text-red-500">
                                <ShieldAlert size={32} />
                            </div>
                            
                            <h3 className="text-lg font-bold text-zinc-900 mb-2 uppercase tracking-tight">
                                Sesi Berakhir
                            </h3>
                            
                            <p className="text-sm text-zinc-500 mb-6 leading-relaxed px-4">
                                Maaf, sesi Anda telah berakhir demi keamanan data. Hal ini bisa terjadi karena adanya pembaruan akses akun oleh Administrator atau waktu tunggu (idle) yang terlalu lama.
                            </p>

                            <Button 
                                onClick={onConfirm} 
                                className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-bold h-12 rounded-xl shadow-lg shadow-zinc-200 active:scale-[0.98] transition-all uppercase text-xs tracking-widest"
                            >
                                <LogOut size={16} className="mr-2" />
                                Masuk Kembali
                            </Button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default SessionExpiredModal;
