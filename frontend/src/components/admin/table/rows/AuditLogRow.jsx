import React from "react";
import { cn } from "@/utils/utils";
import MathContent from "@/components/MathContent";

const AuditLogRow = ({ item, index, currentPage, itemsPerPage }) => {
    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;

    const translateAction = (action) => {
        const normalized = action.toUpperCase();
        const map = {
            CREATE: "Menambah", UPDATE: "Mengubah", DELETE: "Menghapus",
            LOGIN: "Masuk", LOGOUT: "Keluar", RESET: "Mereset",
            SEND: "Mengirim", EXPORT: "Ekspor", TOGGLE: "Ubah Status",
            EMAIL_FAILED: "Gagal Email", DELETE_FAILED: "Gagal Hapus",
            BULK_DELETE: "Hapus Massal", BULK_RESET: "Reset Massal"
        };
        return map[normalized] || action;
    };

    const translateTarget = (target) => {
        const map = {
            Category: "Kategori", Question: "Soal", AccessCode: "Kode Akses",
            Participant: "Peserta", Admin: "Admin", Settings: "Pengaturan",
            ExamResults: "Hasil Ujian", Violation: "Pelanggaran",
            admin: "Admin", participants: "Peserta", questions: "Soal", categories: "Kategori"
        };
        return map[target] || target;
    };

    const getActionColor = (action) => {
        const act = action.toUpperCase();
        if (act.includes('DELETE') || act.includes('FAILED')) return "bg-red-50 text-red-700 border-red-100";
        if (act.includes('CREATE') || act.includes('SEND')) return "bg-green-50 text-green-700 border-green-100";
        if (act.includes('UPDATE') || act.includes('RESET') || act.includes('TOGGLE')) return "bg-amber-50 text-amber-700 border-amber-100";
        return "bg-blue-50 text-blue-700 border-blue-100";
    };

    const sanitizeAuditText = (value) => {
        if (value == null) return "-";

        const text = String(value);
        if (!text) return "-";

        if (typeof window === "undefined" || typeof document === "undefined") {
            return text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() || "-";
        }

        const parser = document.createElement("textarea");
        parser.innerHTML = text;

        const plainText = parser.value
            .replace(/<[^>]*>/g, " ")
            .replace(/\u00a0/g, " ")
            .replace(/\s+/g, " ")
            .trim();

        return plainText || "-";
    };

    const parseDetails = (details) => {
        if (!details || typeof details !== "string") return { summary: sanitizeAuditText(details || "-") };

        try {
            const parsed = JSON.parse(details);
            if (parsed && typeof parsed === "object") {
                const summary = parsed.summary
                    || parsed.message
                    || parsed.label
                    || parsed.name
                    || parsed.code
                    || parsed.email
                    || "-";
                const fields = Array.isArray(parsed.fields) && parsed.fields.length > 0
                    ? ` Field: ${parsed.fields.join(", ")}.`
                    : "";
                return { summary: sanitizeAuditText(`${summary}${fields}`.trim()) };
            }
        } catch (e) {
            // ignore malformed legacy details
        }

        return { summary: sanitizeAuditText(details) };
    };

    const detailText = parseDetails(item.details).summary;

    return (
        <tr className="hover:bg-zinc-50/50 transition-colors text-zinc-700 border-b border-zinc-100">
            <td className="px-2 py-4 text-center text-sm text-zinc-400 font-bold w-12">{rowNumber}</td>
            
            <td className="px-6 py-4 text-xs text-zinc-500 font-medium">
                {new Date(item.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
            </td>
            
            <td className="px-6 py-4 font-semibold text-sm text-zinc-900">{item.user?.name || "Unknown"}</td>
            
            <td className="px-6 py-4 text-center">
                <span className={cn(
                    "inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize",
                    getActionColor(item.action)
                )}>
                    {translateAction(item.action)}
                </span>
            </td>
            
            <td className="px-6 py-4 text-center">
                <span className="bg-zinc-100 text-zinc-600 px-2.5 py-0.5 rounded-full border border-zinc-200 text-[11px] font-semibold capitalize">
                    {translateTarget(item.target)}
                </span>
            </td>
            
            <td className="px-6 py-4 text-xs text-zinc-600 max-w-sm leading-relaxed" title={detailText}>
                <MathContent
                    content={detailText}
                    className="line-clamp-2 break-words text-xs leading-relaxed text-zinc-600 [&_p]:m-0 [&_.katex-display]:my-0.5 [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden"
                />
            </td>
        </tr>
    );
};

export default AuditLogRow;
