import React from 'react';
import { ClipboardList } from "lucide-react";
import { cn, maskEmail, formatDateTime, copyToClipboard } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Tooltip } from "@/components/ui";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";
import TableTd from "@/components/admin/TableTd";
import TableActions from "@/components/admin/TableActions";

const ParticipantBaseRow = ({
    item,
    index,
    currentPage,
    itemsPerPage,
    isBulkMode = false,
    isSelected = false,
    onSelect,
    onDetail,
    onDelete,
    onRestore,
    isTrashMode = false,
    type = 'participants',
    extraColumns = [],
    setPreviewMedia,
}) => {
    const handleRowClick = () => isBulkMode && onSelect && onSelect(item.id);
    const email = item.email || item.user?.email || item.attempt?.user?.email;
    const name = item.name || item.user?.name || item.attempt?.user?.name || "Unknown";

    return (
        <tr
            onClick={handleRowClick}
            className={cn(
                "transition-colors group text-zinc-700 border-b border-zinc-50 hover:bg-zinc-50/50",
                isBulkMode && "cursor-pointer",
                isSelected ? "bg-blue-50/60" : "",
            )}
        >
            <TableTd.Checkbox
                id={item.id}
                isSelected={isSelected}
                isBulkMode={isBulkMode}
                onSelect={onSelect}
            />

            <TableTd.Number
                index={index}
                currentPage={currentPage}
                itemsPerPage={itemsPerPage}
            />

            <TableTd>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        copyToClipboard(name, "Nama Peserta");
                    }}
                    className="group flex items-center gap-1.5 font-semibold text-zinc-900 text-sm hover:text-blue-600 transition-colors cursor-pointer active:scale-95 origin-left"
                >
                    <span className="truncate max-w-[180px]">{name}</span>
                    <ClipboardList size={12} className="text-zinc-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                </button>
            </TableTd>

            <TableTd>
                <Tooltip content={email} side="top">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            copyToClipboard(email, "Email Peserta");
                        }}
                        className="group flex items-center gap-1.5 text-zinc-500 text-xs hover:text-blue-500 transition-colors cursor-pointer active:scale-95 origin-left"
                    >
                        <span className="truncate max-w-[200px]">{maskEmail(email)}</span>
                        <ClipboardList size={10} className="text-zinc-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                    </button>
                </Tooltip>
            </TableTd>

            {/* Render Extra Columns based on type or prop */}
            {extraColumns.map((colFn, i) => (
                <TableTd key={i} align="center">
                    {colFn(item)}
                </TableTd>
            ))}

            <TableTd align="center">
                <TableActions>
                    {isTrashMode ? (
                        onRestore && <TableActions.Restore onClick={() => onRestore(item.id)} />
                    ) : (
                        <>
                            {onDetail && <TableActions.Detail onClick={() => onDetail(item)} />}
                            {onDelete && (
                                <TableActions.Delete 
                                    onClick={() => onDelete(item.id)} 
                                    disabled={item.latest_exam_attempt?.status === 'in_progress'}
                                    title={item.latest_exam_attempt?.status === 'in_progress' ? "Peserta sedang mengerjakan ujian" : "Hapus"}
                                />
                            )}
                        </>
                    )}
                </TableActions>
            </TableTd>
        </tr>
    );
};

export default ParticipantBaseRow;
