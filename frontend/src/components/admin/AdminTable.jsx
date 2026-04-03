import React, { useState, useEffect, Suspense, lazy } from "react";
import { cn } from "@/utils/utils";
import StateDisplay from "./StateDisplay";

const ParticipantsTable = lazy(() => import("./tables/ParticipantsTable"));
const AdminsTable = lazy(() => import("./tables/AdminsTable"));
const ResultsTable = lazy(() => import("./tables/ResultsTable"));
const QuestionsTable = lazy(() => import("./tables/QuestionsTable"));
const CategoriesTable = lazy(() => import("./tables/CategoriesTable"));
const ViolationsTable = lazy(() => import("./tables/ViolationsTable"));
const AccessCodesTable = lazy(() => import("./tables/AccessCodesTable"));
const AuditLogsTable = lazy(() => import("./tables/AuditLogsTable"));

import { Loader2 } from "lucide-react";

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
    isFetching = false,
    isInitialized = false,
    error,
    loadingText = "Data",
    violationViewMode = "logs",
    data = [],
    currentPage,
    itemsPerPage,
    onCopy,
    onDetail,
    onEdit,
    onSend,
    onDelete,
    onToggleActive,
    isTrashMode = false,
    onRestore,
    isBulkMode = false,
    selectedIds = [],
    onSelect,
    onSelectAll,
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

    const TableSuspense = () => (
        <div className="bg-white">
            <StateDisplay
                type="loading"
                title={`Memuat ${currentLabel}...`}
                description="Mohon tunggu sebentar, kami sedang menyiapkan komponen data..."
                size="md"
            />
        </div>
    );

    if ((loading || !isInitialized) && safeData.length === 0) {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                <StateDisplay
                    type="loading"
                    title={`Memuat ${currentLabel}...`}
                    description="Mohon tunggu sebentar, kami sedang menyiapkan data untuk Anda."
                    size="lg"
                />
            </div>
        );
    }

    if (error && safeData.length === 0) {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                <StateDisplay
                    type="error"
                    title="Gagal Memuat Data"
                    description="Terjadi kendala saat menghubungkan ke server. Silakan coba segarkan halaman."
                    size="md"
                />
            </div>
        );
    }

    if (safeData.length === 0 && !loading && isInitialized) {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                <StateDisplay
                    type="empty"
                    title="Tidak Ada Data"
                    description={isTrashMode ? "Tempat sampah kosong. Belum ada data yang dihapus." : "Belum ada data atau tidak ditemukan hasil yang cocok dengan kriteria Anda."}
                    size="md"
                />
            </div>
        );
    }

    const TableComponent = TABLE_COMPONENTS[activeTab] || AccessCodesTable;

    return (
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden relative">
            {(loading || isFetching) && (
                <div className="absolute top-0 left-0 right-0 h-1 z-[60] overflow-hidden bg-blue-50/30">
                    <div className="h-full bg-blue-500 animate-[loading-bar_1s_infinite_linear]" style={{ width: '40%' }} />
                </div>
            )}

            <div className="w-full custom-scrollbar-x">
                <div className={cn(
                    "transition-all duration-150",
                    loading ? "opacity-60 pointer-events-none select-none" : "opacity-100"
                )}>
                    <Suspense fallback={<TableSuspense />}>
                        <TableComponent
                            key={activeTab}
                            data={safeData}
                            isLoading={loading || isFetching}
                            onDetail={onDetail}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onRestore={onRestore}
                            onCopy={onCopy}
                            onSend={onSend}
                            onToggleActive={onToggleActive}
                            currentPage={displayPage}
                            itemsPerPage={itemsPerPage}
                            violationViewMode={violationViewMode}
                            setPreviewMedia={setPreviewMedia}
                            isTrashMode={isTrashMode}
                            isBulkMode={isBulkMode}
                            selectedIds={selectedIds}
                            onSelect={onSelect}
                            onSelectAll={onSelectAll}
                        />
                    </Suspense>
                </div>
            </div>

            <style>{`
                @keyframes loading-bar {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(300%); }
                }
            `}</style>

            {previewMedia && (
                <div className="fixed inset-0 z-[10000] bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer" onClick={() => setPreviewMedia(null)}>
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
