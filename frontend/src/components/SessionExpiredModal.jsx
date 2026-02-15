import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, ShieldAlert, X, Home } from 'lucide-react';
import { Button } from '@/components/ui';

const SessionExpiredModal = ({ isOpen, onConfirm, onClose }) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="fixed inset-0 bg-zinc-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 cursor-pointer"
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-zinc-200 overflow-hidden relative cursor-default"
                    >
                        {/* Close button */}
                        <button 
                            onClick={onClose}
                            className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 transition-colors p-2 rounded-full hover:bg-zinc-50"
                        >
                            <X size={20} />
                        </button>

                        <div className="p-8 flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4 text-red-500">
                                <ShieldAlert size={32} />
                            </div>
                            
                            <h3 className="text-lg font-bold text-zinc-900 mb-2 tracking-tight">
                                Sesi Berakhir
                            </h3>
                            
                            <p className="text-sm text-zinc-500 mb-6 leading-relaxed px-4">
                                Maaf, sesi Anda telah berakhir demi keamanan data. Hal ini bisa terjadi karena adanya pembaruan akses akun oleh Administrator atau waktu tunggu (idle) yang terlalu lama.
                            </p>

                            <div className="w-full">
                                <Button 
                                    onClick={onConfirm} 
                                    className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-semibold h-11 rounded-xl shadow-md active:scale-[0.98] transition-all"
                                >
                                    <LogOut size={18} className="mr-2" />
                                    Masuk Kembali
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default SessionExpiredModal;
