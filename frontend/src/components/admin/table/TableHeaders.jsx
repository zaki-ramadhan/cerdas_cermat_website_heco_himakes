import React from "react";
import { Tooltip } from "@/components/ui";

const TableHeaders = ({ activeTab, violationViewMode, isBulkMode, isAllSelected, onSelectAll, dataIds }) => {
    
    const CheckboxHeader = () => (
        isBulkMode ? (
            <th className="w-14 pl-4 pr-2 py-4 text-center">
                <div className="flex items-center justify-center">
                    <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={() => onSelectAll(dataIds, !isAllSelected)}
                        className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer transition-all"
                    />
                </div>
            </th>
        ) : null
    );

    const NoHeader = () => (
        <th className="px-2 py-4 w-12 text-center text-zinc-400 font-bold text-sm">No</th>
    );

    if (activeTab === "participants" || activeTab === "dashboard") {
        return (
            <tr className="text-xs">
                <CheckboxHeader />
                <NoHeader />
                <th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Peserta</th>
                <th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Email</th>
                <th className="px-6 py-4 min-w-[120px] font-semibold text-zinc-500 text-center">Kode Akses</th>
                <th className="px-6 py-4 min-w-[150px] font-semibold text-zinc-500 text-center">Status</th>
                <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Pelanggaran</th>
                <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Skor</th>
                <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Waktu Selesai</th>
                <th className="px-6 py-4 w-[140px] text-center font-semibold text-zinc-500">Aksi</th>
            </tr>
        );
    }

    if (activeTab === "admins") {
        return (
            <tr className="text-xs">
                <CheckboxHeader />
                <NoHeader />
                <th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Administrator</th>
                <th className="px-6 py-4 min-w-[250px] font-semibold text-zinc-500 text-left">Email</th>
                <th className="px-6 py-4 w-[150px] font-semibold text-zinc-500 text-center">Peran</th>
                <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Dibuat</th>
                <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Diperbarui</th>
                <th className="px-6 py-4 w-[140px] text-center font-semibold text-zinc-500">Aksi</th>
            </tr>
        );
    }

    if (activeTab === "results") {
        return (
            <tr className="text-xs">
                <CheckboxHeader />
                <NoHeader />
                <th className="px-2 py-4 w-12 text-center text-zinc-400 font-semibold">Rank</th>
                <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Nama Peserta</th>
                <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Email</th>
                <th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">Skor</th>
                <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Benar/Total</th>
                <th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">Durasi</th>
                <th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">Pelanggaran</th>
                <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Waktu Selesai</th>
                <th className="px-6 py-4 w-[100px] text-center font-semibold text-zinc-500">Aksi</th>
            </tr>
        );
    }

    if (activeTab === "questions") {
        return (
            <tr className="text-xs">
                <CheckboxHeader />
                <NoHeader />
                <th className="px-4 py-4 min-w-[300px] font-semibold text-zinc-500 text-left">Pertanyaan</th>
                <th className="px-4 py-4 w-[180px] font-semibold text-zinc-500 text-center">Kategori</th>
                <th className="px-4 py-4 w-[140px] text-center font-semibold text-zinc-500">Aksi</th>
            </tr>
        );
    }

    if (activeTab === "categories") {
        return (
            <tr className="text-xs">
                <CheckboxHeader />
                <NoHeader />
                <th className="px-6 py-4 min-w-[250px] font-semibold text-zinc-500 text-left">Nama Kategori</th>
                <th className="px-6 py-4 w-[150px] font-semibold text-center text-zinc-500">Total Soal</th>
                <th className="px-6 py-4 w-[150px] font-semibold text-center text-zinc-500">Rata-rata</th>
                <th className="px-6 py-4 w-[150px] text-center font-semibold text-zinc-500">Aksi</th>
            </tr>
        );
    }

    if (activeTab === "violations") {
        if (violationViewMode === "summary") {
            return (
                <tr className="text-xs">
                    <CheckboxHeader />
                    <NoHeader />
                    <th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Nama Peserta</th>
                    <th className="px-4 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Email</th>
                    <th className="px-4 py-4 w-[150px] font-semibold text-center text-zinc-500">Total Pelanggaran</th>
                    <th className="px-4 py-4 w-[120px] font-semibold text-center text-zinc-500">Status Sesi</th>
                    <th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Waktu Terakhir</th>
                    <th className="px-4 py-4 w-[100px] text-center font-semibold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        return (
            <tr className="text-xs">
                <CheckboxHeader />
                <NoHeader />
                <th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Nama Peserta</th>
                <th className="px-4 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Email</th>
                <th className="px-4 py-4 w-[150px] font-semibold text-zinc-500 text-center">Jenis</th>
                <th className="px-4 py-4 w-[120px] font-semibold text-zinc-500 text-center">Waktu</th>
                <th className="px-4 py-4 w-[80px] font-semibold text-center text-zinc-500">Bukti</th>
                <th className="px-4 py-4 w-[100px] text-center font-semibold text-zinc-500">Aksi</th>
            </tr>
        );
    }

    if (activeTab === "audit-logs") {
        return (
            <tr className="text-xs">
                <NoHeader />
                <th className="px-6 py-4 w-[180px] font-bold text-zinc-500 text-left">Waktu</th>
                <th className="px-6 py-4 min-w-[150px] font-bold text-zinc-500 text-left">Admin</th>
                <th className="px-6 py-4 w-[120px] font-bold text-zinc-500 text-center">Aksi</th>
                <th className="px-6 py-4 w-[150px] font-bold text-zinc-500 text-center">Target</th>
                <th className="px-6 py-4 min-w-[250px] font-bold text-zinc-500 text-left">Detail</th>
            </tr>
        );
    }

    // Access Codes (Default)
    return (
        <tr className="text-xs">
            <CheckboxHeader />
            <NoHeader />
            <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Kode Akses</th>
            <th className="px-6 py-4 w-[120px] font-semibold text-zinc-500 text-center">Durasi</th>
            <th className="px-6 py-4 w-[180px] font-semibold text-zinc-500 text-center">Berakhir Pada</th>
            <th className="px-6 py-4 w-[150px] font-semibold text-zinc-500 text-center group cursor-help">
                <Tooltip content="Status berdasarkan masa berlaku & kuota penggunaan" side="top">
                    <span className="border-b border-dashed border-zinc-400">Validitas</span>
                </Tooltip>
            </th>
            <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Penggunaan</th>
            <th className="px-6 py-4 w-[120px] text-center font-semibold text-zinc-500">Aksi</th>
        </tr>
    );
};

export default TableHeaders;
