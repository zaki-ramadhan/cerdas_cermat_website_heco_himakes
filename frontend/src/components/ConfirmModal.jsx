import React from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { Button, BaseModal } from "@/components/ui";
import { cn } from "@/utils/utils";
import {
    participantCompactActionClass,
    participantMicroTextClass,
} from "@/utils/participantTypography";

const ConfirmModal = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = "Ya, Lanjutkan",
    cancelText = "Batal",
    type = "warning",
    footerNote = null,
    isLoading = false,
    loadingActionId = null,
    confirmDisabled = false,
    extraActions = [],
    footerInline = false,
}) => {
    const modalStyles = {
        danger: {
            icon: AlertTriangle,
            iconClassName: "bg-red-50 text-red-600",
            confirmVariant: "danger",
            footerClassName: "bg-red-50 border-red-100 text-red-700",
            footerIcon: AlertTriangle,
            footerIconClassName: "text-red-600",
        },
        info: {
            icon: Info,
            iconClassName: "bg-blue-50 text-blue-600",
            confirmVariant: "primary",
            footerClassName: "bg-blue-50 border-blue-100 text-blue-700",
            footerIcon: Info,
            footerIconClassName: "text-blue-600",
        },
        warning: {
            icon: AlertTriangle,
            iconClassName: "bg-amber-50 text-amber-600",
            confirmVariant: "dark",
            footerClassName: "bg-amber-50 border-amber-100 text-amber-700",
            footerIcon: Info,
            footerIconClassName: "text-amber-600",
        },
        success: {
            icon: CheckCircle2,
            iconClassName: "bg-emerald-50 text-emerald-600",
            confirmVariant: "primary",
            footerClassName: "bg-zinc-50 border-zinc-200 text-zinc-700",
            footerIcon: Info,
            footerIconClassName: "text-zinc-500",
        },
    };
    const currentStyle = modalStyles[type] || modalStyles.warning;
    const FooterIcon = currentStyle.footerIcon || currentStyle.icon;
    const hasFooterActions = cancelText || confirmText || extraActions.length > 0;

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            icon={currentStyle.icon}
            iconClassName={currentStyle.iconClassName}
            preventClose={isLoading}
        >
            <div className="mb-4">
                <div className={cn(
                    `text-zinc-600 leading-relaxed break-words ${participantMicroTextClass}`,
                    type === "danger"
                        ? "[&_strong]:text-red-600"
                        : type === "info"
                            ? "[&_strong]:text-blue-600"
                            : type === "success"
                                ? "[&_strong]:text-emerald-600"
                                : "[&_strong]:text-amber-600",
                    "[&_strong]:font-semibold",
                )}>
                    {React.isValidElement(message) ? (
                        message
                    ) : message && typeof message === "object" && message.list ? (
                        <div className="space-y-2">
                            <p>{message.top}</p>
                            <ul className="list-disc list-inside pl-2 font-semibold text-zinc-800">
                                {message.list.map((item, i) => <li key={i}>{item}</li>)}
                            </ul>
                            <p>{message.bottom}</p>
                        </div>
                    ) : (
                        <p>{message}</p>
                    )}
                </div>

                {footerNote && (
                    <div className={cn("mt-4 p-3 border rounded-lg flex gap-2 items-start", currentStyle.footerClassName)}>
                        <FooterIcon className={cn("w-3.5 h-3.5 mt-0.5 shrink-0", currentStyle.footerIconClassName)} />
                        <p className="text-xs font-medium">{footerNote}</p>
                    </div>
                )}
            </div>

            {hasFooterActions && (
                <div className="pt-4 pb-2 flex items-center gap-3 justify-end border-t border-zinc-100 -mx-6 px-6">
                    <div className={cn(
                        footerInline
                            ? "grid w-full grid-flow-col auto-cols-fr gap-3"
                            : "flex flex-wrap gap-3 w-full sm:w-auto justify-end"
                    )}>
                        {cancelText && (
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={onClose}
                                disabled={isLoading}
                                className={cn(
                                    "h-10 px-5",
                                    footerInline ? "w-full min-w-0" : "flex-1 sm:flex-none",
                                    participantCompactActionClass
                                )}
                            >
                                {cancelText}
                            </Button>
                        )}
                        {extraActions.map((action, index) => {
                            const actionId = action.id ?? `extra-${index}`;
                            const isActionLoading = isLoading && loadingActionId === actionId;

                            return (
                                <Button
                                    key={actionId}
                                    type="button"
                                    variant={action.variant ?? "secondary"}
                                    onClick={action.onClick}
                                    disabled={isLoading || action.disabled}
                                    className={cn(
                                        "h-10 px-5",
                                        footerInline ? "w-full min-w-0" : "flex-1 sm:flex-none min-w-[120px]",
                                        participantCompactActionClass
                                    )}
                                >
                                    {isActionLoading ? (
                                        <div className="flex items-center gap-2">
                                            <div className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                                            <span>{action.loadingText ?? "Memproses..."}</span>
                                        </div>
                                    ) : action.label}
                                </Button>
                            );
                        })}
                        {confirmText && (
                            <Button
                                type="button"
                                variant={currentStyle.confirmVariant}
                                onClick={onConfirm}
                                disabled={isLoading || confirmDisabled}
                                className={cn(
                                    "h-10 px-5",
                                    footerInline ? "w-full min-w-0" : "flex-1 sm:flex-none min-w-[120px]",
                                    participantCompactActionClass
                                )}
                            >
                                {isLoading && (loadingActionId === null || loadingActionId === "confirm") ? (
                                    <div className="flex items-center gap-2">
                                        <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        <span>Memproses...</span>
                                    </div>
                                ) : confirmText}
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </BaseModal>
    );
};

export default ConfirmModal;
