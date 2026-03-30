import React from 'react';
import { HelpCircle } from "lucide-react";
import { cn } from "@/utils/utils";
import { Tooltip } from "@/components/ui";

const TableTh = ({
    children,
    className,
    align = 'center',
    width,
    minWidth,
    tooltip,
    isBulkColumn = false,
    ...props
}) => {
    const alignClass = {
        left: 'text-left',
        center: 'text-center',
        right: 'text-right'
    }[align];

    const content = tooltip ? (
        <div className={cn("group cursor-help flex items-center gap-1.5", align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start')}>
            <Tooltip content={tooltip} side="top">
                <div className="flex items-center gap-1.5 border-b border-dashed border-zinc-400">
                    <span>{children}</span>
                    <HelpCircle size={12} className="text-zinc-400 group-hover:text-blue-500 transition-colors" />
                </div>
            </Tooltip>
        </div>
    ) : children;

    return (
        <th
            className={cn(
                "py-3 sm:py-4 px-3 sm:px-4 first:pl-4 sm:first:pl-6 last:pr-4 sm:last:pr-6 font-semibold text-zinc-500 text-[10px] sm:text-xs tracking-wider uppercase select-none",
                alignClass,
                isBulkColumn && "w-12 sm:w-16",
                className
            )}
            style={{
                width: width,
                minWidth: minWidth
            }}
            {...props}
        >
            {content}
        </th>
    );
};

export default TableTh;
