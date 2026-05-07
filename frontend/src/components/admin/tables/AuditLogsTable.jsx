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
    const normalizeActionKey = (action) => {
        const value = String(action || "").trim().toUpperCase();
        if (!value) return "";
        if (value === "MENGHAPUS PERMANEN" || value.includes("FORCE")) return "FORCE_DELETED";
        if (["CREATED", "CREATE", "MENAMBAH", "TAMBAH"].includes(value)) return "CREATED";
        if (["UPDATED", "UPDATE", "MENGUBAH", "UBAH", "EDIT"].includes(value)) return "UPDATED";
        if (["DELETED", "DELETE", "MENGHAPUS", "HAPUS"].includes(value)) return "DELETED";
        if (["RESTORED", "RESTORE", "MEMULIHKAN", "PULIHKAN"].includes(value)) return "RESTORED";
        if (["LOGIN", "MASUK"].includes(value)) return "LOGIN";
        if (["LOGOUT", "KELUAR"].includes(value)) return "LOGOUT";
        if (["SEND", "KIRIM"].includes(value)) return "SEND";
        if (["EXPORT", "EKSPOR"].includes(value)) return "EXPORT";
        return value;
    };

    const translateAction = (action) => {
        const normalized = normalizeActionKey(action);
        if (!normalized) return "";
        const map = {
            CREATED: "Tambah",
            UPDATED: "Ubah",
            DELETED: "Hapus",
            RESTORED: "Pulihkan",
            FORCE_DELETED: "Hapus Permanen",
            LOGIN: "Masuk",
            LOGOUT: "Keluar",
            DELETE: "Hapus",
            RESET: "Atur Ulang",
            SEND: "Kirim",
            EXPORT: "Ekspor",
        };
        return map[normalized] || normalized.replace(/_/g, ' ')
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
            User: "Pengguna",
            Setting: "Pengaturan",
            ExamResults: "Nilai",
            Violation: "Pelanggaran",
            ProctoringLog: "Log",
            ExamAttempt: "Ujian",
            AuditLog: "Log Audit"
        };
        return map[target] || target;
    };

    const translateField = (field) => {
        const fieldMap = {
            name: "Nama",
            description: "Deskripsi",
            code: "Kode",
            usage_limit: "Kuota",
            usage_count: "Jumlah Pemakaian",
            duration: "Durasi",
            is_active: "Status Aktif",
            expires_at: "Masa Berlaku",
            start_at: "Waktu Mulai",
            points: "Poin",
            question_text: "Isi Soal",
            category_id: "Kategori",
            email: "Email",
            role: "Role",
            avatar: "Foto",
            deleted_at: "Status Hapus",
            password: "Password",
            is_maintenance_mode: "Mode Pemeliharaan",
            maintenance_duration: "Durasi Pemeliharaan",
            maintenance_countdown: "Hitung Mundur Pemeliharaan",
            exam_time_windows: "Jadwal Sesi Ujian",
            is_exam_active: "Akses Ujian",
            violation_penalties: "Penalti Pelanggaran",
        };

        return fieldMap[field] || field.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const getActionColor = (actionKey) => {
        const act = normalizeActionKey(actionKey);
        if (act === "DELETED" || act === "FORCE_DELETED" || act.includes("DELETE")) return "bg-red-50 text-red-700 border-red-100";
        if (act === "CREATED" || act.includes("CREATE")) return "bg-emerald-50 text-emerald-700 border-emerald-100";
        if (act === "UPDATED" || act.includes("UPDATE") || act.includes("TOGGLE")) return "bg-amber-50 text-amber-700 border-amber-100";
        if (act === "RESTORED" || act.includes("RESTORE")) return "bg-emerald-50 text-emerald-700 border-emerald-100";
        if (act === "LOGIN" || act === "LOGOUT") return "bg-blue-50 text-blue-700 border-blue-100";
        if (act === "RESET") return "bg-purple-50 text-purple-700 border-purple-100";
        if (act === "SEND" || act === "EXPORT") return "bg-indigo-50 text-indigo-700 border-indigo-100";
        return "bg-zinc-50 text-zinc-700 border-zinc-100";
    };

    const renderDetails = (details, actionKey, targetKey) => {
        if (!details) return "-";

        try {
            const parsed = typeof details === 'string' ? JSON.parse(details) : details;
            const summary = typeof parsed?.summary === 'string' ? parsed.summary.trim() : "";
            const normalizedAction = normalizeActionKey(actionKey);
            const label = summary
                ? summary.replace(/^[^:]+:\s*/, '')
                : parsed.label || parsed.name || parsed.code || parsed.email || parsed.title || (parsed.id ? `#${parsed.id}` : null);
            const targetName = translateTarget(targetKey);
            const actionUpper = normalizedAction;
            const changedFields = Array.isArray(parsed?.fields)
                ? parsed.fields.filter(Boolean)
                : parsed?.attributes && typeof parsed.attributes === 'object'
                    ? Object.keys(parsed.attributes)
                    : [];
            const prettyFields = changedFields.map(translateField).join(", ");
            const shouldPreferSummary = Boolean(summary) && (
                targetKey === 'Setting' ||
                targetKey === 'ExamAttempt' ||
                changedFields.every((field) => ['value', 'attributes'].includes(String(field)))
            );

            let description = "";

            if (actionUpper === 'CREATED') {
                description = shouldPreferSummary
                    ? summary
                    : `Menambah ${targetName} baru${label ? `: ${label}` : ""}`;
            } else if (actionUpper === 'DELETED') {
                description = shouldPreferSummary
                    ? summary
                    : `Menghapus ${targetName} ke sampah${label ? `: ${label}` : ""}`;
            } else if (actionUpper === 'FORCE_DELETED') {
                description = shouldPreferSummary
                    ? summary
                    : `Menghapus ${targetName} secara permanen${label ? `: ${label}` : ""}`;
            } else if (actionUpper === 'RESTORED') {
                description = shouldPreferSummary
                    ? summary
                    : `Memulihkan ${targetName} dari sampah${label ? `: ${label}` : ""}`;
            } else if (actionUpper === 'UPDATED') {
                description = shouldPreferSummary
                    ? summary
                    : prettyFields
                    ? `Mengubah ${prettyFields} pada ${targetName}${label ? `: ${label}` : ""}`
                    : `Memperbarui data ${targetName}${label ? `: ${label}` : ""}`;
            } else if (actionUpper === 'LOGIN') {
                description = `Admin masuk ke sistem.`;
            } else if (actionUpper === 'LOGOUT') {
                description = `Admin keluar dari sistem.`;
            } else if (actionUpper === 'SEND') {
                description = summary || `Mengirim ${targetName.toLowerCase()}.`;
            } else if (actionUpper === 'EXPORT') {
                description = summary || `Mengekspor data ${targetName.toLowerCase()}.`;
            } else {
                description = summary || parsed.message || (typeof details === 'string' ? details : `Aktivitas pada ${targetName}`);
            }

            return (
                <span className="font-medium text-zinc-600" title={description}>
                    {description}
                </span>
            );
        } catch (e) {
            const d = String(details || "");
            const act = normalizeActionKey(actionKey);
            if (act === 'LOGIN') return <span className="text-zinc-600 font-medium">Admin masuk ke sistem.</span>;
            if (act === 'LOGOUT') return <span className="text-zinc-600 font-medium">Admin keluar dari sistem.</span>;
            if (d.includes('logged in')) return <span className="text-zinc-600 font-medium">Admin masuk ke sistem.</span>;
            if (d.includes('logged out')) return <span className="text-zinc-600 font-medium">Admin keluar dari sistem.</span>;
            return <span className="text-zinc-500">{d}</span>;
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
                        const actionKey = item.action_key || item.action;
                        const targetKey = item.target_key || item.target;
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
                                        getActionColor(actionKey)
                                    )}>
                                        {translateAction(String(actionKey || "").toUpperCase())}
                                    </span>
                                </TableTd>

                                <TableTd align="center">
                                    <span className="bg-zinc-100 text-zinc-600 px-2.5 py-0.5 rounded-full border border-zinc-200 text-[11px] font-semibold">
                                        {translateTarget(targetKey)}
                                    </span>
                                </TableTd>

                                <TableTd className="text-xs text-zinc-600 max-w-md">
                                    <EmptyStateWrapper>
                                        {renderDetails(item.details, actionKey, targetKey)}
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
