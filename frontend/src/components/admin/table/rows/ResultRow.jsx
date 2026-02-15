import React from "react";
import { Trophy, Medal, Award } from "lucide-react";
import { cn, maskEmail } from "@/utils/utils";
import ActionsCell from "../components/ActionsCell";

const ResultRow = ({ item, index, currentPage, itemsPerPage, isBulkMode, isSelected, onSelect, onDetail, onDelete }) => {
    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;

    return (
        <tr
            onClick={() => isBulkMode && onSelect(item.id)}
            className={cn(
                "hover:bg-zinc-50/50 text-zinc-700 border-b border-zinc-100 transition-colors",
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
            
            <td className="px-2 py-4 text-center">
                <span className={cn(
                    "inline-flex items-center justify-center gap-1 min-w-[28px] h-7 px-2 rounded-full text-xs font-black border",
                    item.rank === 1 ? "bg-amber-100 text-amber-800 border-amber-200" :
                    item.rank === 2 ? "bg-zinc-100 text-zinc-700 border-zinc-200" :
                    item.rank === 3 ? "bg-orange-100 text-orange-800 border-orange-200" :
                    "bg-white text-zinc-500 border-zinc-200"
                )}>
                    {item.rank === 1 && <Trophy size={12} className="text-amber-600" />}
                    {item.rank === 2 && <Medal size={12} className="text-zinc-600" />}
                    {item.rank === 3 && <Award size={12} className="text-orange-600" />}
                    {item.rank}
                </span>
            </td>
            
            <td className="px-6 py-4">
                <p className="font-semibold text-zinc-900 text-sm truncate max-w-48">{item.user?.name || "Anonim"}</p>
            </td>
            
            <td className="px-6 py-4 text-xs text-zinc-500 truncate max-w-48">{maskEmail(item.user?.email)}</td>
            
            <td className="px-6 py-4 text-center text-sm font-semibold text-zinc-900">{item.score}</td>
            
            <td className="px-6 py-4 text-center text-xs font-semibold text-zinc-600">{item.correct_count} / {item.total_questions}</td>
            
            <td className="px-6 py-4 text-center text-xs font-semibold text-zinc-500">{item.duration_minutes}m</td>
            
            <td className="px-6 py-4 text-center">
                <span className={cn("text-xs font-semibold", (item.violations_count || 0) > 0 ? "text-red-600" : "text-zinc-400")}>
                    {item.violations_count || 0}
                </span>
            </td>
            
            <td className="px-6 py-4 text-xs text-zinc-500 font-medium">
                {new Date(item.submitted_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
            </td>
            
            <ActionsCell
                item={item}
                onDetail={onDetail}
                onDelete={onDelete}
            />
        </tr>
    );
};

export default ResultRow;
