import React from 'react';
import { cn } from "@/utils/utils";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";

const AuditLogsTable = ({
    data = [],
    currentPage,
    itemsPerPage
}) => {
    const translateAction = (action) => {
        const map = {
            CREATE: "Menambah",
            UPDATE: "Mengubah",
            DELETE: "Menghapus",
            LOGIN: "Masuk",
            LOGOUT: "Keluar",
            RESET: "Mereset",
            SEND: "Mengirim",
            EXPORT: "Ekspor",
            TOGGLE: "Ubah Status",
            EMAIL_FAILED: "Gagal Email",
            DELETE_FAILED: "Gagal Hapus",
        };
        return map[action] || action;
    };

    const translateTarget = (target) => {
        const map = {
            Category: "Kategori",
            Question: "Soal",
            AccessCode: "Kode Akses",
            Participant: "Peserta",
            Admin: "Admin",
            Settings: "Pengaturan",
            ExamResults: "Hasil Ujian",
            Violation: "Pelanggaran",
        };
        return map[target] || target;
    };

    return (
        <table className="w-full border-collapse">
            <thead>
                <tr className="text-xs border-b border-zinc-100">
                    <th className="px-2 py-4 w-12 text-center text-zinc-400 font-bold text-sm">No</th>
                    <th className="px-6 py-4 w-[180px] font-bold text-zinc-500 text-left">Waktu</th>
                    <th className="px-6 py-4 min-w-[150px] font-bold text-zinc-500 text-left">Admin</th>
                    <th className="px-6 py-4 w-[120px] font-bold text-zinc-500 text-center">Aksi</th>
                    <th className="px-6 py-4 w-[150px] font-bold text-zinc-500 text-center">Target</th>
                    <th className="px-6 py-4 min-w-[250px] font-bold text-zinc-500 text-left">Detail</th>
                </tr>
            </thead>
            <tbody>
                {data.map((item, index) => {
                    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
                    return (
                        <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors text-zinc-700 border-b border-zinc-100">
                            <td className="px-2 py-4 text-center text-sm text-zinc-400 font-bold w-12">{rowNumber}</td>
                            <td className="px-6 py-4 text-xs text-zinc-500 font-medium">
                                {new Date(item.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                            </td>
                            <td className="px-6 py-4 font-semibold text-sm text-zinc-900">
                                <EmptyStateWrapper>
                                    {item.user?.name}
                                </EmptyStateWrapper>
                            </td>
                            <td className="px-6 py-4 text-center">
                                <span className={cn(
                                    "inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize",
                                    item.action.includes("DELETE") ? "bg-red-50 text-red-700 border-red-100" :
                                    item.action.includes("CREATE") ? "bg-green-50 text-green-700 border-green-100" :
                                    "bg-blue-50 text-blue-700 border-blue-100",
                                )}>
                                    {translateAction(item.action)}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                                <span className="bg-zinc-100 text-zinc-600 px-2.5 py-0.5 rounded-full border border-zinc-200 text-[11px] font-semibold capitalize">
                                    {translateTarget(item.target)}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-xs text-zinc-600 truncate max-w-xs" title={item.details}>
                                <EmptyStateWrapper>
                                    {item.details}
                                </EmptyStateWrapper>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
};

export default AuditLogsTable;
