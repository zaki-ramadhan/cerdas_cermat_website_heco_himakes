import React from 'react';
import { Eye, Trash2, ClipboardList } from "lucide-react";
import { Tooltip } from "@/components/ui";
import { cn, maskEmail, formatDateTime, copyToClipboard } from "@/utils/utils";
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
                                    onChange={() => onSelectAll(data.map(d => d.id), !isAllSelected)}
                                    className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
                                />
                            </div>
                        </TableTh>
                    )}
                    <TableTh width="60px">No</TableTh>
                    <TableTh align="left" minWidth="200px">Nama Peserta</TableTh>
                    <TableTh align="left" minWidth="220px">Email</TableTh>
                    <TableTh width="150px" tooltip="Status verifikasi akun via Email atau Google">Akun</TableTh>
                    <TableTh width="150px">Status Ujian</TableTh>
                    <TableTh width="120px">Skor</TableTh>
                    <TableTh width="180px">Waktu Daftar</TableTh>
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
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            copyToClipboard(item.name, "Nama Peserta");
                                        }}
                                        className="group flex items-center gap-1.5 font-semibold text-zinc-900 text-sm hover:text-blue-600 transition-colors cursor-pointer active:scale-95 origin-left"
                                    >
                                        <span className="truncate max-w-[180px]">{item.name}</span>
                                        <ClipboardList size={12} className="text-zinc-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                    </button>
                                </TableTd>

                                <TableTd>
                                    <Tooltip content={item.email} side="top">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                copyToClipboard(item.email, "Email Peserta");
                                            }}
                                            className="group flex items-center gap-1.5 text-zinc-500 text-xs hover:text-blue-500 transition-colors cursor-pointer active:scale-95 origin-left"
                                        >
                                            <span className="truncate max-w-[200px]">{maskEmail(item.email)}</span>
                                            <ClipboardList size={10} className="text-zinc-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                        </button>
                                    </Tooltip>
                                </TableTd>

                                <TableTd align="center">
                                    <StatusBadge type="participants" status={item.email_verified_at ? 'verified' : 'unverified'} />
                                </TableTd>

                                <TableTd align="center">
                                    <StatusBadge type="exam" status={item.latest_exam_attempt?.status} />
                                </TableTd>

                                <TableTd align="center">
                                    <span className={cn(
                                        "px-2 py-1 rounded text-xs font-bold",
                                        (item.latest_score || item.latest_exam_attempt?.score) >= 70 ? "text-green-600 bg-green-50" : "text-zinc-600 bg-zinc-50"
                                    )}>
                                        {item.latest_score ?? (item.latest_exam_attempt?.score ?? 0)}
                                    </span>
                                </TableTd>

                                <TableTd align="center" className="text-xs text-zinc-500 font-medium">
                                    <EmptyStateWrapper>
                                        {item.email_verified_at ? formatDateTime(item.email_verified_at) : "Belum Verifikasi"}
                                    </EmptyStateWrapper>
                                </TableTd>

                                <TableTd align="center">
                                    <TableActions>
                                        <TableActions.Detail onClick={() => onDetail(item)} title="Detail Peserta" />
                                        <TableActions.Delete onClick={() => onDelete(item.id)} title="Hapus" />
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
