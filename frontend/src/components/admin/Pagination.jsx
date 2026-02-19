import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, Check } from 'lucide-react';
import { cn } from '@/utils/utils';
import { Button } from '@/components/ui';
import { AnimatePresence, motion } from 'framer-motion';

const Pagination = ({ 
    currentPage, 
    totalPages, 
    itemsPerPage, 
    onPageChange,
    onItemsPerPageChange,
    totalItems,
    disabled = false
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    const handlePageChange = (newPage) => {
        if (disabled) return;
        if (onPageChange) onPageChange(newPage);
    };

    const handleItemsPerPageChange = (num) => {
        if (disabled) return;
        if (onItemsPerPageChange) onItemsPerPageChange(num);
        if (onPageChange) onPageChange(1); // Reset ke halaman 1
        setIsOpen(false);
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Sembunyikan pagination jika tidak ada data sama sekali
    if (!totalItems || totalItems === 0) return null;

    const options = [5, 10, 20, 25, 50];

    const generatePageNumbers = () => {
        const pages = [];
        const siblingCount = 1;
        const totalPageNumbers = siblingCount * 2 + 5; // First + Last + Current + 2 Siblings + 2 Dots

        if (totalPages <= totalPageNumbers) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
            return pages;
        }

        const leftSiblingIndex = Math.max(currentPage - siblingCount, 1);
        const rightSiblingIndex = Math.min(currentPage + siblingCount, totalPages);

        const shouldShowLeftDots = leftSiblingIndex > 2;
        const shouldShowRightDots = rightSiblingIndex < totalPages - 2;

        if (!shouldShowLeftDots && shouldShowRightDots) {
            let leftItemCount = 3 + 2 * siblingCount;
            for (let i = 1; i <= leftItemCount; i++) pages.push(i);
            pages.push('...');
            pages.push(totalPages);
        } else if (shouldShowLeftDots && !shouldShowRightDots) {
            let rightItemCount = 3 + 2 * siblingCount;
            pages.push(1);
            pages.push('...');
            for (let i = totalPages - rightItemCount + 1; i <= totalPages; i++) pages.push(i);
        } else if (shouldShowLeftDots && shouldShowRightDots) {
            pages.push(1);
            pages.push('...');
            for (let i = leftSiblingIndex; i <= rightSiblingIndex; i++) pages.push(i);
            pages.push('...');
            pages.push(totalPages);
        }

        return pages;
    };

    const pageNumbers = generatePageNumbers();

    return (
        <div className="flex flex-col lg:flex-row items-center justify-between py-6 px-4 gap-6 bg-zinc-50/50 border-t border-zinc-100 rounded-b-xl">
            <div className="text-sm text-zinc-500 font-medium order-2 lg:order-1 text-center lg:text-left">
                Menampilkan <span className="text-zinc-900 font-semibold">{(currentPage - 1) * itemsPerPage + 1}</span> - <span className="text-zinc-900 font-semibold">{Math.min(currentPage * itemsPerPage, totalItems)}</span> dari <span className="text-zinc-900 font-semibold">{totalItems}</span> data
            </div>

            <div className="flex items-center gap-3 order-1 lg:order-2">
                <div className="relative" ref={dropdownRef}>
                    <button 
                        onClick={() => !disabled && setIsOpen(!isOpen)}
                        disabled={disabled}
                        className={cn(
                            "flex items-center gap-3 bg-white h-9 px-4 rounded-lg border shadow-sm transition-all group",
                            disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer enabled:active:scale-95 hover:border-zinc-300",
                            isOpen ? "border-zinc-400 ring-4 ring-zinc-100" : "border-zinc-200"
                        )}
                    >
                        <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Baris:</span>
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-zinc-900 min-w-[20px] text-left">{itemsPerPage}</span>
                            <ChevronDown size={14} className={cn("text-zinc-400 transition-transform duration-200", isOpen && "rotate-180 text-zinc-600")} />
                        </div>
                    </button>

                    <AnimatePresence>
                        {isOpen && (
                            <motion.div 
                                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                transition={{ duration: 0.15, ease: "easeOut" }}
                                className="absolute bottom-full left-0 mb-2 w-full min-w-[100px] bg-white border border-zinc-200 rounded-xl shadow-xl overflow-hidden z-50 p-1"
                            >
                                {options.map(num => (
                                    <button
                                        key={num}
                                        onClick={() => handleItemsPerPageChange(num)}
                                        className={cn(
                                            "w-full flex items-center justify-between px-4 py-2.5 text-sm font-bold rounded-lg transition-colors cursor-pointer text-left",
                                            itemsPerPage === num 
                                                ? "bg-zinc-100 text-zinc-950" 
                                                : "text-zinc-500 enabled:hover:bg-zinc-50 enabled:hover:text-zinc-950"
                                        )}
                                    >
                                        {num}
                                        {itemsPerPage === num && <Check size={12} className="text-zinc-950" />}
                                    </button>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            <div className="flex items-center gap-2 order-3">
                <Button 
                    disabled={disabled || currentPage <= 1} 
                    onClick={() => handlePageChange(currentPage - 1)} 
                    variant="secondary" 
                    size="sm" 
                    className="h-9 w-9 p-0 rounded-lg border-zinc-200 active:scale-90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <ChevronLeft size={16} />
                </Button>
                
                <div className="flex items-center gap-1.5 mx-1">
                    {pageNumbers.map((page, i) => {
                        if (page === '...') {
                            return (
                                <span key={`ellipsis-${i}`} className="w-9 h-9 flex items-center justify-center text-zinc-400 select-none">
                                    ...
                                </span>
                            );
                        }

                        return (
                            <button 
                                key={`pagination-page-${page}`} 
                                onClick={() => handlePageChange(page)}
                                disabled={disabled} 
                                className={cn(
                                    "h-9 w-9 rounded-lg text-sm font-bold transition-all border shadow-sm",
                                    disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer active:scale-90",
                                    currentPage === page 
                                        ? "bg-zinc-950 text-white border-zinc-950" 
                                        : "bg-white text-zinc-500 border-zinc-200 enabled:hover:border-zinc-400 enabled:hover:bg-zinc-50"
                                )}
                            >
                                {page}
                            </button>
                        );
                    })}
                </div>

                <Button 
                    disabled={disabled || currentPage >= totalPages} 
                    onClick={() => handlePageChange(currentPage + 1)} 
                    variant="secondary" 
                    size="sm" 
                    className="h-9 w-9 p-0 rounded-lg border-zinc-200 active:scale-90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <ChevronRight size={16} />
                </Button>
            </div>
        </div>
    );
};

export default Pagination;
