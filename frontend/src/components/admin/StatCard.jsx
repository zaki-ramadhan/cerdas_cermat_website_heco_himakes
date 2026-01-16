import React from 'react';
import { Card } from '../ui';
import { cn } from '../../utils/utils';

const StatCard = ({ label, value, icon: Icon, color, suffix = "" }) => {
    const colorMap = { 
        blue: "text-blue-600 bg-blue-50 border-blue-100", 
        green: "text-green-600 bg-green-50 border-green-100", 
        amber: "text-amber-600 bg-amber-50 border-amber-100", 
        red: "text-red-600 bg-red-50 border-red-100", 
        indigo: "text-indigo-600 bg-indigo-50 border-indigo-100", 
        zinc: "text-zinc-600 bg-zinc-50 border-zinc-100" 
    };

    return (
        <Card className="shadow-[0_8px_30px_rgba(0,0,0,0.03)] border-zinc-200 rounded-xl bg-white p-6 relative hover:bg-zinc-50/50 transition-all overflow-hidden group">
            <div className={cn(
                "absolute -right-4 -bottom-4 opacity-[0.04] transition-colors duration-300", 
                colorMap[color].split(' ')[0]
            )}>
                <Icon size={110} strokeWidth={1.5} />
            </div>
            <div className="relative z-10">
                <div className="flex justify-between items-start mb-4">
                    <div className={cn("p-2.5 border rounded-lg", colorMap[color])}>
                        <Icon size={20} />
                    </div>
                </div>
                <p className="text-xs font-bold text-zinc-400 uppercase mb-1">{label}</p>
                <div className="flex items-baseline gap-1">
                    <h3 className="text-2xl font-bold tracking-tight text-zinc-900">
                        {typeof value === 'number' ? value.toLocaleString() : (value || 0)}
                    </h3>
                    {suffix && <span className="text-xs font-bold text-zinc-400">{suffix}</span>}
                </div>
            </div>
        </Card>
    );
};

export default StatCard;
