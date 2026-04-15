import React from 'react';
import { cn } from '@/utils/utils';

const StateScreen = ({
    children,
    className,
    contentClassName,
    backgroundClassName,
    footer,
    watermark,
}) => {
    return (
        <div className={cn(
            "min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans",
            className
        )}>
            <div className={cn(
                "absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none",
                backgroundClassName
            )} />

            {watermark}

            <div className={cn("relative z-10 w-full", contentClassName)}>
                {children}
            </div>

            {footer ? (
                <div className="absolute bottom-8 text-center z-10">
                    {footer}
                </div>
            ) : null}
        </div>
    );
};

export default StateScreen;
