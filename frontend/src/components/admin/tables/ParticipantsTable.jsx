import React from 'react';
import { Eye, Trash2, ClipboardList } from "lucide-react";
import { Tooltip } from "@/components/ui";
import { cn, maskEmail, formatDateTime } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";
import TableTh from "@/components/admin/TableTh";
import TableTd from "@/components/admin/TableTd";
import TableActions from "@/components/admin/TableActions";
import TableSkeleton from "@/components/admin/TableSkeleton";

const ParticipantsTable = ({
    data = [],
    isLoading = false,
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
    const columnCount = (isBulkMode ? 1 : 0) + 6;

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
                                    onChange={() => onSelectAll(data.map(d => d.id), !isAllSelected)}
                                    className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
                                />
                            </div>
                        </TableTh>
                    )}
                    <TableTh width="48px" className="px-2 text-zinc-400 font-bold">No</TableTh>
                    <TableTh align="left" minWidth="250px">Nama Peserta</TableTh>
                    <TableTh align="left" minWidth="250px">Email</TableTh>
                    <TableTh width="150px" tooltip="Status verifikasi via email">Status Akun</TableTh>
                    <TableTh width="200px">Waktu Daftar</TableTh>
                    <TableTh width="120px">Aksi</TableTh>
                </tr>
            </thead>
            <tbody>
                {isLoading && data.length === 0 ? (
                    <TableSkeleton rows={itemsPerPage || 10} cols={columnCount} />
                ) : (
                    data.map((item, index) => {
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
                                    <div className="flex items-center gap-2">
                                        <EmptyStateWrapper className="font-normal text-zinc-900 leading-tight text-sm truncate max-w-[220px]">
                                            {item.name}
                                        </EmptyStateWrapper>
                                        {(item.latest_exam_attempt?.violations_count > 0 || item.latest_exam_attempt?.status === "cheated") && (
                                            <StatusBadge type="violation-indicator" />
                                        )}
                                    </div>
                                </TableTd>

                                <TableTd>
                                    <Tooltip content={item.email} side="top">
                                        <span className="text-xs text-zinc-500 truncate max-w-64 cursor-help border-b border-dotted border-zinc-300 hover:text-zinc-900 transition-colors">
                                            {maskEmail(item.email)}
                                        </span>
                                    </Tooltip>
                                </TableTd>

                                <TableTd align="center">
                                    <StatusBadge type="participants" status={item.email_verified_at ? "verified" : "unverified"} />
                                </TableTd>

                                <TableTd align="center" className="text-xs text-zinc-500 font-medium">
                                    <EmptyStateWrapper>
                                        {formatDateTime(item.created_at)}
                                    </EmptyStateWrapper>
                                </TableTd>

                                <TableTd align="center">
                                    <TableActions>
                                        <TableActions.Detail onClick={() => onDetail?.(item)} />
                                        {onDelete && (
                                            <TableActions.Delete 
                                                onClick={() => onDelete(item.id)}
                                                disabled={item.latest_exam_attempt?.status === "in_progress"}
                                                title={item.latest_exam_attempt?.status === "in_progress" ? "Peserta sedang mengerjakan ujian" : "Hapus peserta"}
                                            />
                                        )}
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

export default ParticipantsTable;
