import { useCallback, useMemo, useState } from "react";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";
import { useAdminAccessCodeOptions } from "@/hooks/useAdminReferenceData";

const RECORDING_EVIDENCE_EVENT = "full_recording_evidence";
const STORAGE_BASE_URL = import.meta.env.VITE_API_URL.replace(/\/api$/, "");

const getLogMediaUrl = (log) => {
    if (log?.media?.[0]?.media_url) return `${STORAGE_BASE_URL}/storage/${log.media[0].media_url}`;
    if (log?.media_path) return `${STORAGE_BASE_URL}/storage/${log.media_path}`;
    return null;
};

const buildMediaItem = (log, kind = "primary", fallbackKey = "item") => {
    const url = getLogMediaUrl(log);
    if (!url) return null;

    const isVideo = log?.event_type === RECORDING_EVIDENCE_EVENT || log?.media_type === "video";

    return {
        id: `${kind}-${log?.id || fallbackKey}`,
        url,
        type: log?.media_type || (isVideo ? "video" : "image"),
        label: kind === "linked"
            ? (isVideo ? "Video Bukti Terkait" : "Foto Bukti Terkait")
            : (isVideo ? "Video Bukti" : "Foto Bukti"),
        created_at: log?.created_at || null,
    };
};

const groupViolationLogs = (rawLogs = []) => {
    const groupedRows = [];
    const pendingEvidenceLogs = [];

    rawLogs.forEach((log, index) => {
        if (log?.event_type === RECORDING_EVIDENCE_EVENT) {
            pendingEvidenceLogs.push({ log, index });
            return;
        }

        const row = {
            ...log,
            name: log.attempt?.user?.name ?? "Unknown",
            email: log.attempt?.user?.email ?? "-",
            evidence_media: [],
        };

        const ownMedia = buildMediaItem(log, "primary", index);
        if (ownMedia) {
            row.evidence_media.push(ownMedia);
            row.media_url = ownMedia.url;
            row.media_type = ownMedia.type;
        } else {
            row.media_url = null;
        }

        groupedRows.push({
            row,
            index,
        });
    });

    pendingEvidenceLogs.forEach(({ log, index }) => {
        const relatedEventType = log?.details?.reason || null;
        const target = [...groupedRows]
            .reverse()
            .find(({ row, index: rowIndex }) =>
                rowIndex <= index &&
                row?.exam_attempt_id === log?.exam_attempt_id &&
                row?.event_type === relatedEventType
            );

        const linkedMedia = buildMediaItem(log, "linked", index);
        if (!target || !linkedMedia) return;

        target.row.evidence_media.push(linkedMedia);
        if (!target.row.media_url) {
            target.row.media_url = linkedMedia.url;
            target.row.media_type = linkedMedia.type;
        }
    });

    return groupedRows.map(({ row }) => row);
};

export const useViolationsData = () => {
    const [viewMode, setViewMode] = useState("summary");
    const { accessCodes } = useAdminAccessCodeOptions();

    const endpoint = viewMode === "summary" ? "/admin/proctoring-summary" : "/admin/proctoring-logs";

    const dataTransformer = useCallback((rawData) => {
        if (!Array.isArray(rawData)) return [];

        return viewMode === "summary"
            ? rawData.map(item => ({
                ...item,
                name: item.user?.name || "Unknown",
                email: item.user?.email || "-",
                last_violation: item.updated_at,
                status: item.status === 'disqualified' ? 'cheated' : item.status,
            }))
            : groupViolationLogs(rawData);
    }, [viewMode]);

    const adminTable = useAdminDataTable({
        endpoint,
        subject: "Pelanggaran",
        defaultSort: { key: "updated_at", direction: "desc" },
        dataTransformer,
        initialFilters: { status: "all", access_code_id: "all" },
        realtime: [
            { channel: 'admin-notifications', event: '.violation.logged' }
        ]
    });

    return {
        ...adminTable,
        viewMode,
        setViewMode,
        accessCodes: useMemo(() => accessCodes, [accessCodes]),
        filterStatus: adminTable.filters.status || "all",
        setFilterStatus: (val) => adminTable.setFilters(prev => ({ ...prev, status: val })),
        filterAccessCode: adminTable.filters.access_code_id || "all",
        setFilterAccessCode: (val) => adminTable.setFilters(prev => ({ ...prev, access_code_id: val })),
        fetchData: adminTable.fetchData
    };
};
