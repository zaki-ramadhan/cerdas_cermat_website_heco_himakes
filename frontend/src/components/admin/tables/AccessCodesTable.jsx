import React from 'react';
import { Edit2, Trash2, ClipboardList, Zap, Send } from "lucide-react";
import { cn } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Tooltip, Badge } from "@/components/ui";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";

const AccessCodesTable = ({
    data = [],
    isBulkMode,
    selectedIds,
    onSelect,
    onSelectAll,
    onEdit,
    onDelete,
    onCopy,
    onSend,
    onToggleActive,
    currentPage,
    itemsPerPage
}) => {
    const isAllSelected = data.length > 0 && data.every(item => selectedIds.includes(item.id));
    const stopProp = (e) => e.stopPropagation();

    return (
        <table className="w-full border-collapse">
            <thead>
                <tr className="text-xs border-b border-zinc-100">
                    {isBulkMode && (
                        <th className="w-14 pl-4 pr-2 py-4 text-center">
                            <div className="flex items-center justify-center">
                                <input
                                    type="checkbox"
                                    checked={isAllSelected}
                                    onChange={() => onSelectAll(data.map(d => d.id), !isAllSelected)}
                                    className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
                                />
                            </div>
                        </th>
                    )}
                    <th className="px-2 py-4 w-12 text-center text-zinc-400 font-bold text-sm">No</th>
                    <th className="px-6 py-4 min-w-[220px] font-semibold text-zinc-500 text-left">Kode Akses</th>
                    <th className="px-6 py-4 w-[120px] font-semibold text-zinc-500 text-center">Durasi</th>
                    <th className="px-6 py-4 w-[180px] font-semibold text-zinc-500 text-center">Berakhir Pada</th>
                    <th className="px-6 py-4 w-[150px] font-semibold text-zinc-500 text-center group cursor-help">
                        <Tooltip content="Status berdasarkan masa berlaku & kuota penggunaan" side="top">
                            <span className="border-b border-dashed border-zinc-400">Validitas</span>
                        </Tooltip>
                    </th>
                    <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Penggunaan</th>
                    <th className="px-6 py-4 w-[120px] text-center font-semibold text-zinc-500">Aksi</th>
                </tr>
            </thead>
            <tbody>
                {data.map((item, index) => {
                    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
                    const isSelected = selectedIds.includes(item.id);
                    const handleRowClick = () => isBulkMode && onSelect(item.id);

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
                            {isBulkMode && (
                                <td className="w-14 pl-4 pr-2 py-4 text-center">
                                    <input type="checkbox" checked={isSelected} readOnly className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer" />
                                </td>
                            )}
                            <td className="px-2 py-4 text-center text-sm text-zinc-400 font-bold w-12">{rowNumber}</td>
                            <td className="px-6 py-4 text-sm">
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onCopy(item.code, "Kode Akses");
                                        }}
                                        className="group flex items-center gap-2 font-mono text-sm font-semibold text-zinc-700 transition-colors text-left cursor-pointer"
                                    >
                                        {item.code}
                                        <ClipboardList size={14} className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                    </button>
                                    {item.is_active && (
                                        <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-[9px] px-1.5 py-0 h-4 font-semibold tracking-wide flex items-center gap-1 shrink-0">
                                            <Zap size={8} fill="currentColor" /> AUTO-SEND
                                        </Badge>
                                    )}
                                </div>
                            </td>
                            <td className="px-6 py-4 text-center">
                                <span className="text-xs font-semibold text-zinc-600">{item.duration} Menit</span>
                            </td>
                            <td className="px-6 py-4 text-center text-xs text-zinc-500 font-medium">
                                <EmptyStateWrapper>
                                    {item.expires_at ? new Date(item.expires_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : null}
                                </EmptyStateWrapper>
                            </td>
                            <td className="px-6 py-4">
                                <div className="flex justify-center">
                                    <StatusBadge
                                        type="access-codes"
                                        usage={item.usage_count}
                                        limit={item.usage_limit}
                                        isActive={item.is_active ?? true}
                                        expiresAt={item.expires_at}
                                    />
                                </div>
                            </td>
                            <td className="px-6 py-4 text-center font-semibold text-xs text-zinc-900">
                                {item.usage_count}/{item.usage_limit || "∞"}
                            </td>
                            <td className="px-6 py-4 text-center" onClick={stopProp}>
                                <div className="flex justify-center gap-1.5">
                                    <button
                                        onClick={() => onToggleActive(item.id)}
                                        className={cn(
                                            "p-2 border rounded-lg transition-all active:scale-95 cursor-pointer",
                                            item.is_active ? "bg-amber-500 border-amber-600 text-white shadow-sm" : "bg-white border-zinc-200 text-zinc-400 hover:bg-zinc-50",
                                        )}
                                    >
                                        <Zap size={16} fill={item.is_active ? "currentColor" : "none"} />
                                    </button>
                                    <button
                                        onClick={() => onSend?.(item)}
                                        className="p-2 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-lg transition-all hover:bg-emerald-100 active:scale-95 cursor-pointer"
                                    >
                                        <Send size={16} />
                                    </button>
                                    <button onClick={() => onEdit(item)} className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg transition-all hover:bg-blue-100 active:scale-95 cursor-pointer">
                                        <Edit2 size={16} />
                                    </button>
                                    <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg transition-all hover:bg-red-100 active:scale-95 cursor-pointer">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
};

export default AccessCodesTable;
