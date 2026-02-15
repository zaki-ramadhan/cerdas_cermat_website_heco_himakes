import React from 'react';
import { Eye, Trash2, ClipboardList } from "lucide-react";
import { Tooltip } from "@/components/ui";
import { cn, maskEmail } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";

const ParticipantsTable = ({
    data = [],
    isBulkMode,
    selectedIds,
    onSelect,
    onSelectAll,
    onDetail,
    onDelete,
    onCopy,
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
                    <th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Peserta</th>
                    <th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 min-w-[150px] font-semibold text-zinc-500 text-center">Kode Akses</th>
                    <th className="px-6 py-4 min-w-[150px] font-semibold text-zinc-500 text-center">Status</th>
                    <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Pelanggaran</th>
                    <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Skor</th>
                    <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Waktu Selesai</th>
                    <th className="px-6 py-4 w-[140px] text-center font-semibold text-zinc-500">Aksi</th>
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
                                    <input
                                        type="checkbox"
                                        checked={isSelected}
                                        readOnly
                                        className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
                                    />
                                </td>
                            )}
                            <td className="px-2 py-4 text-center text-sm text-zinc-400 font-bold w-12">{rowNumber}</td>
                            <td className="px-6 py-4">
                                <div className="flex flex-col">
                                    <div className="flex items-center gap-2">
                                        <EmptyStateWrapper className="font-normal text-zinc-900 leading-tight text-sm truncate max-w-[180px]">
                                            {item.name || item.user?.name}
                                        </EmptyStateWrapper>
                                        {item.latest_exam_attempt?.status === "cheated" ? (
                                            <StatusBadge type="violation-indicator" status="cheated" />
                                        ) : (
                                            (item.latest_exam_attempt?.violations_count > 0 || item.violations_count > 0) && (
                                                <StatusBadge type="violation-indicator" status="violation" />
                                            )
                                        )}
                                    </div>
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                <Tooltip content={item.email || item.user?.email} side="top">
                                    <span className="text-xs text-zinc-500 truncate max-w-48 cursor-help border-b border-dotted border-zinc-300 hover:text-zinc-900 transition-colors">
                                        {maskEmail(item.email || item.user?.email)}
                                    </span>
                                </Tooltip>
                            </td>
                            <td className="px-6 py-4 text-center">
                                <div className="flex justify-center">
                                    <EmptyStateWrapper>
                                        {item.latest_exam_attempt?.access_code ? (
                                            <button
                                                onClick={(e) => {
                                                    stopProp(e);
                                                    onCopy?.(item.latest_exam_attempt.access_code.code, "Kode");
                                                }}
                                                className="group relative flex items-center gap-2 font-mono text-[11px] text-zinc-500 bg-zinc-100 px-2 py-1 rounded border border-zinc-200 transition-all enabled:cursor-pointer"
                                            >
                                                {item.latest_exam_attempt.access_code.code}
                                                <ClipboardList size={14} className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                            </button>
                                        ) : null}
                                    </EmptyStateWrapper>
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                <div className="flex justify-center">
                                    <StatusBadge type="participants" status={item.latest_exam_attempt?.status} />
                                </div>
                            </td>
                            <td className="px-6 py-4 text-center">
                                <span className={cn(
                                    "text-xs font-semibold",
                                    (item.latest_exam_attempt?.violations_count || item.violations_count || 0) > 0 ? "text-red-600" : "text-zinc-400"
                                )}>
                                    {item.latest_exam_attempt?.violations_count || item.violations_count || 0}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-zinc-900 font-semibold text-xs text-center">
                                {item.latest_exam_attempt?.score || 0} P
                            </td>
                            <td className="px-6 py-4 text-xs text-zinc-500 font-medium">
                                <EmptyStateWrapper>
                                    {item.latest_exam_attempt?.submitted_at
                                        ? new Date(item.latest_exam_attempt.submitted_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })
                                        : null}
                                </EmptyStateWrapper>
                            </td>
                            <td className="px-6 py-4 text-center" onClick={stopProp}>
                                <div className="flex justify-center gap-1.5">
                                    <button
                                        onClick={() => onDetail?.(item)}
                                        className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg transition-all enabled:hover:text-zinc-900 enabled:hover:bg-zinc-50 enabled:active:scale-95 cursor-pointer"
                                    >
                                        <Eye size={16} />
                                    </button>
                                    {onDelete && (
                                        <button
                                            onClick={() => onDelete(item.id)}
                                            disabled={item.latest_exam_attempt?.status === "in_progress"}
                                            title={item.latest_exam_attempt?.status === "in_progress" ? "Peserta sedang mengerjakan ujian" : "Hapus peserta"}
                                            className={cn(
                                                "p-2 border rounded-lg transition-all enabled:active:scale-95",
                                                item.latest_exam_attempt?.status === "in_progress"
                                                    ? "bg-zinc-100 border-zinc-200 text-zinc-300 cursor-not-allowed"
                                                    : "bg-red-50 border-red-100 text-red-600 enabled:hover:bg-red-100 cursor-pointer",
                                            )}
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

export default ParticipantsTable;
