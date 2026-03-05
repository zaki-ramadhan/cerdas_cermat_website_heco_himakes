import React from 'react';
import { ClipboardList, Zap } from "lucide-react";
import { cn, formatDateTime, copyToClipboard } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge, Tooltip } from "@/components/ui";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";
import TableTh from "@/components/admin/TableTh";
import TableTd from "@/components/admin/TableTd";
import TableActions from "@/components/admin/TableActions";
import TableSkeleton from "@/components/admin/TableSkeleton";

const AccessCodesTable = ({
    data = [],
    isLoading = false,
    isBulkMode,
    selectedIds = [],
    onSelect,
    onSelectAll,
    onEdit,
    onDelete,
    onSend,
    onToggleActive,
    currentPage,
    itemsPerPage
}) => {
    const isAllSelected = data.length > 0 && data.every(item => selectedIds.includes(item.id));
    const columnCount = (isBulkMode ? 1 : 0) + 7;

    return (
        <table className="w-full border-collapse">
            <thead>
                <tr className="border-b border-zinc-100">
                    {isBulkMode && (
                        <TableTh isBulkColumn>
                            <div className="flex items-center justify-center">
                                <input
                                    type="checkbox"
                                    checked={isAllSelected}
                                    onChange={(e) => onSelectAll?.(null, e.target.checked)}
                                    className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
                                />
                            </div>
                        </TableTh>
                    )}
                    <TableTh width="60px">No</TableTh>
                    <TableTh align="left" minWidth="220px">Kode Akses</TableTh>
                    <TableTh width="120px">Durasi</TableTh>
                    <TableTh width="180px">Berakhir Pada</TableTh>
                    <TableTh width="150px" tooltip="Status berdasarkan masa berlaku & kuota penggunaan">Validitas</TableTh>
                    <TableTh width="120px">Penggunaan</TableTh>
                    <TableTh width="120px">Aksi</TableTh>
                </tr>
            </thead>
            <tbody>
                {isLoading && data.length === 0 ? (
                    <TableSkeleton rows={itemsPerPage || 10} cols={columnCount} />
                ) : (
                    data.map((item, index) => {
                        const isSelected = selectedIds.includes(item.id);
                        const handleRowClick = () => isBulkMode && onSelect?.(item.id);

                        const isExpired = item.expires_at && new Date(item.expires_at) <= new Date();
                        const isFull = item.usage_limit > 0 && item.usage_count >= item.usage_limit;
                        const isUsable = !isExpired && !isFull;
                        
                        const canToggle = item.is_active || isUsable;

                        return (
                            <tr
                                key={item.id}
                                onClick={handleRowClick}
                                className={cn(
                                    "transition-colors group text-zinc-700 border-b border-zinc-50",
                                    isBulkMode && "cursor-pointer",
                                    isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50",
                                )}
                            >
                                <TableTd.Checkbox 
                                    id={item.id} 
                                    isSelected={isSelected} 
                                    isBulkMode={isBulkMode} 
                                    onSelect={() => onSelect?.(item.id)} 
                                />
                                
                                <TableTd.Number 
                                    index={index} 
                                    currentPage={currentPage} 
                                    itemsPerPage={itemsPerPage} 
                                />

                                <TableTd>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                copyToClipboard(item.code, "Kode Akses");
                                            }}
                                            className="group flex items-center gap-2 font-mono text-sm font-semibold text-zinc-700 transition-all text-left cursor-pointer active:bg-blue-50 active:text-blue-700 rounded-md px-1 -ml-1 active:scale-95"
                                        >
                                            {item.code}
                                            <ClipboardList size={14} className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                        </button>
                                        {item.is_active && (
                                            <Badge className={cn(
                                                "text-[9px] px-1.5 py-0 h-4 font-semibold tracking-wide flex items-center gap-1 shrink-0 border",
                                                isUsable ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-zinc-100 text-zinc-400 border-zinc-200"
                                            )}>
                                                <Zap size={8} fill="currentColor" /> {isUsable ? "AUTO-SEND" : "AUTO-SEND (INVALID)"}
                                            </Badge>
                                        )}
                                    </div>
                                </TableTd>

                                <TableTd align="center">
                                    <span className="text-xs font-semibold text-zinc-600">{item.duration} Menit</span>
                                </TableTd>

                                <TableTd align="center" className="text-xs text-zinc-500 font-medium">
                                    <EmptyStateWrapper>
                                        {formatDateTime(item.expires_at)}
                                    </EmptyStateWrapper>
                                </TableTd>

                                <TableTd align="center">
                                    <StatusBadge
                                        type="access-codes"
                                        usage={item.usage_count}
                                        limit={item.usage_limit}
                                        isActive={item.is_active}
                                        expiresAt={item.expires_at}
                                    />
                                </TableTd>

                                <TableTd align="center" className="font-semibold text-xs text-zinc-900">
                                    {item.usage_count}/{item.usage_limit || "∞"}
                                </TableTd>

                                <TableTd align="center">
                                    <TableActions>
                                        <Tooltip 
                                            content={!canToggle ? "Perbarui kuota/masa berlaku untuk mengaktifkan" : (item.is_active ? "Matikan Pengiriman Otomatis" : "Jadikan Kode Pengiriman Otomatis")} 
                                            side="top"
                                        >
                                            <div className={cn(!canToggle && "cursor-not-allowed")}>
                                                <TableActions.Toggle 
                                                    isActive={item.is_active} 
                                                    onClick={() => canToggle && onToggleActive?.(item.id)}
                                                    disabled={!canToggle}
                                                    className={cn(!canToggle && "opacity-40 grayscale pointer-events-none")}
                                                />
                                            </div>
                                        </Tooltip>
                                        <Tooltip content="Kirim Kode Secara Manual ke Peserta" side="top">
                                            <TableActions.Send 
                                                onClick={() => onSend?.(item)} 
                                            />
                                        </Tooltip>
                                        <TableActions.Edit 
                                            onClick={() => onEdit?.(item)} 
                                        />
                                        <TableActions.Delete 
                                            onClick={() => onDelete?.(item.id)} 
                                        />
                                    </TableActions>
                                </TableTd>
                            </tr>
                        );
                    })
                )}
            </tbody>
        </table>
    );
};

export default AccessCodesTable;
