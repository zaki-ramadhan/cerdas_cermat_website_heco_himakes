import React, { useState, useRef, useEffect } from "react";
import { Search, Filter, SortAsc, CheckSquare, X, Check, ChevronDown } from "lucide-react";
import { cn } from "@/utils/utils";

/**
 * Komponen Toolbar Terpadu untuk halaman Admin
 * Sekarang mendukung filter otomatis hanya dengan mengirimkan array 'filterOptions'.
 */
const AdminToolbar = ({
    searchTerm,
    onSearchChange,
    searchPlaceholder = "Cari data...",

    isBulkMode,
    onToggleBulkMode,

    filterOptions = [],
    filterTitle = "Filter",
    currentFilter,
    onFilterChange,
    filterLabel,

    filterContent,
    isFilterActive = false,

    sortOptions = [],
    currentSort,
    onSortChange,

    loading = false,
    hideBulkMode = false,
    isTrashMode = false,
    setIsTrashMode,
    isSuperAdmin = false,
    children,
}) => {
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [isSortOpen, setIsSortOpen] = useState(false);
    const filterRef = useRef(null);
    const sortRef = useRef(null);

    const actualFilterActive = isFilterActive || (currentFilter && currentFilter !== "all");

    useEffect(() => {
        const handleClick = (e) => {
            if (filterRef.current && !filterRef.current.contains(e.target)) setIsFilterOpen(false);
            if (sortRef.current && !sortRef.current.contains(e.target)) setIsSortOpen(false);
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    const renderFilterBody = () => {
        if (filterContent) return filterContent;
        if (filterOptions.length > 0) {
            return (
                <div className="space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{filterTitle}</span>
                        {actualFilterActive && (
                            <button
                                onClick={() => { onFilterChange("all"); setIsFilterOpen(false); }}
                                className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                            >
                                RESET
                            </button>
                        )}
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                        {filterOptions.map((opt) => (
                            <button
                                key={opt.v}
                                onClick={() => {
                                    onFilterChange(opt.v);
                                    setIsFilterOpen(false);
                                }}
                                className={cn(
                                    "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                                    currentFilter === opt.v ? "bg-blue-50 text-blue-600 font-semibold shadow-sm" : "text-zinc-600 hover:bg-zinc-50"
                                )}
                            >
                                {opt.l}
                                {currentFilter === opt.v && <Check size={14} />}
                            </button>
                        ))}
                    </div>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="flex flex-row flex-wrap items-center gap-2 sm:gap-3">
            {!hideBulkMode && (
                <button
                    onClick={onToggleBulkMode}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit cursor-pointer active:scale-95",
                        isBulkMode ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300",
                    )}
                >
                    <CheckSquare size={16} className={isBulkMode ? "text-blue-600" : "text-zinc-400"} />
                    <span className="hidden sm:inline">Pilih Banyak</span>
                </button>
            )}

            {isSuperAdmin && setIsTrashMode && (
                <button
                    onClick={() => {
                        setIsTrashMode(!isTrashMode);
                        onSearchChange(""); // Clear search when switching modes
                    }}
                    title={isTrashMode ? "Lihat Data Aktif" : "Lihat Tempat Sampah"}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2.5 border rounded-xl shadow-sm text-sm font-medium transition-all w-fit cursor-pointer active:scale-95",
                        isTrashMode 
                            ? "bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800" 
                            : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300",
                    )}
                >
                    <div className="relative">
                        <svg 
                            xmlns="http://www.w3.org/2000/svg" 
                            width="16" height="16" 
                            viewBox="0 0 24 24" fill="none" 
                            stroke="currentColor" strokeWidth="2" 
                            strokeLinecap="round" strokeLinejoin="round"
                        >
                            <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                        {isTrashMode && <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border border-zinc-900 animate-pulse" />}
                    </div>
                    <span className="hidden sm:inline">{isTrashMode ? "Arsip Terhapus" : "Tempat Sampah"}</span>
                </button>
            )}

            {sortOptions.length > 0 && (
                <div ref={sortRef} className="relative w-fit">
                    <button
                        onClick={() => setIsSortOpen(!isSortOpen)}
                        className={cn(
                            "flex items-center gap-2.5 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all cursor-pointer active:scale-95",
                            isSortOpen ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300"
                        )}
                    >
                        <div className="flex items-center gap-2">
                            <SortAsc size={16} className={isSortOpen ? "text-blue-600" : "text-zinc-400"} />
                            <span className="hidden sm:inline">{sortOptions.find(o => o.v === currentSort)?.l || "Urutkan"}</span>
                        </div>
                        <ChevronDown size={14} className={cn("text-zinc-400 transition-transform duration-200", isSortOpen && "rotate-180 text-blue-600")} />
                    </button>
                    {isSortOpen && (
                        <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-zinc-200 rounded-xl shadow-xl z-[100] p-2 animate-in fade-in zoom-in duration-200">
                            <div className="px-3 py-2 mb-1 border-b border-zinc-50">
                                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Opsi Pengurutan</span>
                            </div>
                            <div className="max-h-60 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                                {sortOptions.map((opt) => (
                                    <button
                                        key={opt.v}
                                        onClick={() => { onSortChange(opt.v, opt.d); setIsSortOpen(false); }}
                                        className={cn("w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors", currentSort === opt.v ? "bg-blue-50 text-blue-600 shadow-sm" : "text-zinc-600 hover:bg-zinc-50")}
                                    >
                                        {opt.l}
                                        {currentSort === opt.v && <Check size={14} />}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {(filterOptions.length > 0 || filterContent) && (
                <div ref={filterRef} className="relative w-fit">
                    <button
                        onClick={() => setIsFilterOpen(!isFilterOpen)}
                        className={cn(
                            "flex items-center gap-2.5 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all cursor-pointer active:scale-95",
                            isFilterOpen || actualFilterActive ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300",
                        )}
                    >
                        <div className="flex items-center gap-2">
                            <Filter size={16} className={actualFilterActive ? "text-blue-600 fill-blue-600/10" : "text-zinc-400"} />
                            <span className="hidden sm:inline">
                                {filterLabel || filterOptions.find(o => o.v === currentFilter)?.l || "Filter"}
                            </span>
                        </div>
                        <ChevronDown size={14} className={cn("text-zinc-400 transition-transform duration-200", (isFilterOpen || actualFilterActive) && "rotate-180 text-blue-600")} />
                    </button>
                    {isFilterOpen && (
                        <div className="absolute top-full left-0 mt-2 w-72 bg-white border border-zinc-200 rounded-xl shadow-xl z-[100] p-4 animate-in fade-in zoom-in duration-200">
                            {renderFilterBody()}
                        </div>
                    )}
                </div>
            )}

            {children}

            <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={searchPlaceholder}
                    autoComplete="off"
                    name="admin_search_input"
                    className="w-full pl-11 pr-10 py-2.5 bg-white border border-zinc-200 rounded-xl shadow-sm text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-400 transition-all"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {searchTerm ? (
                        <button onClick={() => onSearchChange("")} className="p-1 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 transition-colors cursor-pointer"><X size={14} /></button>
                    ) : (
                        loading && <div className="w-4 h-4 border-2 border-zinc-200 border-t-blue-500 rounded-full animate-spin" />
                    )}
                </div>
            </div>
        </div>
    );
};

/**
 * Sub-komponen Filter mandiri jika ingin menampilkan banyak filter sekaligus
 */
AdminToolbar.Filter = ({ options, currentValue, onValueChange, placeholder = "Filter", className }) => {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef(null);
    const isActive = currentValue && currentValue !== "all";

    useEffect(() => {
        const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setIsOpen(false); };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    return (
        <div ref={ref} className={cn("relative w-fit", className)}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "flex items-center gap-2.5 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all cursor-pointer active:scale-95",
                    isOpen || isActive ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300",
                )}
            >
                <div className="flex items-center gap-2">
                    <Filter size={16} className={isActive ? "text-blue-600 fill-blue-600/10" : "text-zinc-400"} />
                    <span className="hidden sm:inline">
                        {options.find(o => o.v === currentValue)?.l || placeholder}
                    </span>
                </div>
                <ChevronDown size={14} className={cn("text-zinc-400 transition-transform duration-200", (isOpen || isActive) && "rotate-180 text-blue-600")} />
            </button>
            {isOpen && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-zinc-200 rounded-xl shadow-xl z-[100] p-2 animate-in fade-in zoom-in duration-200">
                    <div className="px-3 py-2 mb-1 border-b border-zinc-50 flex items-center justify-between">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{placeholder}</span>
                        {isActive && (
                            <button onClick={() => { onValueChange("all"); setIsOpen(false); }} className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer">RESET</button>
                        )}
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-1 custom-scrollbar">
                        {options.map((opt) => (
                            <button
                                key={opt.v}
                                onClick={() => { onValueChange(opt.v); setIsOpen(false); }}
                                className={cn(
                                    "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                                    currentValue === opt.v ? "bg-blue-50 text-blue-600 font-semibold shadow-sm" : "text-zinc-600 hover:bg-zinc-50"
                                )}
                            >
                                {opt.l}
                                {currentValue === opt.v && <Check size={14} />}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminToolbar;
