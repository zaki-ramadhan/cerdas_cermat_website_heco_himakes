import React from 'react';
import { HelpCircle } from 'lucide-react';
import NavActions from './NavActions';

const ErrorLayout = ({ status, title, message, onClose }) => {
    return (
        <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-zinc-200 text-center">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden text-center">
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

            <div className="relative z-10 max-w-lg w-full space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
                <div className="space-y-4 px-6 md:px-0">
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-800">
                        {title}
                    </h1>
                    <p className="text-zinc-500 text-sm md:text-base leading-relaxed">
                        {message}
                    </p>
                </div>

                <NavActions status={status} onClose={onClose} />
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

export default ErrorLayout;
