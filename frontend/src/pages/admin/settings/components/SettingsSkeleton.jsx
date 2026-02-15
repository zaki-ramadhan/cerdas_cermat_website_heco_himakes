import React from "react";
import { Card, CardHeader, CardContent } from "@/components/ui";

const SettingsSkeleton = () => {
    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="space-y-2">
                <div className="h-8 w-48 bg-zinc-200 rounded-md animate-pulse" />
                <div className="h-4 w-64 bg-zinc-100 rounded-md animate-pulse" />
            </div>
            <div className="grid gap-6">
                {[1, 2].map((i) => (
                    <Card key={i} className="border-zinc-200 shadow-sm">
                        <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 flex flex-row items-center gap-3 py-4">
                            <div className="w-10 h-10 bg-zinc-200 rounded-lg animate-pulse" />
                            <div className="space-y-1.5">
                                <div className="h-4 w-32 bg-zinc-200 rounded animate-pulse" />
                                <div className="h-3 w-48 bg-zinc-100 rounded animate-pulse" />
                            </div>
                        </CardHeader>
                        <CardContent className="p-6">
                            <div className="flex justify-between items-center gap-6">
                                <div className="space-y-2 flex-1">
                                    <div className="h-4 w-24 bg-zinc-200 rounded animate-pulse" />
                                    <div className="h-3 w-full max-w-sm bg-zinc-100 rounded animate-pulse" />
                                    <div className="h-3 w-3/4 bg-zinc-100 rounded animate-pulse" />
                                </div>
                                <div className="w-12 h-7 bg-zinc-200 rounded-full animate-pulse shrink-0" />
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
};

export default SettingsSkeleton;
