import React from 'react';
import { Eye, Trash2, Trophy, Medal, Award } from "lucide-react";
import { cn, maskEmail } from "@/utils/utils";
import { Tooltip } from "@/components/ui";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";

const ResultsTable = ({
    data = [],
    isBulkMode,
    selectedIds,
    onSelect,
    onSelectAll,
    onDetail,
    onDelete,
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
                    <th className="px-2 py-4 w-12 text-center text-zinc-400 font-semibold">Rank</th>
                    <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Nama Peserta</th>
                    <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">Skor</th>
                    <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Benar/Total</th>
                    <th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">Durasi</th>
                    <th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">Pelanggaran</th>
                    <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Waktu Selesai</th>
                    <th className="px-6 py-4 w-[100px] text-center font-semibold text-zinc-500">Aksi</th>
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
                                "hover:bg-zinc-50/50 text-zinc-700 border-b border-zinc-100 transition-colors",
                                isBulkMode && "cursor-pointer",
                                isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50",
                            )}
                        >
                            {isBulkMode && (
                                <td className="w-14 pl-4 pr-2 py-4 text-center">
                                    <input
                                        type="checkbox"
                                        checked={isSelected}
                                        readOnly
                                        className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
                                    />
                                </td>
                            )}
                            <td className="px-2 py-4 text-center text-sm text-zinc-400 font-bold w-12">{rowNumber}</td>
                            <td className="px-2 py-4 text-center">
                                <span className={cn(
                                    "inline-flex items-center justify-center gap-1 min-w-[28px] h-7 px-2 rounded-full text-xs font-black border",
                                    item.rank === 1 ? "bg-amber-100 text-amber-800 border-amber-200" :
                                    item.rank === 2 ? "bg-zinc-100 text-zinc-700 border-zinc-200" :
                                    item.rank === 3 ? "bg-orange-100 text-orange-800 border-orange-200" :
                                    "bg-white text-zinc-500 border-zinc-200",
                                )}>
                                    {item.rank === 1 && <Trophy size={12} className="text-amber-600" />}
                                    {item.rank === 2 && <Medal size={12} className="text-zinc-600" />}
                                    {item.rank === 3 && <Award size={12} className="text-orange-600" />}
                                    {item.rank}
                                </span>
                            </td>
                            <td className="px-6 py-4">
                                <EmptyStateWrapper className="font-normal text-zinc-900 text-sm truncate max-w-48">
                                    {item.user?.name}
                                </EmptyStateWrapper>
                            </td>
                            <td className="px-6 py-4">
                                <Tooltip content={item.user?.email} side="top">
                                    <span className="text-xs text-zinc-500 truncate max-w-48 cursor-help border-b border-dotted border-zinc-300 hover:text-zinc-900 transition-colors">
                                        {maskEmail(item.user?.email)}
                                    </span>
                                </Tooltip>
                            </td>
                            <td className="px-6 py-4 text-center text-sm font-semibold text-zinc-900">{item.score}</td>
                            <td className="px-6 py-4 text-center text-xs font-semibold text-zinc-600">{item.correct_count} / {item.total_questions}</td>
                            <td className="px-6 py-4 text-center text-xs font-semibold text-zinc-500">{item.duration_minutes}m</td>
                            <td className="px-6 py-4 text-center">
                                <span className={cn(
                                    "text-xs font-semibold",
                                    (item.violations_count || 0) > 0 ? "text-red-600" : "text-zinc-400"
                                )}>
                                    {item.violations_count || 0}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-xs text-zinc-500 font-medium">
                                <EmptyStateWrapper>
                                    {item.submitted_at ? new Date(item.submitted_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : null}
                                </EmptyStateWrapper>
                            </td>
                            <td className="px-6 py-4 text-center" onClick={stopProp}>
                                <div className="flex justify-center gap-1.5">
                                    {onDetail && (
                                        <button
                                            onClick={() => onDetail?.(item)}
                                            className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg transition-all hover:bg-zinc-50 active:scale-95 cursor-pointer"
                                        >
                                            <Eye size={16} />
                                        </button>
                                    )}
                                    {onDelete && (
                                        <button
                                            onClick={() => onDelete(item.id)}
                                            className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg transition-all hover:bg-red-100 active:scale-95 cursor-pointer"
                                        >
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

export default ResultsTable;
