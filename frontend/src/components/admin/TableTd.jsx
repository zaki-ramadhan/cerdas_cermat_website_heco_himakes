import React from 'react';
import { cn } from '@/utils/utils';

const TableTd = ({ children, className, align = 'left', ...props }) => {
    const alignClass = {
        left: 'text-left',
        center: 'text-center',
        right: 'text-right'
    }[align];

    return (
        <td
            className={cn(
                "py-3 sm:py-4 px-3 sm:px-4 first:pl-4 sm:first:pl-6 last:pr-4 sm:last:pr-6 text-[11px] sm:text-xs md:text-sm text-zinc-700 transition-colors whitespace-normal",
                alignClass,
                className
            )}
            {...props}
        >
            {children}
        </td>
    );
};

TableTd.Number = ({ index, currentPage = 1, itemsPerPage = 10, className }) => {
    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
    return (
        <TableTd
            align="center"
            className={cn(
                "text-zinc-400 font-bold w-12 select-none",
                className
            )}
        >
            {rowNumber}
        </TableTd>
    );
};

TableTd.Checkbox = ({ isSelected, isBulkMode, onSelect, id, className }) => {
    if (!isBulkMode) return null;

    return (
        <TableTd
            align="center"
            className={cn("w-16 select-none", className)}
            onClick={(e) => e.stopPropagation()}
        >
            <input
                type="checkbox"
                checked={isSelected}
                onChange={onSelect}
                readOnly
                className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
            />
        </TableTd>
    );
};

export default TableTd;
