import React from 'react';
import { Eye, Trash2, Image } from "lucide-react";
import { cn, maskEmail, formatDateTime } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Tooltip } from "@/components/ui";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";
import TableTh from "@/components/admin/TableTh";
import TableTd from "@/components/admin/TableTd";
import TableActions from "@/components/admin/TableActions";
import TableSkeleton from "@/components/admin/TableSkeleton";

const ViolationsTable = ({
    data = [],
    isLoading = false,
    isBulkMode,
    selectedIds = [],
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
    const columnCount = (isBulkMode ? 1 : 0) + (violationViewMode === "summary" ? 7 : 7);

    const renderHeader = () => {
        const commonHeaders = (
            <>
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
                <TableTh align="left" minWidth="180px">Nama Peserta</TableTh>
                <TableTh align="left" minWidth="200px">Email</TableTh>
            </>
        );

        if (violationViewMode === "summary") {
            return (
                <tr className="border-b border-zinc-100">
                    {commonHeaders}
                    <TableTh width="150px">Total Pelanggaran</TableTh>
                    <TableTh width="120px">Status Sesi</TableTh>
                    <TableTh minWidth="180px">Waktu Terakhir</TableTh>
                    <TableTh width="100px">Aksi</TableTh>
                </tr>
            );
        }

        return (
            <tr className="border-b border-zinc-100">
                {commonHeaders}
                <TableTh width="150px">Jenis</TableTh>
                <TableTh width="100px">Durasi</TableTh>
                <TableTh width="120px">Waktu</TableTh>
                <TableTh width="80px">Bukti</TableTh>
                <TableTh width="100px">Aksi</TableTh>
            </tr>
        );
    };

    return (
        <table className="w-full border-collapse">
            <thead>{renderHeader()}</thead>
            <tbody>
                {isLoading && data.length === 0 ? (
                    <TableSkeleton rows={itemsPerPage || 10} cols={columnCount} />
                ) : (
                    data.map((item, index) => {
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
                                            <EmptyStateWrapper className="font-normal text-zinc-900 text-sm truncate max-w-[180px]">
                                                {item.name || item.user?.name}
                                            </EmptyStateWrapper>
                                            <StatusBadge type="violation-indicator" status={item.status === "cheated" ? "cheated" : "violation"} />
                                        </div>
                                    </TableTd>

                                    <TableTd>
                                        <Tooltip content={item.email || item.user?.email} side="top">
                                            <span className="text-xs text-zinc-500 truncate max-w-[200px] cursor-help border-b border-dotted border-zinc-300">
                                                {maskEmail(item.email || item.user?.email)}
                                            </span>
                                        </Tooltip>
                                    </TableTd>

                                    <TableTd align="center">
                                        <span className={cn("font-semibold text-sm", (item.violations_count || 0) >= 5 ? "text-red-600 font-bold" : "text-zinc-900")}>
                                            {item.violations_count || 0}
                                        </span>
                                    </TableTd>

                                    <TableTd align="center">
                                        <StatusBadge type="participants" status={item.status} />
                                    </TableTd>

                                    <TableTd align="center" className="text-xs font-medium text-zinc-500">
                                        <EmptyStateWrapper>
                                            {formatDateTime(item.last_violation || item.updated_at)}
                                        </EmptyStateWrapper>
                                    </TableTd>

                                    <TableTd align="center">
                                        <TableActions>
                                            {onDetail && <TableActions.Detail onClick={() => onDetail(item)} />}
                                            {onDelete && <TableActions.Delete onClick={() => onDelete(item.id)} />}
                                        </TableActions>
                                    </TableTd>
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
                                        <p className="font-normal text-zinc-900 text-sm truncate max-w-[180px]">{item.name || item.attempt?.user?.name || "Unknown"}</p>
                                        <StatusBadge type="violation-indicator" />
                                    </div>
                                </TableTd>

                                <TableTd>
                                    <Tooltip content={item.email || item.attempt?.user?.email} side="top">
                                        <span className="text-xs text-zinc-500 truncate max-w-[200px] cursor-help border-b border-dotted border-zinc-300">
                                            {maskEmail(item.email || item.attempt?.user?.email)}
                                        </span>
                                    </Tooltip>
                                </TableTd>

                                <TableTd align="center">
                                    <StatusBadge type="violations" status={item.event_type} />
                                </TableTd>

                                <TableTd align="center" className="text-xs font-bold text-red-600">
                                    {item.duration > 0 ? `${item.duration}s` : '-'}
                                </TableTd>

                                <TableTd align="center" className="text-xs font-medium text-zinc-500">
                                    {formatDateTime(item.created_at)}
                                </TableTd>

                                <TableTd align="center">
                                    <EmptyStateWrapper>
                                        {item.media_url ? (
                                            <TableActions.Image
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setPreviewMedia({ url: item.media_url, type: item.media_type });
                                                }}
                                                title="Lihat Bukti"
                                            />
                                        ) : null}
                                    </EmptyStateWrapper>
                                </TableTd>

                                <TableTd align="center">
                                    <TableActions>
                                        {onDetail && <TableActions.Detail onClick={() => onDetail(item)} />}
                                        {onDelete && <TableActions.Delete onClick={() => onDelete(item.id)} />}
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
export default ViolationsTable;
