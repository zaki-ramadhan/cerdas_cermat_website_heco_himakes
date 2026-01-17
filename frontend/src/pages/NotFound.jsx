import React from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Home, HelpCircle, AlertCircle } from 'lucide-react';

import { Button } from '@/components/ui';

const NotFound = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-zinc-200">
            {/* Background Pattern Halus */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

            {/* GIANT 404 BACKGROUND WATERMARK */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden">
                <span 
                    className="text-[35vh] md:text-[50vw] font-black text-zinc-900 opacity-[0.03] leading-none tracking-tighter"
                    style={{
                        maskImage: 'linear-gradient(to bottom, #18181b 20%, transparent 90%)',
                        WebkitMaskImage: 'linear-gradient(to bottom, #18181b 20%, transparent 90%)'
                    }}
                >
                    404
                </span>
            </div>

            {/* Main Content (Foreground) */}
            <div className="relative z-10 max-w-lg w-full text-center space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
                
                {/* Typography */}
                <div className="space-y-4">
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-800">
                        Halaman tidak ditemukan
                    </h1>
                    <p className="text-zinc-500 font-medium text-sm md:text-base leading-relaxed px-4">
                        Maaf, kami tidak dapat menemukan halaman yang Anda cari. Silakan kembali ke halaman sebelumnya atau dashboard utama.
                    </p>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full pt-2 px-8 sm:px-0">
                    <Button 
                        onClick={() => navigate(-1)}
                        variant="secondary"
                        className="w-full sm:w-auto bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-700 shadow-sm h-11 px-6 text-sm font-medium rounded-lg"
                    >
                        <ArrowLeft className="mr-2 w-4 h-4" />
                        Kembali
                    </Button>
                    <Button 
                        onClick={() => navigate('/')}
                        className="w-full sm:w-auto bg-zinc-800 hover:bg-zinc-700 text-white shadow-md h-11 px-6 text-sm font-medium rounded-lg"
                    >
                        <Home className="mr-2 w-4 h-4" />
                        Dashboard
                    </Button>
                </div>
            </div>

            {/* Footer Brand */}
            <div className="absolute bottom-8 text-center opacity-40 hover:opacity-100 transition-opacity duration-300 z-10">
                <div className="flex items-center justify-center gap-2">
                    <HelpCircle className="w-3 h-3 text-zinc-400" />
                    <span className="text-[10px] font-mono font-medium text-zinc-400 uppercase tracking-[0.2em]">
                        Error 404 • Page Not Found
                    </span>
                </div>
            </div>
        </div>
    );
};

export default NotFound;