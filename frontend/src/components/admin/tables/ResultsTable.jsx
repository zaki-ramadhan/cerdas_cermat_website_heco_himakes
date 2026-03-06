import React from 'react';
import { Eye, Trash2, Trophy, Medal, Award, ClipboardList } from "lucide-react";
import { cn, maskEmail, formatDateTime, copyToClipboard } from "@/utils/utils";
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
    const columnCount = (isBulkMode ? 1 : 0) + 9;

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
                                    onChange={(e) => onSelectAll?.(null, e.target.checked)}
                                    className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
                                />
                            </div>
                        </TableTh>
                    )}
                    <TableTh width="60px">No</TableTh>
                    <TableTh width="60px">Rank</TableTh>
                    <TableTh align="left" minWidth="200px">Nama Peserta</TableTh>
                    <TableTh align="left" minWidth="220px">Email</TableTh>
                    <TableTh width="120px" className="whitespace-nowrap">Benar/Total</TableTh>
                    <TableTh width="100px">Skor</TableTh>
                    <TableTh width="100px">Durasi</TableTh>
                    <TableTh width="100px">Pelanggaran</TableTh>
                    <TableTh width="150px">Status</TableTh>
                    <TableTh minWidth="190px">Waktu Selesai</TableTh>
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
                                    onSelect={() => onSelect(item.id)} 
                                />
                                
                                <TableTd.Number 
                                    index={index} 
                                    currentPage={currentPage} 
                                    itemsPerPage={itemsPerPage} 
                                />

                                <TableTd align="center">
                                    <span className={cn(
                                        "inline-flex items-center justify-center gap-1 min-w-[32px] h-8 px-2 rounded-full text-xs font-black border transition-transform hover:scale-110",
                                        item.rank === 1 ? "bg-amber-50 text-amber-700 border-amber-200" :
                                        item.rank === 2 ? "bg-zinc-50 text-slate-600 border-zinc-200" :
                                        item.rank === 3 ? "bg-orange-50 text-orange-700 border-orange-200" :
                                        "bg-white text-zinc-400 border-zinc-100"
                                    )}>
                                        <span className="text-sm">
                                            {item.rank === 1 ? "🏆" :
                                             item.rank === 2 ? "🥈" :
                                             item.rank === 3 ? "🥉" : null}
                                        </span>
                                        {item.rank}
                                    </span>
                                </TableTd>

                                <TableTd>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            copyToClipboard(item.user?.name, "Nama Peserta");
                                        }}
                                        className="group flex items-center gap-1.5 font-semibold text-zinc-900 text-sm hover:text-blue-600 transition-colors cursor-pointer active:scale-95 origin-left"
                                    >
                                        <span className="truncate max-w-[180px]">{item.user?.name || "Peserta"}</span>
                                        <ClipboardList size={12} className="text-zinc-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                    </button>
                                </TableTd>

                                <TableTd>
                                    <Tooltip content={item.user?.email} side="top">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                copyToClipboard(item.user?.email, "Email Peserta");
                                            }}
                                            className="group flex items-center gap-1.5 text-zinc-500 text-xs hover:text-blue-500 transition-colors cursor-pointer active:scale-95 origin-left"
                                        >
                                            <span className="truncate max-w-[200px]">{maskEmail(item.user?.email)}</span>
                                            <ClipboardList size={10} className="text-zinc-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                        </button>
                                    </Tooltip>
                                </TableTd>

                                <TableTd align="center" className="text-xs font-semibold text-zinc-600 whitespace-nowrap">
                                    {item.correct_count} / {item.total_questions}
                                </TableTd>

                                <TableTd align="center">
                                    <span className={cn(
                                        "text-xs font-semibold",
                                        item.score >= 70 ? "text-green-600" : "text-zinc-700"
                                    )}>
                                        {item.score}
                                    </span>
                                </TableTd>

                                <TableTd align="center" className="text-xs font-semibold text-zinc-500">
                                    {item.duration_minutes || 0}m
                                </TableTd>

                                <TableTd align="center">
                                    <span className={cn(
                                        "text-xs font-bold px-2 py-0.5 rounded-full border",
                                        (item.violations_count || 0) > 0 
                                            ? "bg-red-50 text-red-600 border-red-100" 
                                            : "bg-zinc-50 text-zinc-400 border-zinc-100"
                                    )}>
                                        {item.violations_count || 0}
                                    </span>
                                </TableTd>

                                <TableTd align="center">
                                    <StatusBadge type="exam" status={item.status} />
                                </TableTd>

                                <TableTd align="center" className="text-xs text-zinc-500 font-medium whitespace-nowrap">
                                    <EmptyStateWrapper>
                                        {formatDateTime(item.submitted_at)}
                                    </EmptyStateWrapper>
                                </TableTd>

                                <TableTd align="center">
                                    <TableActions>
                                        <TableActions.Detail onClick={() => onDetail(item)} title="Lihat Detail Jawaban" />
                                        <TableActions.Delete onClick={() => onDelete(item.id)} title="Hapus Hasil" />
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
