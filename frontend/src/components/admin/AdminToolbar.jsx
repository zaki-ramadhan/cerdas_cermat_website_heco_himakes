import React, { useState, useRef, useEffect } from "react";
import { Search, Filter, SortAsc, X, Check, ChevronDown, Trash2, RotateCcw, ShieldAlert, Sparkles } from "lucide-react";
import { cn } from "@/utils/utils";

export const DropdownWrapper = ({ isOpen, onClose, children, className }) => {
    const ref = useRef(null);
    useEffect(() => {
        const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
        if (isOpen) document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [isOpen, onClose]);

    if (!isOpen) return null;
    return (
        <div ref={ref} className={cn("absolute top-full left-0 mt-2 w-64 bg-white border border-zinc-200 rounded-2xl shadow-2xl z-[100] p-2 animate-in fade-in zoom-in duration-200 overflow-hidden", className)}>
            <div className="max-h-[380px] overflow-y-auto custom-scrollbar space-y-1">
                {children}
            </div>
        </div>
    );
};

export const ToolbarButton = ({ onClick, active, icon: Icon, label, children, className, variant = 'default', disabled = false, showLabelOnMobile = false }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={cn(
            "flex items-center gap-2.5 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all active:scale-95",
            variant === 'danger'
                ? (active ? "border-red-400 text-red-600 bg-red-50/50" : "border-red-100 text-red-600 hover:bg-red-50 hover:border-red-200")
                : (active ? "border-blue-400 text-blue-600 bg-blue-50/50" : "border-zinc-200 text-zinc-600 hover:border-zinc-300"),
            disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
            className
        )}
    >
        <div className="flex items-center gap-2">
            <Icon size={16} className={variant === 'danger' ? "text-red-500" : (active ? "text-blue-600" : "text-zinc-400")} />
            <span className={showLabelOnMobile ? "inline" : "hidden sm:inline"}>{label}</span>
        </div>
        {children}
    </button>
);

export const TrashManagementDropdown = ({
    isTrashMode,
    setIsTrashMode,
    cleanupOptions = [],
    onCleanupSelect,
    onSearchClear,
    hasTrashData = true,
    hasActiveData = true,
}) => {
    const [isOpen, setIsOpen] = useState(false);

    const handleToggleView = () => {
        setIsTrashMode(!isTrashMode);
        onSearchClear?.("");
        setIsOpen(false);
    };

    return (
        <div className="relative">
            <ToolbarButton
                onClick={() => setIsOpen(!isOpen)}
                active={isTrashMode || isOpen}
                icon={Trash2}
                label={isTrashMode ? "Mode Sampah" : "Hapus & Sampah"}
                variant="danger"
                showLabelOnMobile
            >
                <ChevronDown size={14} className={cn("transition-transform text-red-300", isOpen && "rotate-180 text-red-600")} />
            </ToolbarButton>

            <DropdownWrapper isOpen={isOpen} onClose={() => setIsOpen(false)} className="w-72">
                <div className="px-3 py-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest text-left">Navigasi Data</div>
                <button
                    onClick={handleToggleView}
                    className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold transition-all text-left mb-2 cursor-pointer",
                        isTrashMode
                            ? "bg-blue-50 text-blue-600 hover:bg-blue-100"
                            : "bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
                    )}
                >
                    <div className={cn("p-1.5 rounded-md", isTrashMode ? "bg-blue-600 text-white" : "bg-red-100 text-red-500")}>
                        {isTrashMode ? <Sparkles size={14} /> : <Trash2 size={14} />}
                    </div>
                    <div className="flex flex-col">
                        <span className="font-medium">{isTrashMode ? "Lihat Data Aktif" : "Buka Tempat Sampah"}</span>
                        <span className="text-[10px] font-normal opacity-70">
                            {isTrashMode ? "Kembali ke daftar utama" : "Lihat data yang dihapus sementara"}
                        </span>
                    </div>
                </button>

                {cleanupOptions.length > 0 && (
                    <>
                        <div className="px-3 py-2 mt-2 border-t border-zinc-100 text-[10px] font-bold text-zinc-400 uppercase tracking-widest text-left">Aksi Pembersihan</div>
                        <div className="space-y-1">
                            {cleanupOptions.map((opt) => {
                                const targetsTrash = opt.targetsTrash ?? (opt.v === 'all_trash' || opt.v === 'restore_all');
                                const requiresActiveData = opt.requiresActiveData ?? false;
                                const isDisabled =
                                    (targetsTrash && !hasTrashData)
                                    || (requiresActiveData && !hasActiveData);

                                const isRestore = opt.v === 'restore_all';

                                return (
                                    <button
                                        key={opt.v}
                                        onClick={() => { if(!isDisabled) { onCleanupSelect(opt); setIsOpen(false); } }}
                                        disabled={isDisabled}
                                        className={cn(
                                            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left",
                                            isDisabled
                                                ? "opacity-40 cursor-not-allowed text-zinc-400 grayscale"
                                                : (isRestore
                                                    ? "text-zinc-600 hover:bg-emerald-50 hover:text-emerald-600 cursor-pointer"
                                                    : "text-zinc-600 hover:bg-red-50 hover:text-red-600 cursor-pointer")
                                        )}
                                    >
                                        <span className={cn(
                                            isDisabled ? "text-zinc-300" : (isRestore ? "text-emerald-500" : "text-red-500")
                                        )}>
                                            {opt.icon}
                                        </span>
                                        {opt.l}
                                    </button>
                                );
                            })}
                        </div>
                    </>
                )}
            </DropdownWrapper>
        </div>
    );
};

