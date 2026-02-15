import React from "react";
import { cn } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import MathContent from "@/components/MathContent";
import ActionsCell from "../components/ActionsCell";

const QuestionRow = ({ item, index, currentPage, itemsPerPage, isBulkMode, isSelected, onSelect, onEdit, onDelete, onDetail }) => {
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
            
            <td className="px-6 py-4 text-sm">
                <div className="flex items-center gap-3">
                    <div className="text-zinc-900 text-sm max-w-[400px] line-clamp-2 font-semibold">
                        <MathContent content={item.question_text} />
                    </div>
                </div>
            </td>
            
            <td className="px-6 py-4">
                <div className="flex justify-center">
                    <StatusBadge type="questions" category={item.category?.name} />
                </div>
            </td>
            
            <ActionsCell
                item={item}
                onDetail={onDetail}
                onEdit={onEdit}
                onDelete={onDelete}
            />
        </tr>
    );
};

export default QuestionRow;
