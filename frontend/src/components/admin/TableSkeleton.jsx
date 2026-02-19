import React from 'react';
import { cn } from "@/utils/utils";

const TableSkeleton = ({ rows = 5, cols = 5, className }) => {
    return (
        <>
            {Array.from({ length: rows }).map((_, rowIndex) => (
                <tr key={rowIndex} className={cn("border-b border-zinc-50 animate-pulse", className)}>
                    {Array.from({ length: cols }).map((_, colIndex) => (
                        <td key={colIndex} className="px-4 py-4 whitespace-nowrap">
                            <div 
                                className={cn(
                                    "h-4 bg-zinc-100 rounded-md",
                                    colIndex === 0 ? "w-8" : 
                                    colIndex === 1 ? "w-32" : 
                                    colIndex === 2 ? "w-48" : 
                                    "w-24"
                                )} 
                            />
                        </td>
                    ))}
                </tr>
            ))}
        </>
    );
};

export default TableSkeleton;
