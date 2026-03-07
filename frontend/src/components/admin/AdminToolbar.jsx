import React, { useState, useRef, useEffect } from "react";
import { Search, Filter, SortAsc, CheckSquare, X, Check, ChevronDown, Trash2 } from "lucide-react";
import { cn } from "@/utils/utils";

const DropdownWrapper = ({ isOpen, onClose, children, className }) => {
    const ref = useRef(null);
    useEffect(() => {
        const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
        if (isOpen) document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [isOpen, onClose]);

    if (!isOpen) return null;
    return (
        <div ref={ref} className={cn("absolute top-full left-0 mt-2 w-64 bg-white border border-zinc-200 rounded-xl shadow-xl z-[100] p-2 animate-in fade-in zoom-in duration-200", className)}>
            {children}
        </div>
    );
};

const ToolbarButton = ({ onClick, active, icon: Icon, label, children, className }) => (
    <button
        onClick={onClick}
        className={cn(
            "flex items-center gap-2.5 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all cursor-pointer active:scale-95",
            active ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300",
            className
        )}
    >
        <div className="flex items-center gap-2">
            <Icon size={16} className={active ? "text-blue-600" : "text-zinc-400"} />
            <span className="hidden sm:inline">{label}</span>
        </div>
        {children}
    </button>
);

const AdminToolbar = ({
    searchTerm, onSearchChange, searchPlaceholder = "Cari data...",
    isBulkMode, onToggleBulkMode,
    filterOptions = [], filterTitle = "Filter", currentFilter, onFilterChange, filterLabel,
    sortOptions = [], currentSort, onSortChange,
    loading = false, hideBulkMode = false, isTrashMode = false, setIsTrashMode, isSuperAdmin = false, children,
}) => {
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [isSortOpen, setIsSortOpen] = useState(false);

    const isFilterActive = currentFilter && currentFilter !== "all";

    return (
        <div className="flex flex-row flex-wrap items-center gap-2 sm:gap-3">
            {!hideBulkMode && (
                <ToolbarButton onClick={onToggleBulkMode} active={isBulkMode} icon={CheckSquare} label="Pilih Banyak" />
            )}

            {isSuperAdmin && setIsTrashMode && (
                <button
                    onClick={() => { setIsTrashMode(!isTrashMode); onSearchChange(""); }}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2.5 border rounded-xl shadow-sm text-sm font-medium transition-all cursor-pointer active:scale-95",
                        isTrashMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300"
                    )}
                >
                    <div className="relative">
                        <Trash2 size={16} />
                        {isTrashMode && <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border border-zinc-900 animate-pulse" />}
                    </div>
                    <span className="hidden sm:inline">{isTrashMode ? "Arsip Terhapus" : "Tempat Sampah"}</span>
                </button>
            )}

            {sortOptions.length > 0 && (
                <div className="relative">
                    <ToolbarButton onClick={() => setIsSortOpen(!isSortOpen)} active={isSortOpen} icon={SortAsc} label={sortOptions.find(o => o.v === currentSort)?.l || "Urutkan"}>
                        <ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isSortOpen && "rotate-180 text-blue-600")} />
                    </ToolbarButton>
                    <DropdownWrapper isOpen={isSortOpen} onClose={() => setIsSortOpen(false)}>
                        <div className="px-3 py-2 mb-1 border-b border-zinc-50 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Opsi Pengurutan</div>
                        {sortOptions.map((opt) => (
                            <button key={opt.v} onClick={() => { onSortChange(opt.v, opt.d); setIsSortOpen(false); }} className={cn("w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors", currentSort === opt.v ? "bg-blue-50 text-blue-600 shadow-sm" : "text-zinc-600 hover:bg-zinc-50")}>
                                {opt.l} {currentSort === opt.v && <Check size={14} />}
                            </button>
                        ))}
                    </DropdownWrapper>
                </div>
            )}

            {filterOptions.length > 0 && (
                <div className="relative">
                    <ToolbarButton onClick={() => setIsFilterOpen(!isFilterOpen)} active={isFilterOpen || isFilterActive} icon={Filter} label={filterLabel || filterOptions.find(o => o.v === currentFilter)?.l || "Filter"}>
                        <ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isFilterOpen && "rotate-180 text-blue-600")} />
                    </ToolbarButton>
                    <DropdownWrapper isOpen={isFilterOpen} onClose={() => setIsFilterOpen(false)} className="w-72 p-4">
                        <div className="flex items-center justify-between pb-2 border-b border-zinc-100 mb-3">
                            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{filterTitle}</span>
                            {isFilterActive && <button onClick={() => { onFilterChange("all"); setIsFilterOpen(false); }} className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer">RESET</button>}
                        </div>
                        <div className="max-h-60 overflow-y-auto space-y-1 custom-scrollbar">
                            {filterOptions.map((opt) => (
                                <button key={opt.v} onClick={() => { onFilterChange(opt.v); setIsFilterOpen(false); }} className={cn("w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors", currentFilter === opt.v ? "bg-blue-50 text-blue-600 font-semibold shadow-sm" : "text-zinc-600 hover:bg-zinc-50")}>
                                    {opt.l} {currentFilter === opt.v && <Check size={14} />}
                                </button>
                            ))}
                        </div>
                    </DropdownWrapper>
                </div>
            )}

            {children}

            <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                <input type="text" value={searchTerm} onChange={(e) => onSearchChange(e.target.value)} placeholder={searchPlaceholder} autoComplete="off" className="w-full pl-11 pr-10 py-2.5 bg-white border border-zinc-200 rounded-xl shadow-sm text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-400 transition-all" />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {searchTerm ? <button onClick={() => onSearchChange("")} className="p-1 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 cursor-pointer"><X size={14} /></button> : (loading && <div className="w-4 h-4 border-2 border-zinc-200 border-t-blue-500 rounded-full animate-spin" />)}
                </div>
            </div>
        </div>
    );
};

AdminToolbar.Filter = ({ options, currentValue, onValueChange, placeholder = "Filter", className }) => {
    const [isOpen, setIsOpen] = useState(false);
    const isActive = currentValue && currentValue !== "all";

    return (
        <div className={cn("relative w-fit", className)}>
            <ToolbarButton onClick={() => setIsOpen(!isOpen)} active={isOpen || isActive} icon={Filter} label={options.find(o => o.v === currentValue)?.l || placeholder}>
                <ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isOpen && "rotate-180 text-blue-600")} />
            </ToolbarButton>
            <DropdownWrapper isOpen={isOpen} onClose={() => setIsOpen(false)}>
                <div className="px-3 py-2 mb-1 border-b border-zinc-50 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{placeholder}</span>
                    {isActive && <button onClick={() => { onValueChange("all"); setIsOpen(false); }} className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer">RESET</button>}
                </div>
                <div className="max-h-60 overflow-y-auto space-y-1 custom-scrollbar">
                    {options.map((opt) => (
                        <button key={opt.v} onClick={() => { onValueChange(opt.v); setIsOpen(false); }} className={cn("w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors", currentValue === opt.v ? "bg-blue-50 text-blue-600 font-semibold shadow-sm" : "text-zinc-600 hover:bg-zinc-50")}>
                            {opt.l} {currentValue === opt.v && <Check size={14} />}
                        </button>
                    ))}
                </div>
            </DropdownWrapper>
        </div>
    );
};

export default AdminToolbar;
