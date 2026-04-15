import React from 'react';
import { HelpCircle } from 'lucide-react';
import NavActions from './NavActions';
import StateScreen from './StateScreen';
import { participantMicroLabelClass } from '@/utils/participantTypography';

const ErrorLayout = ({ status, title, message, onClose }) => {
    return (
        <StateScreen
            className="selection:bg-zinc-200 text-center"
            contentClassName="max-w-lg text-center"
            watermark={(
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
            )}
            footer={(
                <div className="flex items-center justify-center gap-2 opacity-40 hover:opacity-100 transition-opacity duration-300">
                    <HelpCircle className="w-3 h-3 text-zinc-400" />
                    <span className={`text-zinc-400 tracking-[0.2em] font-mono ${participantMicroLabelClass}`}>
                        Error {status} • HECO BY HIMAKES
                    </span>
                </div>
            )}
        >
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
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
        </StateScreen>
    );
};

export default ErrorLayout;
