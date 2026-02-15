import React from 'react';
import { Edit2, Trash2 } from "lucide-react";
import { cn } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";

const AdminsTable = ({
    data = [],
    isBulkMode,
    selectedIds,
    onSelect,
    onSelectAll,
    onEdit,
    onDelete,
    currentPage,
    itemsPerPage
}) => {
    const isAllSelected = data.length > 0 && data.every(item => selectedIds.includes(item.id));
    const stopProp = (e) => e.stopPropagation();

    return (
        <table className="w-full border-collapse">
            <thead>
                <tr className="text-xs border-b border-zinc-100">
                    {isBulkMode && (
                        <th className="w-14 pl-4 pr-2 py-4 text-center">
                            <div className="flex items-center justify-center">
                                <input
                                    type="checkbox"
                                    checked={isAllSelected}
                                    onChange={() => onSelectAll(data.map(d => d.id), !isAllSelected)}
                                    className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
                                />
                            </div>
                        </th>
                    )}
                    <th className="px-2 py-4 w-12 text-center text-zinc-400 font-bold text-sm">No</th>
                    <th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Administrator</th>
                    <th className="px-6 py-4 min-w-[250px] font-semibold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 w-[150px] font-semibold text-zinc-500 text-center">Peran</th>
                    <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Dibuat</th>
                    <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Diperbarui</th>
                    <th className="px-6 py-4 w-[140px] text-center font-semibold text-zinc-500">Aksi</th>
                </tr>
            </thead>
            <tbody>
                {data.map((item, index) => {
                    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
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
                                <p className="font-semibold text-zinc-900 text-sm">{item.name}</p>
                            </td>
                            <td className="px-6 py-4 text-xs text-zinc-500 truncate max-w-56">{item.email}</td>
                            <td className="px-6 py-4">
                                <div className="flex justify-center">
                                    <StatusBadge type="admins" />
                                </div>
                            </td>
                            <td className="px-6 py-4 text-xs text-zinc-500 font-medium whitespace-nowrap">
                                <EmptyStateWrapper>
                                    {item.created_at ? new Date(item.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : null}
                                </EmptyStateWrapper>
                            </td>
                            <td className="px-6 py-4 text-xs text-zinc-500 font-medium whitespace-nowrap">
                                <EmptyStateWrapper>
                                    {item.updated_at ? new Date(item.updated_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : null}
                                </EmptyStateWrapper>
                            </td>
                            <td className="px-6 py-4 text-center" onClick={stopProp}>
                                <div className="flex justify-center gap-1.5">
                                    {onEdit && (
                                        <button
                                            onClick={() => onEdit(item)}
                                            className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg transition-all enabled:hover:bg-blue-100 enabled:active:scale-95 cursor-pointer"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                    )}
                                    {onDelete && (
                                        <button
                                            onClick={() => onDelete(item.id)}
                                            className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg transition-all enabled:hover:bg-red-100 enabled:active:scale-95 cursor-pointer"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
};

export default AdminsTable;
