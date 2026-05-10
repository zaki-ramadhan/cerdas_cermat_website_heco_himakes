import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { cn, isPastDateTime } from '@/utils/utils';

const EXAM_STATUS_MAP = {
    in_progress: { text: "Sedang Ujian", color: "bg-blue-50 text-blue-700 border-blue-100" },
    submitted: { text: "Selesai", color: "bg-green-50 text-green-700 border-green-100" },
    forced_submitted: { text: "Selesai Otomatis", color: "bg-amber-50 text-amber-700 border-amber-100" },
    cheated: { text: "Diskualifikasi", color: "bg-red-50 text-red-700 border-red-100" },
    default: { text: "Belum Ujian", color: "bg-zinc-100 text-zinc-500 border-zinc-200" }
};

const PARTICIPANT_STATUS_MAP = {
    verified: { text: "Terverifikasi", color: "bg-green-50 text-green-700 border-green-100" },
    unverified: { text: "Belum Verifikasi", color: "bg-zinc-100 text-zinc-500 border-zinc-200" },
    submitted: { text: "Selesai", color: "bg-green-50 text-green-700 border-green-100" },
    in_progress: { text: "Mengerjakan", color: "bg-blue-50 text-blue-700 border-blue-100" },
    forced_submitted: { text: "Selesai Otomatis", color: "bg-amber-50 text-amber-700 border-amber-100" },
    cheated: { text: "Diskualifikasi", color: "bg-red-50 text-red-700 border-red-100" },
    default: { text: "Belum Ujian", color: "bg-zinc-100 text-zinc-500 border-zinc-200" }
};

const VIOLATION_TYPE_MAP = {
    tab_switch: { text: "Pindah Tab", color: "bg-red-50 text-red-700 border-red-200" },
    fullscreen_exit: { text: "Keluar Layar Penuh", color: "bg-orange-50 text-orange-700 border-orange-200" },
    window_blur: { text: "Buka Aplikasi Lain", color: "bg-amber-50 text-amber-700 border-amber-200" },
    window_blur_start: { text: "Buka Aplikasi Lain", color: "bg-amber-50 text-amber-700 border-amber-200" },
    window_blur_end: { text: "Kembali ke Ujian", color: "bg-green-50 text-green-700 border-green-200" },
    window_blur_return: { text: "Kembali ke Ujian", color: "bg-green-50 text-green-700 border-green-200" },
    tab_switch_return: { text: "Kembali ke Ujian", color: "bg-green-50 text-green-700 border-green-200" },
    absent_timeout: { text: "Terlalu Lama Pergi", color: "bg-red-600 text-white border-red-700 shadow-sm" },
    periodic_snapshot: { text: "Snapshot Kamera", color: "bg-blue-50 text-blue-700 border-blue-200" },
    copy_paste_detected: { text: "Copy-Paste", color: "bg-zinc-100 text-zinc-700 border-zinc-200" },
    full_recording_evidence: { text: "Video Bukti", color: "bg-purple-50 text-purple-700 border-purple-200" },
    session_recording_evidence: { text: "Rekaman Sesi", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
    low_light: { text: "Pencahayaan Kurang", color: "bg-amber-50 text-amber-800 border-amber-200" },
    camera_error: { text: "Kamera Mati", color: "bg-red-50 text-red-700 border-red-200" },
    disqualified: { text: "Diskualifikasi", color: "bg-red-600 text-white border-red-700" }
};

export const StatusBadge = ({ type, status, category, usage, limit, isActive = true, expiresAt = null }) => {
    let content = { text: "", color: "" };
    const normalizedStatus = status === 'disqualified' ? 'cheated' : status;

    switch (type) {
        case 'exam':
            content = EXAM_STATUS_MAP[normalizedStatus] || EXAM_STATUS_MAP.default;
            break;

        case 'participants':
        case 'dashboard':
            content = PARTICIPANT_STATUS_MAP[normalizedStatus] || PARTICIPANT_STATUS_MAP.default;
            break;

        case 'access-codes': {
            const isFull = limit > 0 && usage >= limit;
            const isExpired = expiresAt && isPastDateTime(expiresAt);

            if (!isActive) {
                content = { text: "Dinonaktifkan", color: "bg-zinc-100 text-zinc-500 border-zinc-200" };
            } else if (isExpired) {
                content = { text: "Kadaluarsa", color: "bg-amber-50 text-amber-700 border-amber-100" };
            } else if (isFull) {
                content = { text: "Kuota Penuh", color: "bg-red-50 text-red-700 border-red-100" };
            } else {
                content = { text: "Siap Pakai", color: "bg-green-50 text-green-700 border-green-100" };
            }
            break;
        }

        case 'admins':
            if (status === 'super_admin') {
                content = { text: "Super Admin", color: "bg-purple-50 text-purple-700 border-purple-100" };
            } else {
                content = { text: "Administrator", color: "bg-indigo-50 text-indigo-700 border-indigo-100" };
            }
            break;

        case 'violation-indicator':
            content = {
                text: <AlertTriangle size={14} strokeWidth={2.5} />,
                color: "bg-red-50 text-red-700 border-red-100"
            };
            break;

        case 'questions':
            content = { text: category || "-", color: "bg-zinc-100 text-zinc-600 border-zinc-200" };
            break;

        case 'violations':
            content = VIOLATION_TYPE_MAP[normalizedStatus] || {
                text: (normalizedStatus?.replace(/_/g, ' ') || "Kejadian").replace(/^\w/, (c) => c.toUpperCase()),
                color: "bg-zinc-100 text-zinc-600 border-zinc-200"
            };
            break;

        case 'trash':
            content = { text: "Terhapus", color: "bg-red-50 text-red-600 border-red-200" };
            break;

        default:
            content = { text: status || "-", color: "bg-zinc-100 text-zinc-500 border-zinc-200" };
    }

    return (
        <span className={cn(
            "inline-flex items-center justify-center font-medium whitespace-nowrap transition-all",
            type === 'violation-indicator' ? "p-1.5 rounded-full border" : "px-2 py-0.5 rounded-full border text-xs",
            content.color
        )}>
            {content.text}
        </span>
    );
};
