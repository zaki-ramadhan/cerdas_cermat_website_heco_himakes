import React from "react";
import { StatusBadge } from "@/components/StatusBadge";
import ParticipantBaseRow from "@/components/admin/tables/shared/ParticipantBaseRow";
import TableActions from "@/components/admin/TableActions";
import { cn, formatDateTime } from "@/utils/utils";

const ViolationRow = ({ item, viewMode, setPreviewMedia, ...props }) => {
    const summaryColumns = [
        () => (
            <span className={cn("font-semibold text-sm", (item.violations_count || 0) >= 5 ? "text-red-600 font-bold" : "text-zinc-900")}>
                {item.violations_count || 0}
            </span>
        ),
        () => <StatusBadge type="participants" status={item.status} />,
        () => <span className="text-xs font-medium text-zinc-500">{formatDateTime(item.last_violation || item.updated_at)}</span>,
    ];

    const detailColumns = [
        () => <StatusBadge type="violations" status={item.event_type} />,
        () => <span className="text-xs font-medium text-zinc-500">{formatDateTime(item.created_at)}</span>,
        () => item.media_url ? (
            <TableActions.Image
                onClick={(event) => {
                    event.stopPropagation();
                    setPreviewMedia?.({ url: item.media_url, type: item.media_type });
                }}
                title="Lihat Bukti"
            />
        ) : null,
    ];

    return (
        <ParticipantBaseRow
            item={item}
            {...props}
            extraColumns={viewMode === "summary" ? summaryColumns : detailColumns}
        />
    );
};

export default ViolationRow;
