import React from "react";
import { Image } from "lucide-react";
import { cn, maskEmail } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import ActionsCell from "../components/ActionsCell";

const ViolationRow = ({ item, index, currentPage, itemsPerPage, isBulkMode, isSelected, onSelect, onDetail, onDelete, viewMode, setPreviewMedia }) => {
    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
    const stopProp = (e) => e.stopPropagation();

    if (viewMode === "summary") {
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
                
                <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                        <p className="font-semibold text-zinc-900 text-sm truncate max-w-[180px]">
                            {item.name || item.user?.name || "Unknown"}
                        </p>
                        {item.status === "cheated" ? (
                            <StatusBadge type="violation-indicator" status="cheated" />
                        ) : (
                            <StatusBadge type="violation-indicator" status="violation" />
                        )}
                    </div>
                </td>
                
                <td className="px-4 py-4 text-xs text-zinc-500 truncate max-w-[200px]">{maskEmail(item.email || item.user?.email)}</td>
                
                <td className="px-4 py-4 text-center">
                    <span className={cn("font-semibold text-sm", (item.violations_count || 0) >= 5 ? "text-red-600 font-bold" : "text-zinc-900")}>
                        {item.violations_count || 0}
                    </span>
                </td>
                
                <td className="px-4 py-4 text-center">
                    <div className="flex justify-center">
                        <StatusBadge type="participants" status={item.status} />
                    </div>
                </td>
                
                <td className="px-4 py-4 text-xs font-medium text-zinc-500">
                    {item.last_violation || item.updated_at
                        ? new Date(item.last_violation || item.updated_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })
                        : "-"}
                </td>
                
                <ActionsCell
                    item={item}
                    onDetail={onDetail}
                    onDelete={onDelete}
                />
            </tr>
        );
    }

    // View Mode: Logs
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
            
            <td className="px-4 py-4">
                <div className="flex items-center gap-2">
                    <p className="font-semibold text-zinc-900 text-sm truncate max-w-[180px]">
                        {item.name || item.attempt?.user?.name || "Unknown"}
                    </p>
                </div>
            </td>
            
            <td className="px-4 py-4 text-sm text-zinc-500 truncate max-w-[200px]">{maskEmail(item.email || item.attempt?.user?.email)}</td>
            
            <td className="px-4 py-4">
                <div className="flex justify-center">
                    <StatusBadge type="violations" status={item.event_type} />
                </div>
            </td>
            
            <td className="px-4 py-4 text-xs text-zinc-500 text-center">
                {new Date(item.created_at).toLocaleTimeString()}
            </td>
            
            <td className="px-4 py-4 text-center">
                {item.media_url ? (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setPreviewMedia({ url: item.media_url, type: item.media_type });
                        }}
                        className="flex items-center justify-center w-full group enabled:cursor-pointer"
                    >
                        <div className="p-1.5 bg-blue-50 enabled:hover:bg-blue-100 border border-blue-200 rounded-md transition-colors text-blue-600">
                            <Image size={16} />
                        </div>
                    </button>
                ) : (
                    <span className="text-zinc-300">-</span>
                )}
            </td>
            
            <ActionsCell
                item={item}
                onDetail={onDetail}
                onDelete={onDelete}
            />
        </tr>
    );
};

export default ViolationRow;
