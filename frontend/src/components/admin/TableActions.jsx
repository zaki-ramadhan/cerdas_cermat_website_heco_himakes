import React from 'react';
import { Eye, Edit2, Trash2, Zap, Send, Image, RotateCcw, Video } from "lucide-react";
import { cn } from "@/utils/utils";

const ActionButton = ({ icon: Icon, className, variant = 'detail', ...props }) => {
    const variants = {
        detail: "bg-white border-zinc-200 text-zinc-500 enabled:hover:text-zinc-900 enabled:hover:bg-zinc-50",
        edit: "bg-blue-50 border-blue-100 text-blue-600 enabled:hover:bg-blue-100",
        delete: "bg-red-50 border-red-100 text-red-600 enabled:hover:bg-red-100",
        restore: "bg-emerald-50 border-emerald-100 text-emerald-600 enabled:hover:bg-emerald-100",
        send: "bg-emerald-50 border-emerald-100 text-emerald-600 enabled:hover:bg-emerald-100",
        toggleActive: "bg-amber-500 border-amber-600 text-white shadow-sm",
        toggleInactive: "bg-white border-zinc-200 text-zinc-400 enabled:hover:bg-zinc-50",
        custom: "bg-zinc-50 border-zinc-200 text-zinc-600 enabled:hover:bg-zinc-100"
    };

    return (
        <button
            className={cn(
                "p-2 border rounded-lg transition-all enabled:active:scale-95 disabled:opacity-30 disabled:grayscale disabled:cursor-not-allowed enabled:cursor-pointer flex items-center justify-center select-none outline-none focus:ring-0",
                variants[variant],
                className
            )}
            {...props}
        >
            <Icon size={16} />
        </button>
    );
};

const TableActions = ({ children, className }) => (
    <div className={cn("flex justify-center gap-1.5 select-none", className)} onClick={(e) => e.stopPropagation()}>
        {children}
    </div>
);

const MediaAction = ({
    mediaCount = 1,
    hasImage = false,
    hasVideo = false,
    className,
    ...props
}) => (
    <button
        className={cn(
            "relative p-2 border rounded-lg transition-all enabled:active:scale-95 disabled:opacity-30 disabled:grayscale disabled:cursor-not-allowed enabled:cursor-pointer flex items-center justify-center select-none outline-none focus:ring-0 bg-zinc-50 border-zinc-200 text-zinc-600 enabled:hover:bg-zinc-100",
            className
        )}
        {...props}
    >
        <span className="flex items-center justify-center gap-0.5">
            {hasImage ? <Image size={14} /> : null}
            {hasVideo ? <Video size={14} /> : null}
            {!hasImage && !hasVideo ? <Image size={14} /> : null}
        </span>
        {mediaCount > 1 ? (
            <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center leading-none">
                {mediaCount}
            </span>
        ) : null}
    </button>
);

TableActions.Detail = (props) => <ActionButton icon={Eye} variant="detail" {...props} />;
TableActions.Edit = (props) => <ActionButton icon={Edit2} variant="edit" {...props} />;
TableActions.Delete = (props) => <ActionButton icon={Trash2} variant="delete" {...props} />;
TableActions.Restore = (props) => <ActionButton icon={RotateCcw} variant="restore" {...props} />;
TableActions.Send = (props) => <ActionButton icon={Send} variant="send" {...props} />;
TableActions.Image = (props) => <ActionButton icon={Image} variant="custom" {...props} />;
TableActions.Media = (props) => <MediaAction {...props} />;
TableActions.Toggle = ({ isActive, ...props }) => (
    <ActionButton
        icon={Zap}
        variant={isActive ? "toggleActive" : "toggleInactive"}
        {...props}
        fill={isActive ? "currentColor" : "none"}
    />
);

export default TableActions;
