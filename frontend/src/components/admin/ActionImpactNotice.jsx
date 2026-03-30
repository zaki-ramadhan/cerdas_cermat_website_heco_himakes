import React from 'react';
import { AlertCircle, Info, CheckCircle2 } from "lucide-react";
import { cn } from "@/utils/utils";

const ActionImpactNotice = ({ title, items = [], type = 'danger' }) => {
    const configs = {
        danger: {
            bg: "bg-red-50/50",
            border: "border-red-100/80",
            iconBg: "bg-red-100",
            iconColor: "text-red-600",
            titleColor: "text-red-900",
            textColor: "text-red-800/80",
            dotColor: "bg-red-400",
            Icon: AlertCircle
        },
        info: {
            bg: "bg-blue-50/50",
            border: "border-blue-100/80",
            iconBg: "bg-blue-100",
            iconColor: "text-blue-600",
            titleColor: "text-blue-900",
            textColor: "text-blue-800/80",
            dotColor: "bg-blue-400",
            Icon: Info
        },
        success: {
            bg: "bg-emerald-50/50",
            border: "border-emerald-100/80",
            iconBg: "bg-emerald-100",
            iconColor: "text-emerald-600",
            titleColor: "text-emerald-900",
            textColor: "text-emerald-800/80",
            dotColor: "bg-emerald-400",
            Icon: CheckCircle2
        }
    };

    const config = configs[type] || configs.danger;

    return (
        <div className={cn("flex items-start gap-3 p-3.5 border rounded-xl", config.bg, config.border)}>
            <div className={cn("p-1.5 rounded-lg shrink-0", config.iconBg)}>
                <config.Icon size={15} className={config.iconColor} strokeWidth={2.5} />
            </div>
            <div className="space-y-3 text-left flex-1">
                <h5 className={cn("text-[12px] font-semibold uppercase tracking-wider opacity-80", config.titleColor)}>{title}</h5>
                <ul className="space-y-1">
                    {items.map((item, idx) => (
                        <li key={idx} className="grid grid-cols-[10px_80px_1fr] gap-x-1 items-start">
                            <span className={cn("w-1 h-1 rounded-full mt-1.5", config.dotColor)} />
                            <span className={cn("text-[12px] font-semibold leading-relaxed", config.titleColor)}>
                                {item.label}
                            </span>
                            <span className={cn("text-[12px] font-medium leading-relaxed", config.textColor)}>
                                {item.desc}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

export default ActionImpactNotice;