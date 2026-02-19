import React from 'react';
import { cn, formatDateTime } from "@/utils/utils";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";
import TableTh from "@/components/admin/TableTh";
import TableTd from "@/components/admin/TableTd";

import TableSkeleton from "@/components/admin/TableSkeleton";

const AuditLogsTable = ({
    data = [],
    isLoading = false,
    currentPage,
    itemsPerPage
}) => {
    const formatLabel = (str) => {
        if (!str) return "";
        // Jika snake_case atau UPPER_CASE, ubah ke Title Case
        return str.toLowerCase()
            .split(/[_\s]+/)
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");
    };

    const translateAction = (action) => {
        const map = {
            CREATE: "Tambah",
            UPDATE: "Ubah",
            DELETE: "Hapus",
            LOGIN: "Masuk",
            LOGOUT: "Keluar",
            RESET: "Reset",
            SEND: "Kirim",
            EXPORT: "Ekspor",
            TOGGLE: "Status",
            BULK_DELETE: "Hapus Masal",
            BULK_RESET: "Reset Masal",
            EMAIL_FAILED: "Email Gagal",
            DELETE_FAILED: "Hapus Gagal",
        };
        return map[action] || formatLabel(action);
    };

    const translateTarget = (target) => {
        const map = {
            Category: "Kategori",
            Question: "Soal",
            AccessCode: "Kode Akses",
            Participant: "Peserta",
            User: "Administrator",
            Admin: "Admin",
            Settings: "Sistem",
            ExamResults: "Hasil Ujian",
            Violation: "Pelanggaran",
            ProctoringLog: "Log Pelanggaran",
            ExamAttempt: "Sesi Ujian",
        };
        return map[target] || formatLabel(target);
    };

    const getActionColor = (action) => {
        if (action.includes("DELETE") || action.includes("FAILED")) return "bg-red-50 text-red-700 border-red-100";
        if (action.includes("CREATE")) return "bg-emerald-50 text-emerald-700 border-emerald-100";
        if (action.includes("UPDATE") || action.includes("TOGGLE")) return "bg-amber-50 text-amber-700 border-amber-100";
        if (action.includes("LOGIN") || action.includes("LOGOUT")) return "bg-blue-50 text-blue-700 border-blue-100";
        if (action.includes("RESET")) return "bg-purple-50 text-purple-700 border-purple-100";
        if (action.includes("SEND") || action.includes("EXPORT")) return "bg-indigo-50 text-indigo-700 border-indigo-100";
        return "bg-zinc-50 text-zinc-700 border-zinc-100";
    };

    return (
        <table className="w-full border-collapse">
            <thead>
                <tr className="border-b border-zinc-100">
                    <TableTh width="48px" className="px-2 text-zinc-400 font-bold">No</TableTh>
                    <TableTh width="200px">Waktu</TableTh>
                    <TableTh align="left" minWidth="150px">Admin</TableTh>
                    <TableTh width="120px">Aksi</TableTh>
                    <TableTh width="150px">Target</TableTh>
                    <TableTh align="left" minWidth="250px">Detail</TableTh>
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

                                <TableTd className="text-xs text-zinc-600 truncate max-w-xs" title={item.details}>
                                    <EmptyStateWrapper>
                                        {item.details}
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
