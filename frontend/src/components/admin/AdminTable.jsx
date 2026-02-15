import React, { useState, useEffect } from "react";
import { cn } from "@/utils/utils";

// Table Registry
import ParticipantsTable from "./tables/ParticipantsTable";
import AdminsTable from "./tables/AdminsTable";
import ResultsTable from "./tables/ResultsTable";
import QuestionsTable from "./tables/QuestionsTable";
import CategoriesTable from "./tables/CategoriesTable";
import ViolationsTable from "./tables/ViolationsTable";
import AccessCodesTable from "./tables/AccessCodesTable";
import AuditLogsTable from "./tables/AuditLogsTable";

// Icons
import { Loader2, AlertCircle, Filter } from "lucide-react";

const TABLE_COMPONENTS = {
    participants: ParticipantsTable,
    dashboard: ParticipantsTable,
    admins: AdminsTable,
    results: ResultsTable,
    questions: QuestionsTable,
    categories: CategoriesTable,
    violations: ViolationsTable,
    "access-codes": AccessCodesTable,
    "audit-logs": AuditLogsTable
};

const AdminTable = React.memo(({
    activeTab,
    user,
    loading,
    isInitialized = false,
    error,
    loadingText = "Data",
    violationViewMode = "logs",
    data = [],
    currentPage,
    itemsPerPage,
    isBulkMode = false,
    selectedIds = [],
    onSelect,
    onSelectAll,
    onCopy,
    onDetail,
    onEdit,
    onSend,
    onDelete,
    onToggleActive,
}) => {
    const [previewMedia, setPreviewMedia] = useState(null);
    const [displayPage, setDisplayPage] = useState(currentPage);
    const safeData = Array.isArray(data) ? data : [];

    useEffect(() => {
        if (!loading) setDisplayPage(currentPage);
    }, [loading, currentPage]);

    useEffect(() => {
        const handleEsc = (e) => { if (e.key === "Escape") setPreviewMedia(null); };
        window.addEventListener("keydown", handleEsc);
        return () => window.removeEventListener("keydown", handleEsc);
    }, []);

    // Mapping label untuk loading text yang lebih spesifik
    const loadingLabels = {
        participants: "Peserta",
        dashboard: "Aktivitas Terbaru",
        admins: "Administrator",
        results: "Hasil Ujian",
        questions: "Bank Soal",
        categories: "Kategori",
        violations: "Pelanggaran",
        "access-codes": "Kode Akses",
        "audit-logs": "Log Aktivitas"
    };

    const currentLabel = loadingLabels[activeTab] || loadingText;

    // 1. Initial Loading State
    if (!isInitialized) {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-32 text-center">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 size={40} className="animate-spin animate-pulse text-blue-600" />
                    <p className="font-bold text-xs text-zinc-400 uppercase tracking-[0.2em]">Memuat {currentLabel}...</p>
                </div>
            </div>
        );
    }

    // 2. Error State
    if (error && safeData.length === 0) {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-24 text-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center border border-red-100"><AlertCircle size={32} className="text-red-500" /></div>
                    <h3 className="text-zinc-900 font-bold text-lg">Gagal Memuat Data</h3>
                    <p className="text-zinc-500 text-sm">Terjadi kendala koneksi ke server.</p>
                </div>
            </div>
        );
    }

    // 3. Empty State
    if (safeData.length === 0) {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-24 text-center animate-in fade-in duration-500">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center border border-zinc-100"><Filter size={32} className="text-zinc-300" /></div>
                    <h3 className="text-zinc-900 font-bold text-lg">Tidak Ada Data</h3>
                    <p className="text-zinc-500 text-sm">Belum ada data atau tidak ditemukan hasil yang cocok.</p>
                </div>
            </div>
        );
    }

    const TableComponent = TABLE_COMPONENTS[activeTab] || AccessCodesTable;

    return (
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden relative">
            {/* Progress Bar (Indikator loading visual) */}
            {loading && (
                <div className="absolute top-0 left-0 right-0 h-1 z-[60] overflow-hidden bg-blue-50/50">
                    <div className="h-full bg-blue-500 animate-[loading-bar_1.5s_infinite_linear]" style={{ width: '40%' }} />
                </div>
            )}

            <div className="w-full custom-scrollbar-x">
                {/* 
                    Implementasi Overlay & Interaction Lock:
                    - opacity-60: Data tetap terbaca tapi terlihat sedang 'proses'
                    - pointer-events-none: Mengunci seluruh klik/interaksi saat loading
                */}
                <div className={cn(
                    "transition-all duration-300",
                    loading ? "opacity-60 pointer-events-none select-none" : "opacity-100"
                )}>
                    <TableComponent
                        data={safeData}
                        isBulkMode={isBulkMode}
                        selectedIds={selectedIds}
                        onSelect={onSelect}
                        onSelectAll={onSelectAll}
                        onDetail={onDetail}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onCopy={onCopy}
                        onSend={onSend}
                        onToggleActive={onToggleActive}
                        currentPage={displayPage}
                        itemsPerPage={itemsPerPage}
                        violationViewMode={violationViewMode}
                        setPreviewMedia={setPreviewMedia}
                    />
                </div>
            </div>

            <style>{`
                @keyframes loading-bar {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(300%); }
                }
            `}</style>

            {previewMedia && (
                <div className="fixed inset-0 z-[10000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer" onClick={() => setPreviewMedia(null)}>
                    <div className="relative max-w-4xl w-full flex items-center justify-center">
                        {previewMedia.type === 'video' 
                            ? <video src={previewMedia.url} controls autoPlay className="max-h-[80vh] rounded-lg" />
                            : <img src={previewMedia.url} alt="Evidence" className="max-h-[80vh] object-contain rounded-lg" />
                        }
                    </div>
                </div>
            )}
        </div>
    );
});

export default AdminTable;
