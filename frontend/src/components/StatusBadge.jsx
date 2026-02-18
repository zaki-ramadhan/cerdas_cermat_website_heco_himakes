import React from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';

import { cn } from '@/utils/utils';

export const StatusBadge = ({ type, status, category, usage, limit, isActive = true, expiresAt = null }) => {
    let text = "Tersedia";
    let colorClass = "bg-zinc-100 text-zinc-500 border-zinc-200";

    if (type === 'participants' || type === 'dashboard') {
        if (status === 'verified') {
            text = "Terverifikasi"; colorClass = "bg-green-50 text-green-700 border-green-100";
        } else if (status === 'unverified') {
            text = "Belum Verifikasi"; colorClass = "bg-zinc-100 text-zinc-500 border-zinc-200";
        } else if (status === 'submitted') {
            text = "Selesai"; colorClass = "bg-green-50 text-green-700 border-green-100";
        } else if (status === 'in_progress') {
            text = "Mengerjakan"; colorClass = "bg-blue-50 text-blue-700 border-blue-100";
        } else if (status === 'forced_submitted') {
            text = "Selesai Otomatis"; colorClass = "bg-amber-50 text-amber-700 border-amber-100";
        } else if (status === 'cheated') {
            text = "Diskualifikasi"; colorClass = "bg-red-50 text-red-700 border-red-100";
        } else {
            text = "Belum Ujian"; colorClass = "bg-zinc-100 text-zinc-500 border-zinc-200";
        }
    } else if (type === 'access-codes') {
        const isFull = limit > 0 && usage >= limit;
        const isExpired = expiresAt && new Date(expiresAt) <= new Date();

        if (!isActive) {
            text = "Dinonaktifkan"; colorClass = "bg-zinc-100 text-zinc-500 border-zinc-200";
        } else if (isExpired) {
            text = "Kadaluarsa"; colorClass = "bg-amber-50 text-amber-700 border-amber-100";
        } else if (isFull) {
            text = "Kuota Penuh"; colorClass = "bg-red-50 text-red-700 border-red-100";
        } else {
            text = "Siap Pakai"; colorClass = "bg-green-50 text-green-700 border-green-100";
        }
    } else if (type === 'admins') {
        text = "Administrator"; colorClass = "bg-indigo-50 text-indigo-700 border-indigo-100";
    } else if (type === 'violation-indicator') {
        // Gunakan ikon yang sama (AlertTriangle) dan warna merah untuk semua jenis pelanggaran
        text = <AlertTriangle size={13} strokeWidth={2.5} />;
        colorClass = "bg-red-50 text-red-700 border-red-100";
    } else if (type === 'questions') {
        text = category || "-";
        colorClass = "bg-zinc-100 text-zinc-600 border-zinc-200";
    } else if (type === 'violations') {
        switch (status) {
            case 'tab_switch':
                text = "Pindah Tab"; colorClass = "bg-red-50 text-red-700 border-red-200";
                break;
            case 'fullscreen_exit':
                text = "Keluar Layar Penuh"; colorClass = "bg-orange-50 text-orange-700 border-orange-200";
                break;
            case 'window_blur':
            case 'window_blur_start':
            case 'Meninggalkan Tab':
                text = "Buka Aplikasi Lain"; colorClass = "bg-amber-50 text-amber-700 border-amber-200";
                break;
            case 'window_blur_end':
            case 'window_blur_return':
            case 'Kembali ke Tab':
                text = "Kembali ke Ujian"; colorClass = "bg-green-50 text-green-700 border-green-200";
                break;
            case 'periodic_snapshot':
                text = "Snapshot Kamera"; colorClass = "bg-blue-50 text-blue-700 border-blue-200";
                break;
            case 'copy_paste_detected':
                text = "Copy-Paste"; colorClass = "bg-zinc-100 text-zinc-700 border-zinc-200";
                break;
            default:
                // Fallback cerdas: Kapitalisasi huruf pertama
                const rawText = status?.replace(/_/g, ' ') || "Kejadian";
                text = rawText.charAt(0).toUpperCase() + rawText.slice(1);
                colorClass = "bg-zinc-100 text-zinc-600 border-zinc-200";
        }
    }

    return (
        <span className={cn(
            "inline-flex items-center justify-center font-medium whitespace-nowrap transition-all",
            type === 'violation-indicator' ? "p-1.5 rounded-full border" : "px-2 py-0.5 rounded-full border text-xs",
            colorClass
        )}>
            {text}
        </span>
    );
};
