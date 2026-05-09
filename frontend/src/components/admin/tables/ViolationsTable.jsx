import React from 'react';
import TableTh from "@/components/admin/TableTh";
import TableSkeleton from "@/components/admin/TableSkeleton";
import ParticipantBaseRow from "./shared/ParticipantBaseRow";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTime } from "@/utils/utils";
import TableActions from "@/components/admin/TableActions";
import { buildEvidencePreviewState, getEvidenceSummary } from "@/components/admin/table/utils/mediaPreview";
import PenaltyBreakdownCell from "@/pages/admin/violations/components/PenaltyBreakdownCell";

const ViolationsTable = ({
    data = [],
    isLoading = false,
    isBulkMode,
    selectedIds = [],
    onSelect,
    onSelectAll,
    onDetail,
    onDelete,
    onRestore,
    isTrashMode = false,
    violationViewMode,
    setPreviewMedia,
    currentPage,
    itemsPerPage
}) => {
    const rowIds = data.map((item) => item.row_id ?? item.id);
    const uniqueRowIds = Array.from(new Set(rowIds));
    const isAllSelected = uniqueRowIds.length > 0 && uniqueRowIds.every((id) => selectedIds.includes(id));
    const columnCount = isBulkMode ? 8 : 7;

    const summaryColumns = [
        (item) => <PenaltyBreakdownCell item={item} />,
        (item) => <StatusBadge type="exam" status={item.status} />,
        (item) => <span className="text-xs font-medium text-zinc-500">{formatDateTime(item.last_violation || item.updated_at)}</span>
    ];

    const detailColumns = [
        (item) => <StatusBadge type="violations" status={item.event_type} />,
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
                                onChange={() => onSelectAll(uniqueRowIds, !isAllSelected)}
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
                            <TableTh width="160px">Waktu</TableTh>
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
                            key={`${item.row_id ?? item.id}-${index}`}
                            item={item}
                            index={index}
                            isBulkMode={isBulkMode}
                            isSelected={selectedIds.includes(item.row_id ?? item.id)}
                            onSelect={onSelect}
                            onDetail={onDetail}
                            onDelete={onDelete}
                            onRestore={onRestore}
                            isTrashMode={isTrashMode}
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
