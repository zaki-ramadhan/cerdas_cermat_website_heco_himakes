import React from 'react';
import TableTh from "@/components/admin/TableTh";
import TableSkeleton from "@/components/admin/TableSkeleton";
import ParticipantBaseRow from "./shared/ParticipantBaseRow";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTime, cn } from "@/utils/utils";
import EmptyStateWrapper from "@/components/admin/EmptyStateWrapper";
import TableActions from "@/components/admin/TableActions";
import { buildEvidencePreviewState, getEvidenceSummary } from "@/components/admin/table/utils/mediaPreview";

const ViolationsTable = ({
    data = [],
    isLoading = false,
    isBulkMode,
    selectedIds = [],
    onSelect,
    onSelectAll,
    onDetail,
    onDelete,
    violationViewMode,
    setPreviewMedia,
    currentPage,
    itemsPerPage
}) => {
    const isAllSelected = data.length > 0 && data.every(item => selectedIds.includes(item.id));
    const columnCount = isBulkMode ? 8 : 7;

    const summaryColumns = [
        (item) => (
            <span className={cn("font-semibold text-sm", (item.violations_count || 0) >= 5 ? "text-red-600 font-bold" : "text-zinc-900")}>
                {item.violations_count || 0}
            </span>
        ),
        (item) => <StatusBadge type="exam" status={item.status} />,
        (item) => <span className="text-xs font-medium text-zinc-500">{formatDateTime(item.last_violation || item.updated_at)}</span>
    ];

    const detailColumns = [
        (item) => <StatusBadge type="violations" status={item.event_type} />,
        (item) => <span className="text-xs font-bold text-red-600">{item.duration > 0 ? `${item.duration}s` : '-'}</span>,
        (item) => <span className="text-xs font-medium text-zinc-500">{formatDateTime(item.created_at)}</span>,
        (item) => {
            const previewState = buildEvidencePreviewState(item);
            if (!previewState) return null;

            const evidenceSummary = getEvidenceSummary(item);
            return (
                <TableActions.Media
                    mediaCount={evidenceSummary.mediaCount}
                    hasImage={evidenceSummary.hasImage}
                    hasVideo={evidenceSummary.hasVideo}
                    onClick={(e) => {
                        e.stopPropagation();
                        setPreviewMedia(previewState);
                    }}
                    title={evidenceSummary.mediaCount > 1 ? `Lihat ${evidenceSummary.mediaCount} bukti media` : "Lihat bukti media"}
                />
            );
        }
    ];

    return (
        <table className="w-full border-collapse">
            <thead>
                <tr className="border-b border-zinc-100">
                    {isBulkMode && (
                        <TableTh isBulkColumn>
                            <input
                                type="checkbox"
                                checked={isAllSelected}
                                onChange={() => onSelectAll(data.map(d => d.id), !isAllSelected)}
                                className="w-4 h-4 text-blue-600 border-zinc-300 rounded cursor-pointer"
                            />
                        </TableTh>
                    )}
                    <TableTh width="48px">No</TableTh>
                    <TableTh align="left">Nama Peserta</TableTh>
                    <TableTh align="left">Email</TableTh>
                    {violationViewMode === "summary" ? (
                        <>
                            <TableTh width="150px">Total Pelanggaran</TableTh>
                            <TableTh width="120px">Status Sesi</TableTh>
                            <TableTh minWidth="180px">Pelanggaran Terakhir</TableTh>
                        </>
                    ) : (
                        <>
                            <TableTh width="180px">Jenis Pelanggaran</TableTh>
                            <TableTh width="100px">Durasi</TableTh>
                            <TableTh width="120px">Waktu</TableTh>
                            <TableTh width="80px">Bukti</TableTh>
                        </>
                    )}
                    <TableTh width="100px">Aksi</TableTh>
                </tr>
            </thead>
            <tbody>
                {isLoading && data.length === 0 ? (
                    <TableSkeleton rows={itemsPerPage || 10} cols={columnCount} />
                ) : (
                    data.map((item, index) => (
                        <ParticipantBaseRow
                            key={item.id}
                            item={item}
                            index={index}
                            isBulkMode={isBulkMode}
                            isSelected={selectedIds.includes(item.id)}
                            onSelect={onSelect}
                            onDetail={onDetail}
                            onDelete={onDelete}
                            currentPage={currentPage}
                            itemsPerPage={itemsPerPage}
                            extraColumns={violationViewMode === "summary" ? summaryColumns : detailColumns}
                        />
                    ))
                )}
            </tbody>
        </table>
    );
};

export default ViolationsTable;
