import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, Clock } from 'lucide-react';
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
                        className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-zinc-200 overflow-hidden"
                    >
                        <div className="p-8 flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
                                <Clock size={32} className="text-red-500" />
                            </div>
                            
                            <h3 className="text-lg font-bold text-zinc-900 mb-2">
                                Sesi Berakhir
                            </h3>
                            
                            <p className="text-sm text-zinc-500 mb-6 leading-relaxed">
                                Waktu sesi Anda telah habis karena tidak ada aktivitas. 
                                Demi keamanan, silakan masuk kembali untuk melanjutkan.
                            </p>

                            <Button 
                                onClick={onConfirm} 
                                className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-semibold h-11 rounded-xl shadow-lg shadow-zinc-200 active:scale-[0.98] transition-all"
                            >
                                <LogOut size={16} className="mr-2" />
                                Login Ulang
                            </Button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default SessionExpiredModal;
