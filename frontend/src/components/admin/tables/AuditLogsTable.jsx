import React from 'react';
import { cn, formatDateTime } from "@/utils/utils";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";
import TableTh from "@/components/admin/TableTh";
import TableTd from "@/components/admin/TableTd";
import { Info } from "lucide-react";
import { Tooltip } from "@/components/ui";

import TableSkeleton from "@/components/admin/TableSkeleton";

const AuditLogsTable = ({
    data = [],
    isLoading = false,
    currentPage,
    itemsPerPage
}) => {
    const formatLabel = (str) => {
        if (!str) return "";
        return str.toLowerCase()
            .split(/[_\s]+/)
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");
    };

    const translateAction = (action) => {
        if (!action) return "";
        return action.replace(/_/g, ' ')
            .toLowerCase()
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    const translateTarget = (target) => {
        const map = {
            Category: "Kategori",
            Question: "Soal",
            AccessCode: "Kode Akses",
            Participant: "Peserta",
            User: "Admin",
            Settings: "Pengaturan",
            ExamResults: "Nilai",
            Violation: "Pelanggaran",
            ProctoringLog: "Log",
            ExamAttempt: "Ujian",
            AuditLog: "Log Audit"
        };
        return map[target] || target;
    };

    const getActionColor = (action) => {
        const act = action.toUpperCase();
        if (act.includes("DELETE") || act.includes("FAILED")) return "bg-red-50 text-red-700 border-red-100";
        if (act.includes("CREATE") || act.includes("CREATED")) return "bg-emerald-50 text-emerald-700 border-emerald-100";
        if (act.includes("UPDATE") || act.includes("UPDATED") || act.includes("TOGGLE")) return "bg-amber-50 text-amber-700 border-amber-100";
        if (act.includes("RESTORED")) return "bg-emerald-50 text-emerald-700 border-emerald-100";
        if (act.includes("LOGIN") || act.includes("LOGOUT")) return "bg-blue-50 text-blue-700 border-blue-100";
        if (act.includes("RESET")) return "bg-purple-50 text-purple-700 border-purple-100";
        if (act.includes("SEND") || act.includes("EXPORT")) return "bg-indigo-50 text-indigo-700 border-indigo-100";
        return "bg-zinc-50 text-zinc-700 border-zinc-100";
    };

    const renderDetails = (details, action, target) => {
        if (!details) return "-";

        try {
            const parsed = JSON.parse(details);
            const label = parsed.label || `#${parsed.id || '?'}`;
            const targetName = translateTarget(target);

            let description = "";
            const actionLower = action.toLowerCase();

            if (actionLower === 'created') {
                description = `Menambah ${targetName} baru: ${label}`;
            } else if (actionLower === 'deleted') {
                description = `Menghapus ${targetName}: ${label}`;
            } else if (actionLower === 'restored') {
                description = `Memulihkan ${targetName}: ${label}`;
            } else if (actionLower === 'updated') {
                const changes = parsed.attributes ? Object.keys(parsed.attributes) : [];
                if (changes.length > 0) {
                    const fields = changes.map(f => {
                        const fieldMap = {
                            name: "Nama",
                            description: "Deskripsi",
                            code: "Kode",
                            usage_limit: "Kuota",
                            duration: "Durasi",
                            is_active: "Status",
                            expires_at: "Masa Berlaku",
                            points: "Bobot",
                            question_text: "Teks Soal",
                            category_id: "Kategori",
                            email: "Email",
                            role: "Hak Akses",
                            avatar: "Foto"
                        };
                        return fieldMap[f] || f.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                    }).join(", ");
                    description = `Mengubah ${fields} pada ${targetName}: ${label}`;
                } else {
                    description = `Memperbarui ${targetName}: ${label}`;
                }
            } else {
                description = details.startsWith('{') ? `Aktivitas pada ${targetName} ${label}` : details;
            }

            return (
                <span className="font-medium text-zinc-600 line-clamp-1" title={description}>
                    {description}
                </span>
            );
        } catch (e) {
            return <span className="text-zinc-500">{details}</span>;
        }
    };

    return (
        <table className="w-full border-collapse">
            <thead>
                <tr className="border-b border-zinc-100">
                    <TableTh width="48px" className="px-2 text-zinc-400 font-bold">No</TableTh>
                    <TableTh width="180px">Waktu</TableTh>
                    <TableTh align="left" minWidth="150px">Admin</TableTh>
                    <TableTh width="120px">Aksi</TableTh>
                    <TableTh width="150px">Target</TableTh>
                    <TableTh align="left" minWidth="300px">Detail Aktivitas</TableTh>
                </tr>
            </thead>
            <tbody>
                {isLoading && data.length === 0 ? (
                    <TableSkeleton rows={itemsPerPage || 10} cols={6} />
                ) : (
                    data.map((item, index) => {
                        return (
                            <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors text-zinc-700 border-b border-zinc-100">
                                <TableTd.Number
                                    index={index}
                                    currentPage={currentPage}
                                    itemsPerPage={itemsPerPage}
                                />

                                <TableTd align="center" className="text-xs text-zinc-500 font-medium whitespace-nowrap">
                                    <EmptyStateWrapper>
                                        {formatDateTime(item.created_at)}
                                    </EmptyStateWrapper>
                                </TableTd>

                                <TableTd className="font-semibold text-sm text-zinc-900">
                                    <EmptyStateWrapper>
                                        {item.user?.name}
                                    </EmptyStateWrapper>
                                </TableTd>

                                <TableTd align="center">
                                    <span className={cn(
                                        "inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                                        getActionColor(item.action)
                                    )}>
                                        {translateAction(item.action)}
                                    </span>
                                </TableTd>

                                <TableTd align="center">
                                    <span className="bg-zinc-100 text-zinc-600 px-2.5 py-0.5 rounded-full border border-zinc-200 text-[11px] font-semibold">
                                        {translateTarget(item.target)}
                                    </span>
                                </TableTd>

                                <TableTd className="text-xs text-zinc-600 max-w-md">
                                    <EmptyStateWrapper>
                                        {renderDetails(item.details, item.action, item.target)}
                                    </EmptyStateWrapper>
                                </TableTd>
                            </tr>
                        );
                    })
                )}
            </tbody>
        </table>
    );
};

export default AuditLogsTable;
