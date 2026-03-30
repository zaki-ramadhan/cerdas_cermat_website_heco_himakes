import React from "react";
import { ClipboardList, Zap } from "lucide-react";
import { Badge } from "@/components/ui";
import { cn } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import ActionsCell from "../components/ActionsCell";

const AccessCodeRow = ({ item, index, currentPage, itemsPerPage, isBulkMode, isSelected, onSelect, onCopy, onToggleActive, onSend, onDelete, onEdit }) => {
    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
    const stopProp = (e) => e.stopPropagation();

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
            
            <td className="px-6 py-4 text-sm">
                <div className="flex items-center gap-2">
                    <button
                        onClick={(e) => { stopProp(e); onCopy(item.code, "Kode Akses"); }}
                        className="group flex items-center gap-2 font-mono text-sm font-semibold text-zinc-700 transition-colors text-left cursor-pointer"
                    >
                        {item.code?.includes('-') ? item.code : (item.code?.length === 8 ? `${item.code.slice(0, 4)}-${item.code.slice(4)}` : item.code)}
                        <ClipboardList size={14} className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                    </button>
                    {item.is_active && (
                        <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-[9px] px-1.5 py-0 h-4 font-semibold tracking-wide flex items-center gap-1 shrink-0">
                            <Zap size={8} fill="currentColor" /> AUTO-SEND
                        </Badge>
                    )}
                </div>
            </td>
            
            <td className="px-6 py-4 text-center">
                <span className="text-xs font-semibold text-zinc-600">{item.duration} Menit</span>
            </td>
            
            <td className="px-6 py-4 text-center text-xs text-zinc-500 font-medium">
                {item.expires_at ? new Date(item.expires_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "Selamanya"}
            </td>
            
            <td className="px-6 py-4">
                <div className="flex justify-center">
                    <StatusBadge
                        type="access-codes"
                        usage={item.usage_count}
                        limit={item.usage_limit}
                        isActive={item.is_active ?? true}
                        expiresAt={item.expires_at}
                    />
                </div>
            </td>
            
            <td className="px-6 py-4 text-center font-semibold text-xs text-zinc-900">
                {item.usage_count}/{item.usage_limit || "∞"}
            </td>
            
            <ActionsCell
                item={item}
                onToggleActive={onToggleActive}
                onSend={onSend}
                onEdit={onEdit}
                onDelete={onDelete}
            />
        </tr>
    );
};

export default AccessCodeRow;
