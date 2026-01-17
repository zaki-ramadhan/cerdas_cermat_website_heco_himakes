import React from 'react';
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/utils';
import { Button } from '@/components/ui';

const Pagination = ({ 
    currentPage, 
    totalPages, 
    itemsPerPage, 
    setItemsPerPage, 
    setCurrentPage, 
    totalItems,
    onPageChange 
}) => {
    const handlePageChange = (newPage) => {
        setCurrentPage(newPage);
        if (onPageChange) onPageChange(newPage);
    };

    return (
        <div className="flex flex-col lg:flex-row items-center justify-between py-6 px-4 gap-6 bg-zinc-50/50 border-t border-zinc-100 rounded-b-xl">
            <div className="text-sm text-zinc-500 font-medium order-2 lg:order-1 text-center lg:text-left">
                Menampilkan <span className="text-zinc-900 font-bold">{(currentPage - 1) * itemsPerPage + 1}</span> - <span className="text-zinc-900 font-bold">{Math.min(currentPage * itemsPerPage, totalItems)}</span> dari <span className="text-zinc-900 font-bold">{totalItems}</span> data
            </div>

            <div className="flex items-center gap-3 order-1 lg:order-2">
                <div className="flex items-center gap-2.5 bg-white px-3 py-1.5 rounded-xl border border-zinc-200 shadow-sm group hover:border-zinc-300 transition-all">
                    <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Baris:</p>
                    <div className="relative flex items-center">
                        <select 
                            value={itemsPerPage} 
                            onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }} 
                            className="appearance-none bg-transparent text-zinc-900 text-xs font-black outline-none cursor-pointer pr-5 z-10"
                        >
                            {[5, 10, 20, 25, 50].map(num => <option key={num} value={num}>{num}</option>)}
                        </select>
                        <ChevronDown size={12} className="absolute right-0 text-zinc-400 group-hover:text-zinc-900 transition-colors pointer-events-none" />
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-2 order-3">
                <Button 
                    disabled={currentPage <= 1} 
                    onClick={() => handlePageChange(currentPage - 1)} 
                    variant="secondary" 
                    size="sm" 
                    className="h-9 w-9 p-0 rounded-lg border-zinc-200 cursor-pointer active:scale-90"
                >
                    <ChevronLeft size={16} />
                </Button>
                
                <div className="flex items-center gap-1.5 mx-1">
                    {[...Array(totalPages)].map((_, i) => {
                        const page = i + 1;
                        // Logic to show limited pages with ellipsis if needed
                        if (totalPages > 5) {
                            if (page !== 1 && page !== totalPages && Math.abs(currentPage - page) > 1) {
                                if (Math.abs(currentPage - page) === 2) return <span key={`ellipsis-${page}`} className="text-zinc-300">...</span>;
                                return null;
                            }
                        }
                        return (
                            <button 
                                key={`pagination-page-${page}`} 
                                onClick={() => handlePageChange(page)} 
                                className={cn(
                                    "h-9 w-9 rounded-lg text-sm font-bold transition-all border shadow-sm cursor-pointer active:scale-90", 
                                    currentPage === page 
                                        ? "bg-zinc-900 text-white border-zinc-900" 
                                        : "bg-white text-zinc-500 border-zinc-200 hover:border-zinc-400"
                                )}
                            >
                                {page}
                            </button>
                        );
                    })}
                </div>

                <Button 
                    disabled={currentPage >= totalPages} 
                    onClick={() => handlePageChange(currentPage + 1)} 
                    variant="secondary" 
                    size="sm" 
                    className="h-9 w-9 p-0 rounded-lg border-zinc-200 cursor-pointer active:scale-90"
                >
                    <ChevronRight size={16} />
                </Button>
            </div>
        </div>
    );
};

export default Pagination;
