import React from 'react';
import { cn } from '@/utils/utils';

export const Card = ({ children, className, ...props }) => (
    <div className={cn("bg-white rounded-xl border border-zinc-200 shadow-sm", className)} {...props}>
        {children}
    </div>
);

export const CardHeader = ({ children, className, ...props }) => (
    <div className={cn("px-6 py-4 border-b border-zinc-100", className)} {...props}>
        {children}
    </div>
);

export const CardContent = ({ children, className, ...props }) => (
    <div className={cn("p-6", className)} {...props}>
        {children}
    </div>
);

export const CardFooter = ({ children, className, ...props }) => (
    <div className={cn("px-6 py-4 bg-zinc-50 rounded-b-xl border-t border-zinc-100 flex items-center", className)} {...props}>
        {children}
    </div>
);
