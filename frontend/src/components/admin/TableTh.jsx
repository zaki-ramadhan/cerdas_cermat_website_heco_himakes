import React from 'react';
import { cn } from "@/utils/utils";
import { Tooltip } from "@/components/ui";

/**
 * Komponen reusable untuk Header Tabel (th) di Dashboard Admin
 * Mendukung Tooltip otomatis jika props 'tooltip' diberikan.
 */
const TableTh = ({ 
    children, 
    className, 
    align = 'center', // 'left', 'center', 'right'
    width, 
    minWidth,
    tooltip,
    isBulkColumn = false,
    ...props 
}) => {
    // Mapping alignment ke class tailwind
    const alignClass = {
        left: 'text-left',
        center: 'text-center',
        right: 'text-right'
    }[align];

    const content = tooltip ? (
        <div className={cn("group cursor-help flex items-center gap-1", align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start')}>
            <Tooltip content={tooltip} side="top">
                <span className="border-b border-dashed border-zinc-400">
                    {children}
                </span>
            </Tooltip>
        </div>
    ) : children;

    return (
        <th 
            className={cn(
                "px-6 py-4 font-semibold text-zinc-500 text-xs",
                alignClass,
                isBulkColumn && "w-14 pl-4 pr-2",
                className
            )}
            style={{ 
                width: width || (isBulkColumn ? '56px' : undefined), 
                minWidth: minWidth 
            }}
            {...props}
        >
            {content}
        </th>
    );
};

export default TableTh;
