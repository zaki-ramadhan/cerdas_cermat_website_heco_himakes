import React from 'react';
import { cn } from '@/utils/utils';

export const Label = ({ children, className, ...props }) => (
    <label className={cn("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 mb-2 block text-zinc-700", className)} {...props}>
        {children}
    </label>
);
