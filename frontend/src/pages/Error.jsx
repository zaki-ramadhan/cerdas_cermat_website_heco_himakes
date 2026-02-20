import React from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Home, HelpCircle } from 'lucide-react';

import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui';

const ErrorPage = ({ status = 500, title, message }) => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const getDashboardPath = () => {
        if (!user) return '/';
        const isAdmin = user.role === 'admin' || user.role === 'super_admin' || user.role === 'superadmin';
        return isAdmin ? '/admin' : '/';
    };

    const errorConfigs = {
        403: {
            title: title || 'Akses Terbatas',
            message: message || 'Maaf, Anda tidak memiliki izin untuk mengakses area ini. Silakan kembali ke halaman utama atau hubungi administrator jika Anda merasa ini adalah kesalahan.'
        },
        500: {
            title: title || 'Kesalahan Server',
            message: message || 'Terjadi gangguan pada server kami. Tim teknis sedang berusaha memperbaikinya segera. Silakan coba lagi beberapa saat lagi.'
        },
        default: {
            title: title || 'Terjadi Kesalahan',
            message: message || 'Maaf, sistem mengalami kendala yang tidak terduga. Silakan coba lagi beberapa saat lagi.'
        }
    };

    const config = errorConfigs[status] || errorConfigs.default;

    return (
        <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-zinc-200">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden">
                <span 
                    className="text-[35vh] md:text-[50vw] font-black text-zinc-900 opacity-[0.03] leading-none tracking-tighter"
                    style={{
                        maskImage: 'linear-gradient(to bottom, #18181b 20%, transparent 90%)',
                        WebkitMaskImage: 'linear-gradient(to bottom, #18181b 20%, transparent 90%)'
                    }}
                >
                    {status}
                </span>
            </div>

            <div className="relative z-10 max-w-lg w-full text-center space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
                <div className="space-y-4 px-6 md:px-0">
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-800">
                        {config.title}
                    </h1>
                    <p className="text-zinc-500 font-medium text-sm md:text-base leading-relaxed">
                        {config.message}
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full pt-2 px-8 sm:px-0">
                    <Button 
                        onClick={() => navigate(-1)}
                        variant="secondary"
                        className="w-full sm:w-auto h-11 px-8 text-sm font-medium bg-white"
                    >
                        <ArrowLeft className="mr-2 w-4 h-4" />
                        Kembali
                    </Button>
                    {status !== 403 && (
                        <Button 
                            onClick={() => navigate(getDashboardPath())}
                            className="w-full sm:w-auto h-11 px-8 text-sm font-medium shadow-md"
                        >
                            <Home className="mr-2 w-4 h-4" />
                            Dashboard
                        </Button>
                    )}
                    {status === 403 && (
                        <Button 
                            onClick={() => navigate('/')}
                            className="w-full sm:w-auto h-11 px-8 text-sm font-medium shadow-md"
                        >
                            <Home className="mr-2 w-4 h-4" />
                            Halaman Utama
                        </Button>
                    )}
                </div>
            </div>

            <div className="absolute bottom-8 text-center opacity-40 hover:opacity-100 transition-opacity duration-300 z-10">
                <div className="flex items-center justify-center gap-2">
                    <HelpCircle className="w-3 h-3 text-zinc-400" />
                    <span className="text-[10px] font-mono font-medium text-zinc-400 uppercase tracking-[0.2em]">
                        Error {status} • HECO BY HIMAKES
                    </span>
                </div>
            </div>
        </div>
    );
};

export default ErrorPage;