import React from 'react';
import { ClipboardList } from "lucide-react";
import { cn, formatDateTime, copyToClipboard } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";
import TableTh from "@/components/admin/TableTh";
import TableTd from "@/components/admin/TableTd";
import TableActions from "@/components/admin/TableActions";
import TableSkeleton from "@/components/admin/TableSkeleton";

const AdminsTable = ({
    data = [],
    isLoading = false,
    isBulkMode,
    selectedIds = [],
    onSelect,
    onSelectAll,
    onEdit,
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
                    <TableTh align="left" minWidth="200px">Administrator</TableTh>
                    <TableTh align="left" minWidth="250px">Email</TableTh>
                    <TableTh width="150px">Peran</TableTh>
                    <TableTh width="180px">Dibuat</TableTh>
                    <TableTh width="180px">Diperbarui</TableTh>
                    <TableTh width="140px">Aksi</TableTh>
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
                                            copyToClipboard(item.name, "Nama Admin");
                                        }}
                                        className="group flex items-center gap-1.5 font-semibold text-zinc-900 text-sm hover:text-blue-600 transition-colors cursor-pointer active:scale-95 origin-left"
                                    >
                                        {item.name}
                                        <ClipboardList size={12} className="text-zinc-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                    </button>
                                </TableTd>

                                <TableTd>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            copyToClipboard(item.email, "Email Admin");
                                        }}
                                        className="group flex items-center gap-1.5 text-xs text-zinc-500 hover:text-blue-500 transition-colors cursor-pointer active:scale-95 origin-left"
                                    >
                                        <span className="truncate max-w-56">{item.email}</span>
                                        <ClipboardList size={10} className="text-zinc-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                    </button>
                                </TableTd>

                                <TableTd align="center">
                                    <StatusBadge type="admins" status={item.role} />
                                </TableTd>

                                <TableTd align="center" className="text-[11px] sm:text-xs text-zinc-500 font-medium whitespace-nowrap">
                                    <EmptyStateWrapper>{formatDateTime(item.created_at)}</EmptyStateWrapper>
                                </TableTd>

                                <TableTd align="center" className="text-[11px] sm:text-xs text-zinc-500 font-medium whitespace-nowrap">
                                    <EmptyStateWrapper>{formatDateTime(item.updated_at)}</EmptyStateWrapper>
                                </TableTd>

                                <TableTd align="center">
                                    <TableActions>
                                        {onEdit && <TableActions.Edit onClick={() => onEdit(item)} title="Edit" />}
                                        {onDelete && <TableActions.Delete onClick={() => onDelete(item.id)} title="Hapus" />}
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

export default AdminsTable;
