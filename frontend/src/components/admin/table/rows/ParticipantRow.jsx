import React from "react";
import { ClipboardList } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import ParticipantBaseRow from "@/components/admin/tables/shared/ParticipantBaseRow";
import { cn, formatDateTime } from "@/utils/utils";

const ParticipantRow = ({ item, onCopy, ...props }) => {
    const latestAttempt = item.latest_exam_attempt;
    const violationsCount = latestAttempt?.violations_count || item.violations_count || 0;

    const extraColumns = [
        () => (
            latestAttempt?.access_code ? (
                <button
                    onClick={(event) => {
                        event.stopPropagation();
                        onCopy?.(latestAttempt.access_code.code, "Kode");
                    }}
                    className="group relative flex items-center gap-2 font-mono text-[11px] text-zinc-500 bg-zinc-100 px-2 py-1 rounded border border-zinc-200 transition-all enabled:cursor-pointer"
                >
                    {latestAttempt.access_code.code}
                    <ClipboardList size={14} className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                </button>
            ) : "-"
        ),
        () => <StatusBadge type="participants" status={latestAttempt?.status} />,
        () => (
            <span className={cn("text-xs font-semibold", violationsCount > 0 ? "text-red-600" : "text-zinc-400")}>
                {violationsCount}
            </span>
        ),
        () => <span className="text-xs font-semibold text-zinc-900">{latestAttempt?.score || 0} Poin</span>,
        () => <span className="text-xs text-zinc-500 font-medium">{formatDateTime(latestAttempt?.submitted_at)}</span>,
    ];

    return (
        <ParticipantBaseRow
            item={item}
            {...props}
            extraColumns={extraColumns}
        />
    );
};

export default ParticipantRow;
