import React from 'react';
import { cn } from '@/utils/utils';

const SidebarSection = ({ title, collapsed, children, className }) => {
    if (collapsed) {
        return (
            <div className={cn("mt-4 pt-4 border-t border-zinc-100 space-y-1", className)}>
                {children}
            </div>
        );
    }

    return (
        <div className={cn("mt-6 first:mt-0 space-y-1", className)}>
            {title && <div className="mb-2 px-3 text-sm font-bold text-zinc-700">{title}</div>}
            {children}
        </div>
    );
};

export default SidebarSection;