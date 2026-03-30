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
        const map = {
            created: "Tambah",
            updated: "Ubah",
            deleted: "Hapus",
            restored: "Pulihkan",
            forceDeleted: "Hapus Permanen",
            LOGIN: "Masuk",
            LOGOUT: "Keluar",
            DELETE: "Hapus",
            RESET: "Atur Ulang"
        };
        return map[action] || action.replace(/_/g, ' ')
            .toLowerCase()
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    const translateTarget = (target) => {
        const map = {
            Category: "Kategori",
            Question: "Soal",
            Option: "Pilihan Jawaban",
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
        const act = action.toLowerCase();
        if (act.includes("delete") || act.includes("failed")) return "bg-red-50 text-red-700 border-red-100";
        if (act.includes("create")) return "bg-emerald-50 text-emerald-700 border-emerald-100";
        if (act.includes("update") || act.includes("toggle")) return "bg-amber-50 text-amber-700 border-amber-100";
        if (act.includes("restored")) return "bg-emerald-50 text-emerald-700 border-emerald-100";
        if (act.includes("login") || act.includes("logout")) return "bg-blue-50 text-blue-700 border-blue-100";
        if (act.includes("reset")) return "bg-purple-50 text-purple-700 border-purple-100";
        if (act.includes("send") || act.includes("export")) return "bg-indigo-50 text-indigo-700 border-indigo-100";
        return "bg-zinc-50 text-zinc-700 border-zinc-100";
    };

    const renderDetails = (details, action, target) => {
        if (!details) return "-";

        try {
            const parsed = typeof details === 'string' ? JSON.parse(details) : details;
            const label = parsed.label || `#${parsed.id || '?'}`;
            const targetName = translateTarget(target);

            let description = "";
            const actionLower = action.toLowerCase();

            if (actionLower === 'created') {
                description = `Menambah ${targetName} baru: ${label}`;
            } else if (actionLower === 'deleted') {
                description = `Menghapus ${targetName} ke sampah: ${label}`;
            } else if (actionLower === 'forcedeleted') {
                description = `Menghapus ${targetName} secara permanen: ${label}`;
            } else if (actionLower === 'restored') {
                description = `Memulihkan ${targetName} dari sampah: ${label}`;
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
                            is_active: "Status Aktif",
                            expires_at: "Masa Berlaku",
                            points: "Poin",
                            question_text: "Teks Soal",
                            category_id: "Kategori",
                            email: "Email",
                            role: "Hak Akses",
                            avatar: "Foto",
                            deleted_at: "Status Hapus",
                            password: "Password",
                            is_maintenance_mode: "Mode Pemeliharaan",
                            maintenance_duration: "Durasi Pemeliharaan",
                            is_exam_active: "Status Ujian",
                        };
                        return fieldMap[f] || f.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                    }).join(", ");
                    description = `Mengubah ${fields} pada ${targetName}: ${label}`;
                } else {
                    description = `Memperbarui data ${targetName}: ${label}`;
                }
            } else {
                description = (typeof details === 'string' && details.startsWith('{')) 
                    ? `Aktivitas pada ${targetName} ${label}` 
                    : (parsed.message || details);
            }

            return (
                <span className="font-medium text-zinc-600" title={description}>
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
