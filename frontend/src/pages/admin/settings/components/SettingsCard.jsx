import React from "react";
import { Info, Loader2 } from "lucide-react";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui";
import { cn } from "@/utils/utils";

const SettingsCard = ({ icon: Icon, title, subtitle, label, description, isActive, onToggle, loading, isUpdating = false, footerInfo, headerClassName }) => {
    return (
        <Card className="border-zinc-200 overflow-hidden shadow-sm">
            <CardHeader className={cn("bg-zinc-50/50 border-b border-zinc-100 flex flex-row items-center gap-3 py-4", headerClassName)}>
                <div className={cn("p-2.5 rounded-lg", headerClassName ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600")}>
                    <Icon size={22} />
                </div>
                <div>
                    <h2 className="text-sm sm:text-base font-bold text-zinc-900 capitalize">{title}</h2>
                    <p className="text-[11px] sm:text-xs text-zinc-500 font-medium capitalize mt-0.5">{subtitle}</p>
                </div>
            </CardHeader>
            <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 sm:gap-8">
                    <div className="flex-1 space-y-1.5">
                        <p className="text-base font-semibold text-zinc-900">{label}</p>
                        <p className="text-sm text-zinc-500 leading-relaxed max-w-md">{description}</p>
                        {isUpdating ? (
                            <div className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-500">
                                <Loader2 size={14} className="animate-spin" />
                                Menyimpan perubahan...
                            </div>
                        ) : null}
                    </div>
                    <button
                        onClick={onToggle}
                        disabled={loading}
                        className={cn(
                            "relative inline-flex h-8 w-14 shrink-0 enabled:cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2",
                            isActive ? (headerClassName ? "bg-red-600" : "bg-emerald-500") : "bg-zinc-200",
                            loading && "opacity-50 cursor-wait"
                        )}
                    >
                        <span className={cn(
                            "pointer-events-none flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-lg ring-0 transition-transform",
                            isActive ? "translate-x-7" : "translate-x-1"
                        )}>
                            {isUpdating ? <Loader2 size={12} className="animate-spin text-zinc-500" /> : null}
                        </span>
                    </button>
                </div>
            </CardContent>
            {footerInfo && (
                <CardFooter className="bg-zinc-50/30 p-4 sm:p-5 border-t border-zinc-100 flex items-start gap-3">
                    <Info size={18} className="text-zinc-400 mt-0.5 shrink-0" />
                    <p className="text-xs sm:text-sm text-zinc-500 font-medium italic">{footerInfo}</p>
                </CardFooter>
            )}
        </Card>
    );
};

export default SettingsCard;
