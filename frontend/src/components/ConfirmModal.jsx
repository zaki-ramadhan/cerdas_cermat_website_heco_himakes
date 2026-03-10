import React from "react";
import { AlertTriangle } from "lucide-react";
import { Button, BaseModal } from "@/components/ui";
import { cn } from "@/utils/utils";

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
}) => {
    const iconStyles = {
        danger: "bg-red-50 text-red-600",
        info: "bg-blue-50 text-blue-600",
        warning: "bg-amber-50 text-amber-600",
    };

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            icon={AlertTriangle}
            iconClassName={iconStyles[type]}
        >
            <div className="mb-4">
                <div className={cn(
                    "text-zinc-600 leading-relaxed text-[14px] break-words",
                    type === "danger" ? "[&_strong]:text-red-600" : type === "info" ? "[&_strong]:text-blue-600" : "[&_strong]:text-amber-600",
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
                    <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-lg flex gap-2 items-start">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-700 mt-0.5" />
                        <p className="text-xs text-amber-700 font-medium">{footerNote}</p>
                    </div>
                )}
            </div>

            <div className="py-4 pt-2 flex flex-col sm:flex-row items-center gap-3 justify-end border-t border-zinc-100 -mx-6 px-6">
                <div className="flex gap-3 w-full sm:w-auto">
                    {cancelText && (
                        <Button
                            variant="secondary"
                            onClick={onClose}
                            className="flex-1 sm:flex-none h-10 px-5 text-[13px] font-semibold"
                        >
                            {cancelText}
                        </Button>
                    )}
                    {confirmText && (
                        <Button
                            variant={type === "danger" ? "danger" : "primary"}
                            onClick={onConfirm}
                            className={cn(
                                "flex-1 sm:flex-none h-10 px-5 text-[13px] font-semibold",
                                type === "info" && "bg-blue-600 border-blue-600",
                            )}
                        >
                            {confirmText}
                        </Button>
                    )}
                </div>
            </div>
        </BaseModal>
    );
};

export default ConfirmModal;
