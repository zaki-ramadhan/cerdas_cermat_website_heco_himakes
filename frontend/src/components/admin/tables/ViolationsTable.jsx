import React from 'react';
import { Eye, Trash2, Image } from "lucide-react";
import { cn, maskEmail } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Tooltip } from "@/components/ui";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";

const ViolationsTable = ({
    data = [],
    isBulkMode,
    selectedIds,
    onSelect,
    onSelectAll,
    onDetail,
    onDelete,
    violationViewMode,
    setPreviewMedia,
    currentPage,
    itemsPerPage
}) => {
    const isAllSelected = data.length > 0 && data.every(item => selectedIds.includes(item.id));
    const stopProp = (e) => e.stopPropagation();

    const renderHeader = () => {
        const commonHeaders = (
            <>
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
                <th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Nama Peserta</th>
                <th className="px-4 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Email</th>
            </>
        );

        if (violationViewMode === "summary") {
            return (
                <tr className="text-xs border-b border-zinc-100">
                    {commonHeaders}
                    <th className="px-4 py-4 w-[150px] font-semibold text-center text-zinc-500">Total Pelanggaran</th>
                    <th className="px-4 py-4 w-[120px] font-semibold text-center text-zinc-500">Status Sesi</th>
                    <th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Waktu Terakhir</th>
                    <th className="px-4 py-4 w-[100px] text-center font-semibold text-zinc-500">Aksi</th>
                </tr>
            );
        }

        return (
            <tr className="text-xs border-b border-zinc-100">
                {commonHeaders}
                <th className="px-4 py-4 w-[150px] font-semibold text-zinc-500 text-center">Jenis</th>
                <th className="px-4 py-4 w-[120px] font-semibold text-zinc-500 text-center">Waktu</th>
                <th className="px-4 py-4 w-[80px] font-semibold text-center text-zinc-500">Bukti</th>
                <th className="px-4 py-4 w-[100px] text-center font-semibold text-zinc-500">Aksi</th>
            </tr>
        );
    };

    return (
        <table className="w-full border-collapse">
            <thead>{renderHeader()}</thead>
            <tbody>
                {data.map((item, index) => {
                    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
                    const isSelected = selectedIds.includes(item.id);
                    const handleRowClick = () => isBulkMode && onSelect(item.id);

                    if (violationViewMode === "summary") {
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
                                <td className="px-4 py-4">
                                    <div className="flex items-center gap-2">
                                        <EmptyStateWrapper className="font-normal text-zinc-900 text-sm truncate max-w-[180px]">
                                            {item.name || item.user?.name}
                                        </EmptyStateWrapper>
                                        <StatusBadge type="violation-indicator" status={item.status === "cheated" ? "cheated" : "violation"} />
                                    </div>
                                </td>
                                <td className="px-4 py-4">
                                    <Tooltip content={item.email || item.user?.email} side="top">
                                        <span className="text-xs text-zinc-500 truncate max-w-[200px] cursor-help border-b border-dotted border-zinc-300">
                                            {maskEmail(item.email || item.user?.email)}
                                        </span>
                                    </Tooltip>
                                </td>
                                <td className="px-4 py-4 text-center">
                                    <span className={cn("font-semibold text-sm", (item.violations_count || 0) >= 5 ? "text-red-600 font-bold" : "text-zinc-900")}>
                                        {item.violations_count || 0}
                                    </span>
                                </td>
                                <td className="px-4 py-4 text-center">
                                    <div className="flex justify-center">
                                        <StatusBadge type="participants" status={item.status} />
                                    </div>
                                </td>
                                <td className="px-4 py-4 text-xs font-medium text-zinc-500">
                                    <EmptyStateWrapper>
                                        {item.last_violation || item.updated_at ? new Date(item.last_violation || item.updated_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : null}
                                    </EmptyStateWrapper>
                                </td>
                                <td className="px-4 py-4 text-center" onClick={stopProp}>
                                    <div className="flex justify-center gap-1.5">
                                        <button onClick={() => onDetail?.(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg transition-all hover:bg-zinc-50 active:scale-95 cursor-pointer">
                                            <Eye size={16} />
                                        </button>
                                        {onDelete && (
                                            <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg transition-all hover:bg-red-100 active:scale-95 cursor-pointer">
                                                <Trash2 size={16} />
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        );
                    }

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
                            <td className="px-4 py-4">
                                <p className="font-normal text-zinc-900 text-sm truncate max-w-[180px]">{item.name || item.attempt?.user?.name || "Unknown"}</p>
                            </td>
                            <td className="px-4 py-4">
                                <Tooltip content={item.email || item.attempt?.user?.email} side="top">
                                    <span className="text-sm text-zinc-500 truncate max-w-[200px] cursor-help border-b border-dotted border-zinc-300">
                                        {maskEmail(item.email || item.attempt?.user?.email)}
                                    </span>
                                </Tooltip>
                            </td>
                            <td className="px-4 py-4">
                                <div className="flex justify-center">
                                    <StatusBadge type="violations" status={item.event_type} />
                                </div>
                            </td>
                            <td className="px-4 py-4 text-sm text-zinc-500 text-center">{new Date(item.created_at).toLocaleTimeString()}</td>
                            <td className="px-4 py-4 text-center">
                                <EmptyStateWrapper>
                                    {item.media_url ? (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setPreviewMedia({ url: item.media_url, type: item.media_type });
                                            }}
                                            className="flex items-center justify-center w-full group enabled:cursor-pointer"
                                        >
                                            <div className="p-1.5 bg-blue-50 enabled:hover:bg-blue-100 border border-blue-200 rounded-md transition-colors text-blue-600">
                                                <Image size={16} />
                                            </div>
                                        </button>
                                    ) : null}
                                </EmptyStateWrapper>
                            </td>
                            <td className="px-4 py-4 text-center" onClick={stopProp}>
                                <div className="flex justify-center gap-1.5">
                                    <button onClick={() => onDetail?.(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg transition-all hover:bg-zinc-50 active:scale-95 cursor-pointer">
                                        <Eye size={16} />
                                    </button>
                                    {onDelete && (
                                        <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg transition-all hover:bg-red-100 active:scale-95 cursor-pointer">
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
};

export default ViolationsTable;
