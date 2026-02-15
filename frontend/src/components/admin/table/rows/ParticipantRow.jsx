import React from "react";
import { ClipboardList } from "lucide-react";
import { maskEmail, cn } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import ActionsCell from "../components/ActionsCell";

const ParticipantRow = ({ item, index, currentPage, itemsPerPage, isBulkMode, isSelected, onSelect, onCopy, onDetail, onDelete }) => {
    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
    const stopProp = (e) => e.stopPropagation();

    const latestAttempt = item.latest_exam_attempt;
    const violationsCount = latestAttempt?.violations_count || item.violations_count || 0;
    const isInProgress = latestAttempt?.status === "in_progress";

    return (
        <tr
            onClick={() => isBulkMode && onSelect(item.id)}
            className={cn(
                "transition-colors group text-zinc-700 border-b border-zinc-50",
                isBulkMode && "cursor-pointer",
                isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50"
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
                        <p className="font-semibold text-zinc-900 leading-tight text-sm truncate max-w-[180px]">
                            {item.name || item.user?.name || "-"}
                        </p>
                        {latestAttempt?.status === "cheated" ? (
                            <StatusBadge type="violation-indicator" status="cheated" />
                        ) : (
                            violationsCount > 0 && <StatusBadge type="violation-indicator" status="violation" />
                        )}
                    </div>
                </div>
            </td>
            
            <td className="px-6 py-4 text-xs text-zinc-500 truncate max-w-48">
                {maskEmail(item.email || item.user?.email)}
            </td>
            
            <td className="px-6 py-4 text-center">
                <div className="flex justify-center">
                    {latestAttempt?.access_code ? (
                        <button
                            onClick={(e) => {
                                stopProp(e);
                                onCopy?.(latestAttempt.access_code.code, "Kode");
                            }}
                            className="group relative flex items-center gap-2 font-mono text-[11px] text-zinc-500 bg-zinc-100 px-2 py-1 rounded border border-zinc-200 transition-all enabled:cursor-pointer"
                        >
                            {latestAttempt.access_code.code}
                            <ClipboardList size={14} className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                        </button>
                    ) : "-"}
                </div>
            </td>
            
            <td className="px-6 py-4">
                <div className="flex justify-center">
                    <StatusBadge type="participants" status={latestAttempt?.status} />
                </div>
            </td>
            
            <td className="px-6 py-4 text-center">
                <span className={cn("text-xs font-semibold", violationsCount > 0 ? "text-red-600" : "text-zinc-400")}>
                    {violationsCount}
                </span>
            </td>
            
            <td className="px-6 py-4 text-zinc-900 font-semibold text-xs text-center">
                {latestAttempt?.score || 0} Poin
            </td>
            
            <td className="px-6 py-4 text-xs text-zinc-500 font-medium">
                {latestAttempt?.submitted_at
                    ? new Date(latestAttempt.submitted_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })
                    : "-"}
            </td>
            
            <ActionsCell
                item={item}
                onDetail={onDetail}
                onDelete={onDelete}
                deleteDisabled={isInProgress}
                deleteTitle={isInProgress ? "Peserta sedang mengerjakan ujian" : "Hapus peserta"}
            />
        </tr>
    );
};

export default ParticipantRow;