export const AdminToolbarFilter = ({ options = [], title = "Filter", currentValue, onValueChange, placeholder = "Filter", label }) => {
    const [isOpen, setIsOpen] = useState(false);
    const isActive = currentValue && currentValue !== "all";

    return (
        <div className="relative">
            <ToolbarButton
                onClick={() => setIsOpen(!isOpen)}
                active={isOpen || isActive}
                icon={Filter}
                label={label || options.find(o => o.v === currentValue)?.l || placeholder}
                showLabelOnMobile
            >
                <ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isOpen && "rotate-180 text-blue-600")} />
            </ToolbarButton>
            <DropdownWrapper isOpen={isOpen} onClose={() => setIsOpen(false)} className="w-72 p-4">
                <div className="flex items-center justify-between pb-2 border-b border-zinc-100 mb-3">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{title}</span>
                    {isActive && (
                        <button
                            onClick={() => { onValueChange("all"); setIsOpen(false); }}
                            className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                            RESET
                        </button>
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
                            {opt.l} {currentValue === opt.v && <Check size={14} />}
                        </button>
                    ))}
                </div>
            </DropdownWrapper>
        </div>
    );
};

export const GroupedFiltersDropdown = ({
    groups = [],
    loading = false,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const normalizedGroups = groups.filter((group) => Array.isArray(group?.options) && group.options.length > 0);
    const activeGroups = normalizedGroups.filter((group) => (group.currentValue ?? "all") !== "all");
    const activeCount = activeGroups.length;

    if (normalizedGroups.length === 0) {
        return null;
    }

    const handleResetAll = () => {
        normalizedGroups.forEach((group) => {
            group.onValueChange?.("all");
        });
        setIsOpen(false);
    };

    return (
        <div className="relative">
            <ToolbarButton
                onClick={() => setIsOpen(!isOpen)}
                active={isOpen || activeCount > 0}
                icon={Filter}
                label={activeCount > 0 ? `Filter (${activeCount})` : "Filter"}
                disabled={loading}
                showLabelOnMobile
            >
                <ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isOpen && "rotate-180 text-blue-600")} />
            </ToolbarButton>

            <DropdownWrapper isOpen={isOpen} onClose={() => setIsOpen(false)} className="w-80 p-4">
                <div className="flex items-center justify-between pb-2 border-b border-zinc-100 mb-3">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Kelola Filter</span>
                    {activeCount > 0 && (
                        <button
                            onClick={handleResetAll}
                            className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                            RESET SEMUA
                        </button>
                    )}
                </div>

                <div className="space-y-4">
                    {normalizedGroups.map((group) => {
                        const groupValue = group.currentValue ?? "all";
                        const groupActive = groupValue !== "all";

                        return (
                            <div key={group.key || group.title} className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">
                                        {group.title || "Filter"}
                                    </span>
                                    {groupActive && (
                                        <button
                                            onClick={() => group.onValueChange?.("all")}
                                            className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                                        >
                                            RESET
                                        </button>
                                    )}
                                </div>
                                <div className="space-y-1">
                                    {group.options.map((opt) => (
                                        <button
                                            key={`${group.key || group.title}-${opt.v}`}
                                            onClick={() => {
                                                group.onValueChange?.(opt.v);
                                                if (!group.keepOpenOnSelect) {
                                                    setIsOpen(false);
                                                }
                                            }}
                                            className={cn(
                                                "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors text-left",
                                                groupValue === opt.v
                                                    ? "bg-blue-50 text-blue-600 font-semibold shadow-sm"
                                                    : "text-zinc-600 hover:bg-zinc-50"
                                            )}
                                        >
                                            <span>{opt.l}</span>
                                            {groupValue === opt.v && <Check size={14} />}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </DropdownWrapper>
        </div>
    );
};

const AdminToolbar = ({
    searchTerm, onSearchChange, searchPlaceholder = "Cari data...",
    filterOptions = [], filterTitle = "Filter", currentFilter, onFilterChange, filterLabel,
    filterGroups = [],
    sortOptions = [], currentSort, onSortChange,
    loading = false, isTrashMode = false, setIsTrashMode, isSuperAdmin = false, children,
}) => {
    const [isSortOpen, setIsSortOpen] = useState(false);

    return (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <div className="flex flex-row flex-wrap items-center gap-2 sm:contents">
                {children}

                {sortOptions.length > 0 && (
                    <div className="relative">
                        <ToolbarButton
                            onClick={() => setIsSortOpen(!isSortOpen)}
                            active={isSortOpen}
                            icon={SortAsc}
                            label={sortOptions.find((o) => o.v === currentSort)?.l || "Urutkan"}
                            showLabelOnMobile
                        >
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

                {filterGroups.length > 0 ? (
                    <GroupedFiltersDropdown groups={filterGroups} loading={loading} />
                ) : filterOptions.length > 0 && (
                    <AdminToolbarFilter
                        options={filterOptions}
                        title={filterTitle}
                        currentValue={currentFilter}
                        onValueChange={onFilterChange}
                        label={filterLabel}
                    />
                )}
            </div>

            <div className="relative w-full sm:min-w-[200px] sm:flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                <input type="text" value={searchTerm} onChange={(e) => onSearchChange(e.target.value)} placeholder={searchPlaceholder} autoComplete="off" className="w-full pl-11 pr-10 py-2.5 bg-white border border-zinc-200 rounded-xl shadow-sm text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-400 transition-all" />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {searchTerm ? <button onClick={() => onSearchChange("")} className="p-1 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 cursor-pointer"><X size={14} /></button> : (loading && <div className="w-4 h-4 border-2 border-zinc-200 border-t-blue-500 rounded-full animate-spin" />)}
                </div>
            </div>
        </div>
    );
};

AdminToolbar.Filter = AdminToolbarFilter;

export default AdminToolbar;
