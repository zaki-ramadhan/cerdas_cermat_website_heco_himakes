import React from "react";
import { Eye, Trash2, Edit2, Send, Zap } from "lucide-react";
import { cn } from "@/utils/utils";

const ActionsCell = ({
    item,
    onDetail,
    onEdit,
    onDelete,
    onSend,
    onToggleActive,
    canDelete = true,
    deleteTitle = "Hapus",
    deleteDisabled = false,
    customActions
}) => {
    const stopProp = (e) => e.stopPropagation();

    return (
        <td className="px-6 py-4 text-center" onClick={stopProp}>
            <div className="flex justify-center gap-1.5">
                {onToggleActive && (
                    <button
                        onClick={() => onToggleActive(item.id)}
                        className={cn(
                            "p-2 border rounded-lg transition-all active:scale-95 cursor-pointer",
                            item.is_active
                                ? "bg-amber-500 border-amber-600 text-white shadow-sm"
                                : "bg-white border-zinc-200 text-zinc-400 hover:bg-zinc-50"
                        )}
                        title={item.is_active ? "Nonaktifkan" : "Aktifkan"}
                    >
                        <Zap size={16} fill={item.is_active ? "currentColor" : "none"} />
                    </button>
                )}

                {onSend && (
                    <button
                        onClick={() => onSend(item)}
                        className="p-2 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-lg transition-all hover:bg-emerald-100 active:scale-95 cursor-pointer"
                        title="Kirim"
                    >
                        <Send size={16} />
                    </button>
                )}

                {onDetail && (
                    <button
                        onClick={() => onDetail(item)}
                        className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg transition-all enabled:hover:text-zinc-900 enabled:hover:bg-zinc-50 enabled:active:scale-95 cursor-pointer"
                        title="Detail"
                    >
                        <Eye size={16} />
                    </button>
                )}

                {onEdit && (
                    <button
                        onClick={() => onEdit(item)}
                        className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg transition-all enabled:hover:bg-blue-100 enabled:active:scale-95 cursor-pointer"
                        title="Edit"
                    >
                        <Edit2 size={16} />
                    </button>
                )}

                {onDelete && (
                    <button
                        onClick={() => onDelete(item.id)}
                        disabled={deleteDisabled}
                        title={deleteDisabled ? (deleteTitle === "Hapus" ? "Tidak dapat dihapus" : deleteTitle) : deleteTitle}
                        className={cn(
                            "p-2 border rounded-lg transition-all enabled:active:scale-95",
                            deleteDisabled
                                ? "bg-zinc-100 border-zinc-200 text-zinc-300 cursor-not-allowed"
                                : "bg-red-50 border-red-100 text-red-600 enabled:hover:bg-red-100 cursor-pointer"
                        )}
                    >
                        <Trash2 size={16} />
                    </button>
                )}
                
                {customActions}
            </div>
        </td>
    );
};

export default ActionsCell;
