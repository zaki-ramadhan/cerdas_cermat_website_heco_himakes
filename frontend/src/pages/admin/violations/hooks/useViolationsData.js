import { useCallback, useMemo, useState } from "react";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";
import { useAdminAccessCodeOptions } from "@/hooks/useAdminReferenceData";
import { resolveLogMediaUrl } from "@/utils/proctoringMedia";

const RECORDING_EVIDENCE_EVENT = "full_recording_evidence";
const SESSION_RECORDING_EVENT = "session_recording_evidence";

const parseLogTime = (value) => {
    if (!value) return null;

    const normalized = typeof value === "string" && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
        ? value.replace(" ", "T")
        : value;
    const date = new Date(normalized);

    return Number.isNaN(date.getTime()) ? null : date.getTime();
};

const isSessionRecordingReason = (reason = null) => [
    "exam_completed",
    "exam_forced_submitted",
    "exam_expired",
    "exam_disqualified",
    "absent_timeout",
    "forced_submit",
].includes(reason);

const resolveRecordingLabel = (log, kind = "primary") => {
    const reason = log?.details?.reason || null;
    const isSessionRecording = isSessionRecordingReason(reason);

    if (kind === "linked") {
        return "Video Bukti Terkait";
    }

    return isSessionRecording ? "Rekaman Video Sesi" : "Video Bukti";
};

const buildMediaItem = (log, kind = "primary", fallbackKey = "item") => {
    const url = resolveLogMediaUrl(log);
    if (!url) return null;

    const isVideo = log?.event_type === RECORDING_EVIDENCE_EVENT || log?.media_type === "video";

    return {
        id: `${kind}-${log?.id || fallbackKey}`,
        url,
        type: log?.media_type || (isVideo ? "video" : "image"),
        label: isVideo
            ? resolveRecordingLabel(log, kind)
            : (kind === "linked" ? "Foto Bukti Terkait" : "Foto Bukti"),
        created_at: log?.created_at || null,
    };
};

const buildStandaloneRecordingRow = (log, index) => {
    const ownMedia = buildMediaItem(log, "primary", index);

    return {
        ...log,
        row_id: log?.exam_attempt_id ?? log?.id,
        event_type: isSessionRecordingReason(log?.details?.reason) ? SESSION_RECORDING_EVENT : log?.event_type,
        original_event_type: log?.event_type,
        name: log.attempt?.user?.name ?? "Unknown",
        email: log.attempt?.user?.email ?? "-",
        evidence_media: ownMedia ? [ownMedia] : [],
        media_url: ownMedia?.url || null,
        media_type: ownMedia?.type || null,
    };
};

const findRelatedViolationRow = (groupedRows, evidenceLog, fallbackIndex) => {
    const relatedEventType = evidenceLog?.details?.reason || null;
    if (!relatedEventType) return null;

    const evidenceTime = parseLogTime(evidenceLog?.created_at);
    const evidenceAttemptId = evidenceLog?.exam_attempt_id ?? null;

    const candidates = groupedRows.filter(({ row }) =>
        row?.event_type === relatedEventType &&
        (evidenceAttemptId === null || row?.exam_attempt_id === evidenceAttemptId)
    );

    if (candidates.length === 0) {
        return null;
    }

    if (evidenceTime === null) {
        return candidates.reduce((best, candidate) => {
            if (!best) return candidate;
            return Math.abs(candidate.index - fallbackIndex) < Math.abs(best.index - fallbackIndex) ? candidate : best;
        }, null);
    }

    return candidates.reduce((best, candidate) => {
        const candidateTime = parseLogTime(candidate?.row?.created_at);
        const candidateDelta = candidateTime === null ? Number.MAX_SAFE_INTEGER : Math.abs(evidenceTime - candidateTime);
        const bestTime = best ? parseLogTime(best?.row?.created_at) : null;
        const bestDelta = bestTime === null ? Number.MAX_SAFE_INTEGER : Math.abs(evidenceTime - bestTime);

        if (!best || candidateDelta < bestDelta) {
            return candidate;
        }

        if (candidateDelta === bestDelta) {
            return Math.abs(candidate.index - fallbackIndex) < Math.abs(best.index - fallbackIndex) ? candidate : best;
        }

        return best;
    }, null);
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
            row_id: log?.exam_attempt_id ?? log?.id,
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
        const linkedMedia = buildMediaItem(log, "linked", index);
        if (!linkedMedia) return;
        const target = findRelatedViolationRow(groupedRows, log, index);

        if (!target) {
            groupedRows.push({
                row: buildStandaloneRecordingRow(log, index),
                index,
            });
            return;
        }

        target.row.evidence_media.push(linkedMedia);
        if (!target.row.media_url) {
            target.row.media_url = linkedMedia.url;
            target.row.media_type = linkedMedia.type;
        }
    });

    return groupedRows
        .sort((a, b) => a.index - b.index)
        .map(({ row }) => row);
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
                row_id: item.id,
                name: item.user?.name || "Unknown",
                email: item.user?.email || "-",
                last_violation: item.latest_displayed_violation_at || item.last_violation_at || item.updated_at,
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
