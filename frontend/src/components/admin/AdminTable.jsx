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

import { Loader2, Image as ImageIcon, Video as VideoIcon, X } from "lucide-react";

const TableSuspense = ({ label }) => (
    <div className="bg-white">
        <StateDisplay
            type="loading"
            title={`Memuat ${label}...`}
            description="Mohon tunggu sebentar, kami sedang menyiapkan komponen data..."
            size="md"
        />
    </div>
);

const PreviewMediaSurface = ({ item }) => {
    const [isLoaded, setIsLoaded] = useState(false);
    const isVideo = item.type === 'video' || item.url.toLowerCase().endsWith('.mp4') || item.url.toLowerCase().endsWith('.webm');

    return (
        <div className="relative z-10 w-full min-h-[240px] flex items-center justify-center">
            {!isLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-zinc-500">
                    <div className="relative">
                        <Loader2 className="w-12 h-12 animate-spin text-blue-500/50" />
                        <div className="absolute inset-0 flex items-center justify-center">
                            {isVideo ? <VideoIcon size={18} /> : <ImageIcon size={18} />}
                        </div>
                    </div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] animate-pulse">Memproses Media...</p>
                </div>
            )}

            {isVideo ? (
                <video
                    key={item.url}
                    src={item.url}
                    controls
                    autoPlay
                    preload="metadata"
                    className={cn("max-h-[72vh] max-w-full w-auto rounded-xl shadow-2xl transition-all duration-500", isLoaded ? "opacity-100 scale-100" : "opacity-0 scale-95")}
                    onLoadedData={() => setIsLoaded(true)}
                />
            ) : (
                <img
                    key={item.url}
                    src={item.url}
                    alt="Evidence"
                    loading="lazy"
                    className={cn("max-h-[72vh] max-w-full w-auto object-contain rounded-xl shadow-2xl transition-all duration-500", isLoaded ? "opacity-100 scale-100" : "opacity-0 scale-95")}
                    onLoad={() => setIsLoaded(true)}
                />
            )}
        </div>
    );
};

const getPreviewMediaKey = (previewMedia) => {
    if (!previewMedia) return "preview-empty";

    const items = previewMedia.items || (previewMedia.url ? [{ url: previewMedia.url, type: previewMedia.type }] : []);
    const signature = items.map((item) => `${item.type || 'image'}:${item.url || ''}`).join("|");

    return `${previewMedia.initialIndex || 0}:${signature}`;
};

const PreviewMediaItem = ({ items = [], initialIndex = 0, onClose }) => {
    const [activeIndex, setActiveIndex] = useState(initialIndex);
    const activeItem = items[activeIndex] || items[0] || null;

    if (!activeItem?.url) return null;

    return (
        <div className="relative w-full max-w-5xl">
            <button 
                onClick={onClose}
                className="absolute top-0 right-0 z-30 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-all cursor-pointer"
            >
                <X size={24} />
            </button>

            <div className="flex flex-col items-center gap-4 pt-12">
                {items.length > 1 && (
                    <div className="relative z-20 flex flex-wrap justify-center gap-2 px-4">
                        {items.map((item, index) => {
                            const thumbIsVideo = item.type === 'video' || item.url?.toLowerCase().endsWith('.mp4') || item.url?.toLowerCase().endsWith('.webm');

                            return (
                                <button
                                    key={item.id || `${item.url}-${index}`}
                                    type="button"
                                    onClick={() => setActiveIndex(index)}
                                    className={cn(
                                        "cursor-pointer inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                                        activeIndex === index
                                            ? "bg-white text-zinc-900 border-white shadow-sm"
                                            : "bg-white/10 text-white border-white/10 hover:bg-white/20"
                                    )}
                                >
                                    {thumbIsVideo ? <VideoIcon size={14} /> : <ImageIcon size={14} />}
                                    <span>{item.label || `Media ${index + 1}`}</span>
                                </button>
                            );
                        })}
                    </div>
                )}

                <PreviewMediaSurface key={`${activeIndex}:${activeItem.url}`} item={activeItem} />
            </div>
        </div>
    );
};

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
    const safeData = Array.isArray(data) ? data : [];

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
                    <Suspense fallback={<TableSuspense label={currentLabel} />}>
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
                            currentPage={currentPage}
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
                    <div className="relative max-w-4xl w-full flex items-center justify-center min-h-[200px]" onClick={(e) => e.stopPropagation()}>
                        <PreviewMediaItem
                            key={getPreviewMediaKey(previewMedia)}
                            items={previewMedia.items || (previewMedia.url ? [{ url: previewMedia.url, type: previewMedia.type }] : [])}
                            initialIndex={previewMedia.initialIndex || 0}
                            onClose={() => setPreviewMedia(null)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
});

export default AdminTable;
