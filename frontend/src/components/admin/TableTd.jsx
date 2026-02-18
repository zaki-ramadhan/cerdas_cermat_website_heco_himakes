import React from 'react';
import { cn } from "@/utils/utils";

/**
 * Komponen reusable untuk Baris Tabel (td) di Dashboard Admin
 * Memberikan konsistensi padding, font-size, dan alignment.
 */
const TableTd = ({ 
    children, 
    align = 'left', // 'left', 'center', 'right'
    className, 
    ...props 
}) => {
    const alignClass = {
        left: 'text-left',
        center: 'text-center',
        right: 'text-right'
    }[align];

    return (
        <td 
            className={cn(
                "px-6 py-4 text-sm text-zinc-700 transition-colors whitespace-normal", 
                alignClass,
                className
            )} 
            {...props}
        >
            {children}
        </td>
    );
};

/**
 * Sub-komponen khusus untuk kolom Nomor
 */
TableTd.Number = ({ index, currentPage = 1, itemsPerPage = 10, className }) => {
    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
    return (
        <TableTd 
            align="center" 
            className={cn("px-2 text-zinc-400 font-bold w-12", className)}
        >
            {rowNumber}
        </TableTd>
    );
};

/**
 * Sub-komponen khusus untuk kolom Checkbox (Bulk Mode)
 */
TableTd.Checkbox = ({ isSelected, isBulkMode, onSelect, id, className }) => {
    if (!isBulkMode) return null;
    
    return (
        <TableTd 
            align="center" 
            className={cn("w-14 pl-4 pr-2", className)}
            onClick={(e) => e.stopPropagation()}
        >
            <input
                type="checkbox"
                checked={isSelected}
                readOnly
                className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
            />
        </TableTd>
    );
};

export default TableTd;
