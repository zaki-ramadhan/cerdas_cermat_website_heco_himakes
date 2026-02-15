import React from "react";
import { cn } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import ActionsCell from "../components/ActionsCell";

const AdminRow = ({ item, index, currentPage, itemsPerPage, isBulkMode, isSelected, onSelect, onEdit, onDelete }) => {
    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;

    return (
        <tr
            onClick={() => isBulkMode && onSelect(item.id)}
            className={cn(
                "transition-colors group text-zinc-700 border-b border-zinc-50",
                isBulkMode && "cursor-pointer",
                isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50"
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
                {item.created_at ? new Date(item.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "-"}
            </td>
            
            <td className="px-6 py-4 text-xs text-zinc-500 font-medium whitespace-nowrap">
                {item.updated_at ? new Date(item.updated_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "-"}
            </td>
            
            <ActionsCell
                item={item}
                onEdit={onEdit}
                onDelete={onDelete}
            />
        </tr>
    );
};

export default AdminRow;
