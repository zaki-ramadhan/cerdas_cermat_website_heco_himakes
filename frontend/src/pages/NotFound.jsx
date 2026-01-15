import React from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/ui';
import { FileQuestion, ArrowLeft, Home as HomeIcon } from 'lucide-react';
import { motion } from 'framer-motion';

const NotFound = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-[#F4F7FE] flex flex-col items-center justify-center p-6 text-[#2B3674] font-sans">
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-md w-full text-center space-y-8"
            >
                <div className="relative inline-block">
                    <div className="w-32 h-32 bg-white rounded-[40px] shadow-xl flex items-center justify-center mx-auto border border-gray-50">
                        <FileQuestion size={64} className="text-[#4318FF] opacity-20 absolute" />
                        <span className="text-6xl font-black relative z-10">404</span>
                    </div>
                    <motion.div 
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ repeat: Infinity, duration: 4 }}
                        className="absolute -top-2 -right-2 w-10 h-10 bg-[#01B574] rounded-full border-4 border-[#F4F7FE] flex items-center justify-center text-white"
                    >
                        <FileQuestion size={18} />
                    </motion.div>
                </div>

                <div className="space-y-3">
                    <h1 className="text-3xl font-black tracking-tight">Halaman Tidak Ditemukan</h1>
                    <p className="text-[#A3AED0] font-medium leading-relaxed">
                        Sepertinya halaman yang Anda cari tidak tersedia atau telah dipindahkan ke direktori lain.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <Button 
                        onClick={() => navigate(-1)}
                        variant="secondary"
                        className="h-14 rounded-2xl font-bold gap-2 bg-white border-gray-100 shadow-sm"
                    >
                        <ArrowLeft size={18} /> Kembali
                    </Button>
                    <Button 
                        onClick={() => navigate('/')}
                        className="h-14 rounded-2xl font-bold gap-2 bg-[#4318FF] text-white shadow-lg shadow-[#4318FF]/20"
                    >
                        <HomeIcon size={18} /> Dashboard
                    </Button>
                </div>

                <p className="text-[11px] font-bold text-[#A3AED0] uppercase tracking-[0.2em] pt-8">
                    Heco System Assessment • v1.0.4
                </p>
            </motion.div>
        </div>
    );
};

export default NotFound;
