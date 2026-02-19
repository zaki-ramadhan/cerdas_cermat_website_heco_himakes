import React from 'react';
import { Eye, Trash2, Trophy, Medal, Award } from "lucide-react";
import { cn, maskEmail, formatDateTime } from "@/utils/utils";
import { Tooltip } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";
import TableTh from "@/components/admin/TableTh";
import TableTd from "@/components/admin/TableTd";
import TableActions from "@/components/admin/TableActions";
import TableSkeleton from "@/components/admin/TableSkeleton";

const ResultsTable = ({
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
    const columnCount = (isBulkMode ? 1 : 0) + 10;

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
                    <TableTh width="48px" className="px-2 text-zinc-400">Rank</TableTh>
                    <TableTh align="left" minWidth="180px">Nama Peserta</TableTh>
                    <TableTh align="left" minWidth="180px">Email</TableTh>
                    <TableTh width="100px">Skor</TableTh>
                    <TableTh width="120px">Benar/Total</TableTh>
                    <TableTh width="100px">Durasi</TableTh>
                    <TableTh width="100px">Pelanggaran</TableTh>
                    <TableTh width="180px">Waktu Selesai</TableTh>
                    <TableTh width="100px">Aksi</TableTh>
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
                                    "hover:bg-zinc-50/50 text-zinc-700 border-b border-zinc-100 transition-colors",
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

                                <TableTd align="center">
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
                                </TableTd>

                                <TableTd>
                                    <div className="flex items-center gap-2">
                                        <EmptyStateWrapper className="font-normal text-zinc-900 text-sm truncate max-w-48">
                                            {item.user?.name}
                                        </EmptyStateWrapper>
                                        {((item.violations_count || 0) > 0) && (
                                            <StatusBadge type="violation-indicator" />
                                        )}
                                    </div>
                                </TableTd>

                                <TableTd>
                                    <Tooltip content={item.user?.email} side="top">
                                        <span className="text-xs text-zinc-500 truncate max-w-48 cursor-help border-b border-dotted border-zinc-300 hover:text-zinc-900 transition-colors">
                                            {maskEmail(item.user?.email)}
                                        </span>
                                    </Tooltip>
                                </TableTd>

                                <TableTd align="center" className="text-sm font-semibold text-zinc-900 whitespace-nowrap">
                                    {item.score}
                                </TableTd>

                                <TableTd align="center" className="text-xs font-semibold text-zinc-600">
                                    {item.correct_count} / {item.total_questions}
                                </TableTd>

                                <TableTd align="center" className="text-xs font-semibold text-zinc-500">
                                    {item.duration_minutes}m
                                </TableTd>

                                <TableTd align="center">
                                    <span className={cn(
                                        "text-xs font-semibold",
                                        (item.violations_count || 0) > 0 ? "text-red-600" : "text-zinc-400"
                                    )}>
                                        {item.violations_count || 0}
                                    </span>
                                </TableTd>

                                <TableTd align="center" className="text-xs text-zinc-500 font-medium">
                                    <EmptyStateWrapper>
                                        {formatDateTime(item.submitted_at)}
                                    </EmptyStateWrapper>
                                </TableTd>

                                <TableTd align="center">
                                    <TableActions>
                                        {onDetail && <TableActions.Detail onClick={() => onDetail?.(item)} />}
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

export default ResultsTable;
