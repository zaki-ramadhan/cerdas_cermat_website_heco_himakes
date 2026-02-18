import React from 'react';
import { cn, formatDateTime } from "@/utils/utils";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";
import TableTh from "@/components/admin/TableTh";
import TableTd from "@/components/admin/TableTd";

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
                {data.map((item, index) => {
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
                                    "inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize",
                                    item.action.includes("DELETE") ? "bg-red-50 text-red-700 border-red-100" :
                                    item.action.includes("CREATE") ? "bg-green-50 text-green-700 border-green-100" :
                                    "bg-blue-50 text-blue-700 border-blue-100",
                                )}>
                                    {translateAction(item.action)}
                                </span>
                            </TableTd>

                            <TableTd align="center">
                                <span className="bg-zinc-100 text-zinc-600 px-2.5 py-0.5 rounded-full border border-zinc-200 text-[11px] font-semibold capitalize">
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
                })}
            </tbody>
        </table>
    );
};

export default AuditLogsTable;
