import React, { useState } from "react";
import { useNavigate } from "react-router";
import { User, Trophy, Clock, Target, Monitor, ShieldAlert, CheckCircle2, ChevronDown, Image as ImageIcon, Video as VideoIcon, ArrowRight, Info, AlertTriangle, Activity, HelpCircle } from "lucide-react";
import { cn, maskEmail } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui";
import PenaltyBreakdownPanel from "@/components/admin/PenaltyBreakdownPanel";
import { resolveLogMediaUrl } from "@/utils/proctoringMedia";

const RECORDING_EVIDENCE_EVENT = "full_recording_evidence";
const SESSION_RECORDING_EVENT = "session_recording_evidence";

const isVideoEvidenceLog = (log) => log?.event_type === RECORDING_EVIDENCE_EVENT || log?.media_type === "video";
const isSessionRecordingReason = (reason = null) => [
    "exam_completed",
    "exam_forced_submitted",
    "exam_expired",
    "exam_disqualified",
    "absent_timeout",
    "forced_submit",
].includes(reason);

const parseTimestamp = (value) => {
    if (!value) return null;

    const normalized = typeof value === "string" && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
        ? value.replace(" ", "T")
        : value;
    const date = new Date(normalized);

    return Number.isNaN(date.getTime()) ? null : date;
};

const formatTimestamp = (value) => {
    const date = parseTimestamp(value);
    return date ? date.toLocaleString("id-ID", { hour12: false }) : "-";
};

const formatTimestampTimeOnly = (value) => {
    const date = parseTimestamp(value);
    return date ? `${date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })} WIB` : "-";
};

const formatAttemptDeviceType = (value) => {
    const normalized = String(value || '').toLowerCase();
    if (normalized === 'mobile') return 'Mobile (Pengawasan Terbatas)';
    if (normalized === 'desktop') return 'Desktop / Laptop';
    return value || 'Personal Computer';
};

const buildMobileRiskSummary = (logs = []) => {
    const trackedEvents = [
        'mobile_app_background',
        'mobile_orientation_change',
        'mobile_reconnect',
        'mobile_camera_interrupted',
        'mobile_microphone_interrupted',
        'tab_switch',
        'window_blur',
    ];

    const score = logs.reduce((total, log) => {
        const type = log?.event_type;
        if (!trackedEvents.includes(type)) return total;
        if (type === 'mobile_reconnect' || type === 'mobile_orientation_change') return total + 1;
        if (type === 'mobile_camera_interrupted' || type === 'mobile_microphone_interrupted') return total + 3;
        return total + 2;
    }, 0);

    if (score >= 7) return { label: 'Risiko Tinggi', tone: 'text-red-600' };
    if (score >= 3) return { label: 'Risiko Sedang', tone: 'text-amber-600' };
    return { label: 'Risiko Rendah', tone: 'text-emerald-600' };
};

const resolveRelatedIncidentGroup = (groups, evidenceLog, fallbackIndex) => {
    const relatedEventType = evidenceLog?.details?.reason || null;
    if (!relatedEventType) return null;

    const evidenceTime = parseTimestamp(evidenceLog?.created_at)?.getTime() ?? null;
    const evidenceAttemptId = evidenceLog?.exam_attempt_id ?? null;

    const candidates = groups.filter((group) =>
        group?.log?.event_type === relatedEventType &&
        (evidenceAttemptId === null || group?.log?.exam_attempt_id === evidenceAttemptId)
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
        const candidateTime = parseTimestamp(candidate?.log?.created_at)?.getTime() ?? null;
        const candidateDelta = candidateTime === null ? Number.MAX_SAFE_INTEGER : Math.abs(evidenceTime - candidateTime);
        const bestTime = best ? parseTimestamp(best?.log?.created_at)?.getTime() ?? null : null;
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

const getEvidenceMetaParts = (log) => {
    const evidenceCtx = log?.details?.context || null;
    const evidenceMetaParts = [];

    if (evidenceCtx?.display_surface) evidenceMetaParts.push(`Surface: ${String(evidenceCtx.display_surface).toUpperCase()}`);
    if (evidenceCtx?.screen_source_resolution) evidenceMetaParts.push(`Source: ${evidenceCtx.screen_source_resolution}`);
    if (evidenceCtx?.window_resolution) evidenceMetaParts.push(`Window: ${evidenceCtx.window_resolution}`);

    return evidenceMetaParts;
};

const buildEvidenceItem = (log, kind = "primary", fallbackKey = "item") => {
    const mediaUrl = resolveLogMediaUrl(log);
    if (!mediaUrl) return null;

    const isVideo = isVideoEvidenceLog(log);
    const isSessionRecording = isSessionRecordingReason(log?.details?.reason);

    return {
        id: `${kind}-${log?.id || fallbackKey}`,
        mediaUrl,
        mediaType: log?.media_type,
        isVideo,
        createdAt: log?.created_at,
        label: kind === "linked"
            ? (isVideo ? "Rekaman Bukti Terkait" : "Foto Bukti Terkait")
            : (isVideo ? (isSessionRecording ? "Rekaman Video Sesi" : "Video Bukti") : "Foto Bukti"),
        metaParts: getEvidenceMetaParts(log),
    };
};

const createIncidentGroups = (logs = []) => {
    const groups = [];
    const pendingEvidenceLogs = [];

    logs.forEach((log, index) => {
        if (log?.event_type === RECORDING_EVIDENCE_EVENT) {
            pendingEvidenceLogs.push({ log, index });
            return;
        }

        const evidenceItems = [];
        const baseEvidence = buildEvidenceItem(log, "primary", index);
        if (baseEvidence) evidenceItems.push(baseEvidence);

        groups.push({
            id: `incident-${log?.id || index}`,
            log,
            index,
            evidenceItems,
        });
    });

    pendingEvidenceLogs.forEach(({ log, index }) => {
        const linkedEvidence = buildEvidenceItem(log, "linked", index);
        if (!linkedEvidence) return;
        const targetGroup = resolveRelatedIncidentGroup(groups, log, index);

        if (targetGroup) {
            targetGroup.evidenceItems.push(linkedEvidence);
            return;
        }

        groups.push({
            id: `incident-${log?.id || index}`,
            log: {
                ...log,
                event_type: isSessionRecordingReason(log?.details?.reason) ? SESSION_RECORDING_EVENT : log?.event_type,
                original_event_type: log?.event_type,
            },
            index,
            evidenceItems: [linkedEvidence],
        });
    });

    return groups.sort((a, b) => a.index - b.index);
};

const SummaryStat = ({ tone = "neutral", label, value, icon: Icon }) => {
    const tones = {
        danger: {
            wrap: "bg-red-50 border-red-100",
            label: "text-red-700",
            value: "text-red-800",
            icon: "text-red-600"
        },
        warning: {
            wrap: "bg-amber-50 border-amber-100",
            label: "text-amber-700",
            value: "text-amber-800",
            icon: "text-amber-600"
        },
        info: {
            wrap: "bg-zinc-50 border-zinc-100",
            label: "text-zinc-700",
            value: "text-zinc-900",
            icon: "text-zinc-600"
        },
        neutral: {
            wrap: "bg-white border-zinc-200",
            label: "text-zinc-600",
            value: "text-zinc-900",
            icon: "text-zinc-500"
        }
    };

    const conf = tones[tone] || tones.neutral;
    const isMuted = !(typeof value === "number" ? value > 0 : !!value);

    return (
        <div className={cn("flex items-center gap-2 rounded-xl border px-3 py-2", conf.wrap, isMuted && "opacity-60")}>
            {Icon ? <Icon size={16} className={cn("shrink-0", conf.icon)} /> : null}
            <span className={cn("text-[10px] font-semibold uppercase tracking-wider", conf.label)}>{label}</span>
            <span className={cn("ml-auto text-sm font-semibold tabular-nums", conf.value)}>{value}</span>
        </div>
    );
};

const SummaryStats = ({ totals, labels = {} }) => {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <SummaryStat tone="neutral" label={labels.totalEvents || "Total Kejadian"} value={totals.totalEvents} icon={Activity} />
            <SummaryStat tone="danger" label={labels.violations || "Pelanggaran"} value={totals.violations} icon={ShieldAlert} />
            <SummaryStat tone="warning" label={labels.warnings || "Peringatan"} value={totals.warnings} icon={AlertTriangle} />
            <SummaryStat tone="info" label={labels.info || "Info"} value={totals.info} icon={Info} />
        </div>
    );
};

const MediaWrapper = ({ mediaUrl, mediaType, isVideo }) => {
    const [isLoaded, setIsLoaded] = useState(false);

    return (
        <div className="relative group/media overflow-hidden rounded-lg border border-zinc-100 bg-zinc-950 min-h-40 flex items-center justify-center">
            {!isLoaded && (
                <div className="absolute inset-0 bg-zinc-900 animate-pulse flex flex-col items-center justify-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-600">
                        {isVideo ? <VideoIcon size={20} /> : <ImageIcon size={20} />}
                    </div>
                    <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Memuat Media...</span>
                </div>
            )}

            {isVideo ? (
                <video
                    src={mediaUrl}
                    controls
                    preload="metadata"
                    className={cn("w-full aspect-video shadow-sm transition-opacity duration-300", isLoaded ? "opacity-100" : "opacity-0")}
                    onLoadedData={() => setIsLoaded(true)}
                />
            ) : (
                <img
                    src={mediaUrl}
                    alt="Bukti Pelanggaran"
                    loading="lazy"
                    className={cn("w-full h-auto object-contain max-h-87.5 shadow-sm transition-opacity duration-300", isLoaded ? "opacity-100" : "opacity-0")}
                    onLoad={() => setIsLoaded(true)}
                />
            )}

            {isLoaded && (
                <div className="absolute top-2 right-2 opacity-0 group-hover/media:opacity-100 transition-opacity">
                    <a href={mediaUrl} download target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="cursor-pointer bg-white/90 backdrop-blur px-2.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-900 shadow-xl hover:bg-white transition-all flex items-center gap-1.5">Download Bukti</a>
                </div>
            )}
        </div>
    );
};

const ParticipantDetailView = ({ item, user, loading, activeTab }) => {
    const [expandedLogId, setExpandedLogId] = useState(null);
    const [showSeverityHelp, setShowSeverityHelp] = useState(false);
    const navigate = useNavigate();
    const isSuperAdmin = user?.role === 'super_admin';
    const excludedCountEvents = ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start', 'full_recording_evidence', 'session_recording_evidence', 'low_light'];

    const calculateDuration = (start, end) => {
        if (!start || !end) return null;
        const diff = Math.floor((new Date(end) - new Date(start)) / 1000);
        const m = Math.floor(diff / 60);
        const s = diff % 60;
        if (m > 0 && s > 0) return `${m}m ${s}d`;
        if (m > 0) return `${m}m`;
        return `${s}d`;
    };

    const translateViolation = (type) => {
        const map = {
            'tab_switch': 'Pindah Tab Browser',
            'fullscreen_exit': 'Keluar Layar Penuh',
            'window_blur': 'Membuka Aplikasi Lain',
            'window_blur_start': 'Mulai Buka App Lain',
            'window_blur_end': 'Kembali ke Ujian',
            'window_blur_return': 'Kembali ke Ujian',
            'tab_switch_return': 'Kembali ke Ujian',
            'periodic_snapshot': 'Snapshot Kamera Rutin',
            'camera_error': 'Kamera Terputus',
            'disqualified': 'Diskualifikasi Sistem',
            'full_recording_evidence': 'Video Bukti Pelanggaran',
            'session_recording_evidence': 'Rekaman Video Sesi',
            'absent_timeout': 'Terlalu Lama Meninggalkan Halaman',
            'low_light': 'Peringatan: Pencahayaan Kurang'
        };
        if (map[type]) return map[type];
        return type?.replace(/_/g, ' ').split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ') || 'Kejadian';
    };

    const isSingleLogItem = activeTab === 'violations' && !!item?.event_type && !!item?.exam_attempt_id;
    if (isSingleLogItem) {
        const participantName = item?.attempt?.user?.name || item?.name || 'Peserta';
        const participantEmail = isSuperAdmin ? (item?.attempt?.user?.email || item?.email) : maskEmail(item?.attempt?.user?.email || item?.email);
        const evidenceItems = Array.isArray(item?.evidence_media) && item.evidence_media.length > 0
            ? item.evidence_media.map((evidence, index) => ({
                id: evidence.id || `detail-${index}`,
                mediaUrl: evidence.mediaUrl || evidence.url,
                mediaType: evidence.mediaType || evidence.type,
                isVideo: typeof evidence.isVideo === "boolean" ? evidence.isVideo : evidence.type === "video",
                label: evidence.label || `Bukti ${index + 1}`,
                createdAt: evidence.createdAt || evidence.created_at || item?.created_at || null,
                metaParts: evidence.metaParts || [],
            }))
            : (() => {
                const fallbackEvidence = buildEvidenceItem(item, "primary", item?.id || "detail");
                return fallbackEvidence ? [fallbackEvidence] : [];
            })();
        const primaryEvidence = evidenceItems[0] || null;
        const createdAt = formatTimestamp(item?.created_at);

        return (
            <div className="space-y-5">
                <div className="bg-zinc-50 p-5 rounded-xl border border-zinc-200 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white border border-zinc-200 flex items-center justify-center text-zinc-400 shrink-0"><User size={24} /></div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-zinc-900 truncate">{participantName}</h4>
                            <StatusBadge type="violation-indicator" status={item?.severity === 'fatal' ? 'cheated' : 'violation'} />
                        </div>
                        <p className="text-xs text-zinc-500 truncate mt-0.5 font-medium">{participantEmail || '-'}</p>
                    </div>
                </div>

                <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Kejadian</p>
                            <p className="text-sm font-semibold text-zinc-800 truncate">{translateViolation(item.event_type)}</p>
                        </div>
                        <span className={cn(
                            "text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0",
                            primaryEvidence?.isVideo ? "bg-blue-50 text-blue-700 border-blue-100" : "bg-red-50 text-red-700 border-red-100"
                        )}>
                            {primaryEvidence?.isVideo ? "Bukti Video" : "Bukti Foto"}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Severity</p>
                            <p className="text-sm font-semibold text-zinc-800">{String(item?.severity || '-').toUpperCase()}</p>
                        </div>
                        <div className="text-right sm:text-left">
                            <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Waktu</p>
                            <p className="text-sm font-semibold text-zinc-800">{createdAt}</p>
                        </div>
                    </div>

                    {evidenceItems.length > 0 ? (
                        <div className="space-y-3">
                            {evidenceItems.map((evidence) => (
                                <div key={evidence.id} className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 space-y-3">
                                    <div className="flex items-center justify-between gap-3">
                                        <p className="text-xs font-semibold text-zinc-800">{evidence.label}</p>
                                        <span className={cn(
                                            "text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0",
                                            evidence.isVideo ? "bg-blue-50 text-blue-700 border-blue-100" : "bg-zinc-50 text-zinc-700 border-zinc-200"
                                        )}>
                                            {evidence.isVideo ? "Video" : "Foto"}
                                        </span>
                                    </div>
                                    {evidence.metaParts.length > 0 ? (
                                        <p className="text-[10px] font-semibold text-zinc-600">
                                            {evidence.metaParts.join(' • ')}
                                        </p>
                                    ) : null}
                                    <MediaWrapper mediaUrl={evidence.mediaUrl} mediaType={evidence.mediaType} isVideo={evidence.isVideo} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-8 text-center text-xs text-zinc-500 border border-dashed border-zinc-200 rounded-xl">
                            Bukti media tidak tersedia untuk kejadian ini.
                        </div>
                    )}
                </div>
            </div>
        );
    }

    const attempt = item.latest_exam_attempt || item;
    const isParticipantsCompact = activeTab === 'participants';

    const totalQuestions =
        attempt?.total_questions ||
        (Array.isArray(attempt?.question_order) ? attempt.question_order.length : null) ||
        (Array.isArray(item?.question_order) ? item.question_order.length : null) ||
        60;
    const attemptStatus = (attempt?.status || item?.latest_exam_attempt?.status || item?.status || null) === 'disqualified'
        ? 'cheated'
        : (attempt?.status || item?.latest_exam_attempt?.status || item?.status || null);
    const isInProgressAttempt = attemptStatus === 'in_progress';
    const hasCompletedAttempt = ['submitted', 'forced_submitted', 'cheated'].includes(attemptStatus);

    const correctCount = attempt?.correct_answers_count ?? item.correct_count ?? 0;
    const answeredCount = attempt?.answered_count ?? item.answered_count ?? null;
    const flaggedCount = attempt?.flagged_count ?? item.flagged_count ?? null;
    const unansweredCount = typeof answeredCount === 'number' ? Math.max(0, totalQuestions - answeredCount) : null;

    const logs = item.proctoring_logs || attempt?.proctoring_logs || [];
    const penaltyBreakdown = item.penalty_breakdown || attempt?.penalty_breakdown || [];
    const penaltyPoints = attempt?.penalty_points ?? item.penalty_points ?? 0;
    const rawScore = attempt?.raw_score ?? item.raw_score ?? attempt?.score ?? item.score ?? 0;
    const finalScore = attempt?.score ?? item.score ?? 0;
    const incidentGroups = createIncidentGroups(logs);
    const totalEventsCount = incidentGroups.length;
    const warningsCount = logs.filter(l => l.event_type === 'low_light').length;
    const infoCount = logs.filter((log) => {
        const isWarning = log.event_type === 'low_light';
        const isEvidence = isVideoEvidenceLog(log);
        const isViolation = !isWarning && !excludedCountEvents.includes(log.event_type) && !isEvidence;
        return !isWarning && !isEvidence && !isViolation;
    }).length;
    const computedViolationsCount = Math.max(
        item.violations_count || 0,
        item.latest_exam_attempt?.violations_count || 0,
        logs.filter(l => !excludedCountEvents.includes(l.event_type)).length
    );
    const hasProctoringData = totalEventsCount > 0 || computedViolationsCount > 0;
    const isMobileAttempt = (attempt?.device_type || item.device_type || '').toLowerCase() === 'mobile';
    const mobileRiskSummary = buildMobileRiskSummary(logs);
    const monitoringLabels = isInProgressAttempt
        ? {
            totalEvents: 'Kejadian Live',
            violations: 'Pelanggaran Sementara',
            warnings: 'Peringatan Live',
            info: 'Info Sistem',
        }
        : undefined;

    const rawEmail =
        item?.email ||
        item?.user?.email ||
        attempt?.user?.email ||
        attempt?.participant?.email ||
        "";

    const rawName =
        item?.name ||
        item?.user?.name ||
        attempt?.user?.name ||
        attempt?.participant?.name ||
        "";

    const navigateTo = (path) => {
        const initialSearch = rawEmail || rawName || "";
        navigate(path, initialSearch ? { state: { initialSearch } } : undefined);
    };

    if (isParticipantsCompact) {
        return (
            <div className="space-y-5">
                <div className="bg-zinc-50 p-5 rounded-xl border border-zinc-200 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white border border-zinc-200 flex items-center justify-center text-zinc-400 shrink-0"><User size={24} /></div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-zinc-900 truncate">{(item.name || item.user?.name) || 'Peserta'}</h4>
                            <StatusBadge type="violation-indicator" status={item.latest_exam_attempt?.status === 'cheated' || item.status === 'cheated' ? 'cheated' : (computedViolationsCount > 0 ? 'violation' : 'clean')} />
                        </div>
                        <p className="text-xs text-zinc-500 truncate mt-0.5 font-medium">{isSuperAdmin ? (item.email || item.user?.email) : maskEmail(item.email || item.user?.email)}</p>
                    </div>
                </div>

                <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-5">
                    {isInProgressAttempt && (
                        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-medium text-blue-800 leading-relaxed">
                            Peserta masih berada dalam sesi ujian aktif. Angka dan kejadian di bawah ini bersifat sementara dan masih bisa berubah sampai sesi benar-benar selesai.
                        </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-5">
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-zinc-400"><Trophy size={14} /><span className="text-xs font-medium uppercase tracking-wider">{isInProgressAttempt ? 'Skor Sementara' : 'Skor Akhir'}</span></div>
                            <p className="text-sm font-semibold text-zinc-800">{attempt?.score || item.score || 0} <span className="text-xs text-zinc-400 ml-0.5 font-semibold">POIN</span></p>
                        </div>
                        <div className="space-y-2 text-right sm:text-left">
                            <div className="flex items-center justify-end sm:justify-start gap-2 text-zinc-400"><Clock size={14} /><span className="text-xs font-medium uppercase tracking-wider">Durasi</span></div>
                            <p className="text-sm font-semibold text-zinc-800">{calculateDuration(attempt?.started_at || item.started_at, attempt?.submitted_at || item.submitted_at) || (item.duration_formatted || "-")}</p>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-zinc-400"><Target size={14} /><span className="text-xs font-medium uppercase tracking-wider">{isInProgressAttempt ? 'Benar Saat Ini' : 'Jawaban Benar'}</span></div>
                            <p className="text-sm font-semibold text-zinc-800">{correctCount}/{totalQuestions} <span className="text-xs text-zinc-400 ml-0.5 font-semibold">SOAL</span></p>
                        </div>
                        <div className="space-y-2 text-right sm:text-left">
                            <div className="flex items-center justify-end sm:justify-start gap-2 text-zinc-400"><Monitor size={14} /><span className="text-xs font-medium uppercase tracking-wider">Perangkat</span></div>
                            <p className="text-sm font-semibold text-zinc-800 truncate">{formatAttemptDeviceType(attempt?.device_type || item.device_type || 'Personal Computer')}</p>
                            {isMobileAttempt ? <p className={`text-[11px] font-semibold ${mobileRiskSummary.tone}`}>{mobileRiskSummary.label}</p> : null}
                        </div>
                    </div>

                    {(penaltyPoints > 0 || penaltyBreakdown.length > 0) ? (
                        <PenaltyBreakdownPanel
                            breakdown={penaltyBreakdown}
                            totalPenalty={penaltyPoints}
                            rawScore={rawScore}
                            finalScore={finalScore}
                        />
                    ) : null}
                </div>

                <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Aksi Lanjutan</p>
                    </div>

                    <SummaryStats
                        totals={{ totalEvents: totalEventsCount, violations: computedViolationsCount, warnings: warningsCount, info: infoCount }}
                        labels={monitoringLabels}
                    />

                    {hasCompletedAttempt || hasProctoringData ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {hasCompletedAttempt ? (
                                <Button
                                    variant="dark"
                                    className="w-full justify-between"
                                    onClick={() => navigateTo("/admin/results")}
                                >
                                    <span className="inline-flex items-center gap-2"><Trophy size={16} /> Lihat Hasil Ujian</span>
                                    <ArrowRight size={16} />
                                </Button>
                            ) : null}

                            {hasProctoringData ? (
                                <Button
                                    variant={computedViolationsCount > 0 ? "danger" : "secondary"}
                                    className="w-full justify-between"
                                    onClick={() => navigateTo("/admin/violations")}
                                >
                                    <span className="inline-flex items-center gap-2"><ShieldAlert size={16} /> {isInProgressAttempt ? 'Lihat Monitoring Sesi' : 'Lihat Pelanggaran'}</span>
                                    <ArrowRight size={16} />
                                </Button>
                            ) : null}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3 text-xs font-medium text-zinc-600 leading-relaxed">
                            Peserta belum memiliki sesi ujian atau kejadian pengawasan yang bisa ditinjau. Tombol hasil ujian dan pelanggaran akan tersedia setelah sistem mencatat data yang relevan.
                        </div>
                    )}

                    {computedViolationsCount > 0 && (
                        <p className="text-xs font-medium text-zinc-600 leading-relaxed">
                            {isInProgressAttempt
                                ? <>Bukti foto/video dan detail kejadian di bawah ini dipakai untuk monitoring sementara. Rekap finalnya akan menyesuaikan setelah sesi selesai.</>
                                : <>Bukti foto/video dan detail kejadian ditampilkan lengkap di halaman <span className="font-semibold">Pelanggaran</span> atau pada modal detail di halaman <span className="font-semibold">Hasil Ujian</span>.</>}
                        </p>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <div className="bg-zinc-50 p-5 rounded-xl border border-zinc-200 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-white border border-zinc-200 flex items-center justify-center text-zinc-400 shrink-0"><User size={24} /></div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-zinc-900 truncate">{(item.name || item.user?.name) || 'Peserta'}</h4>
                        <StatusBadge type="violation-indicator" status={item.latest_exam_attempt?.status === 'cheated' || item.status === 'cheated' ? 'cheated' : (computedViolationsCount > 0 ? 'violation' : 'clean')} />
                    </div>
                    <p className="text-xs text-zinc-500 truncate mt-0.5 font-medium">{isSuperAdmin ? (item.email || item.user?.email) : maskEmail(item.email || item.user?.email)}</p>
                </div>
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-5">
                {isInProgressAttempt && (
                    <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-medium text-blue-800 leading-relaxed">
                        Peserta masih berada dalam sesi ujian aktif. Statistik dan log di bawah ini dipakai untuk monitoring berjalan, bukan hasil final.
                    </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-5">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-zinc-400"><Trophy size={14} /><span className="text-xs font-medium uppercase tracking-wider">{isInProgressAttempt ? 'Skor Sementara' : 'Skor Akhir'}</span></div>
                        <p className="text-sm font-semibold text-zinc-800">{attempt?.score || item.score || 0} <span className="text-xs text-zinc-400 ml-0.5 font-semibold">POIN</span></p>
                    </div>
                    <div className="space-y-2 text-right sm:text-left">
                        <div className="flex items-center justify-end sm:justify-start gap-2 text-zinc-400"><Clock size={14} /><span className="text-xs font-medium uppercase tracking-wider">Durasi</span></div>
                        <p className="text-sm font-semibold text-zinc-800">{calculateDuration(attempt?.started_at || item.started_at, attempt?.submitted_at || item.submitted_at) || (item.duration_formatted || "-")}</p>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-zinc-400"><Target size={14} /><span className="text-xs font-medium uppercase tracking-wider">{isInProgressAttempt ? 'Benar Saat Ini' : 'Jawaban Benar'}</span></div>
                        <p className="text-sm font-semibold text-zinc-800">{correctCount}/{totalQuestions} <span className="text-xs text-zinc-400 ml-0.5 font-semibold">SOAL</span></p>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-zinc-400"><Target size={14} /><span className="text-xs font-medium uppercase tracking-wider">Terjawab</span></div>
                        <p className="text-sm font-semibold text-zinc-800">
                            {typeof answeredCount === 'number' ? `${answeredCount}/${totalQuestions}` : '-'}
                            <span className="text-xs text-zinc-400 ml-0.5 font-semibold">SOAL</span>
                        </p>
                    </div>
                    <div className="space-y-2 text-right sm:text-left">
                        <div className="flex items-center justify-end sm:justify-start gap-2 text-zinc-400"><Target size={14} /><span className="text-xs font-medium uppercase tracking-wider">Ragu-ragu</span></div>
                        <p className="text-sm font-semibold text-zinc-800">
                            {typeof flaggedCount === 'number' ? flaggedCount : '-'}
                            <span className="text-xs text-zinc-400 ml-0.5 font-semibold">SOAL</span>
                        </p>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-zinc-400"><Target size={14} /><span className="text-xs font-medium uppercase tracking-wider">Tidak Terjawab</span></div>
                        <p className="text-sm font-semibold text-zinc-800">
                            {typeof unansweredCount === 'number' ? unansweredCount : '-'}
                            <span className="text-xs text-zinc-400 ml-0.5 font-semibold">SOAL</span>
                        </p>
                    </div>
                    <div className="space-y-2 text-right sm:text-left">
                        <div className="flex items-center justify-end sm:justify-start gap-2 text-zinc-400"><Monitor size={14} /><span className="text-xs font-medium uppercase tracking-wider">Perangkat</span></div>
                        <p className="text-sm font-semibold text-zinc-800 truncate">{formatAttemptDeviceType(attempt?.device_type || item.device_type || 'Personal Computer')}</p>
                        {isMobileAttempt ? <p className={`text-[11px] font-semibold ${mobileRiskSummary.tone}`}>{mobileRiskSummary.label}</p> : null}
                    </div>
                </div>

                {(penaltyPoints > 0 || penaltyBreakdown.length > 0) ? (
                    <PenaltyBreakdownPanel
                        breakdown={penaltyBreakdown}
                        totalPenalty={penaltyPoints}
                        rawScore={rawScore}
                        finalScore={finalScore}
                    />
                ) : null}
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5">
                <div className="flex items-center justify-between gap-3 mb-3">
                    <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">{isInProgressAttempt ? 'Monitoring Kejadian Sesi Berjalan' : 'Log Kejadian Lengkap'}</p>
                    <button
                        type="button"
                        onClick={() => setShowSeverityHelp((v) => !v)}
                        aria-expanded={showSeverityHelp}
                        aria-controls="severity-help"
                        title="Klik untuk melihat keterangan kategori"
                        className={cn(
                            "cursor-pointer inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                            showSeverityHelp
                                ? "bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800"
                                : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300"
                        )}
                    >
                        <HelpCircle size={16} />
                        Keterangan
                        <ChevronDown size={16} className={cn("transition-transform", showSeverityHelp && "rotate-180")} />
                    </button>
                </div>

                <div className="mb-4">
                    <SummaryStats
                        totals={{ totalEvents: totalEventsCount, violations: computedViolationsCount, warnings: warningsCount, info: infoCount }}
                        labels={monitoringLabels}
                    />
                </div>

                {showSeverityHelp && (
                    <div id="severity-help" className="mb-4 bg-white border border-zinc-200 rounded-xl p-4 text-xs text-zinc-600 space-y-2">
                        <p className="text-xs font-semibold text-zinc-800">Kategori & dampaknya</p>
                        <ul className="list-disc pl-5 space-y-1">
                            <li><span className="font-semibold text-red-700">Pelanggaran</span>: pindah tab, keluar layar penuh, membuka aplikasi lain, meninggalkan ujian terlalu lama, dan kejadian lain yang menambah hitungan pelanggaran.</li>
                            <li><span className="font-semibold text-amber-700">Peringatan</span>: khusus peringatan pencahayaan kurang (tidak menambah pelanggaran).</li>
                            <li><span className="font-semibold text-zinc-700">Info</span>: kejadian transisi/sistem seperti snapshot rutin atau “kembali ke ujian” (tidak menambah pelanggaran).</li>
                        </ul>
                        <p className="text-zinc-500 font-medium">
                            {isInProgressAttempt
                                ? <>Catatan: selama sesi masih berjalan, data ini dipakai untuk monitoring dan masih bisa berubah. Status akhir baru tetap setelah ujian selesai atau dihentikan sistem.</>
                                : <>Catatan: nilai ujian tidak berkurang oleh peringatan/info. Nilai akhir bisa menjadi <span className="font-semibold">0</span> karena semua jawaban salah, penalti menghabiskan nilai mentah, atau peserta <span className="font-semibold">diskualifikasi</span>.</>}
                        </p>
                    </div>
                )}

                {incidentGroups.length > 0 ? (
                    <div className="space-y-2">
                        {incidentGroups.map(({ id, log, evidenceItems }, i) => {
                            const hasMedia = evidenceItems.length > 0;
                            const isExpanded = expandedLogId === id;
                            const isWarning = log.event_type === 'low_light';
                            const isEvidence = log.event_type === RECORDING_EVIDENCE_EVENT;
                            const isViolation = !isWarning && !excludedCountEvents.includes(log.event_type) && !isEvidence;

                            return (
                                <div key={id} className={cn("bg-white rounded-xl border transition-all duration-200 overflow-hidden", isExpanded ? "border-zinc-400 shadow-sm" : "border-zinc-200/80 hover:border-zinc-400/70", hasMedia && "cursor-pointer")} onClick={() => hasMedia && setExpandedLogId(isExpanded ? null : id)}>
                                    <div className="px-4 py-3.5 flex justify-between items-center select-none">
                                        <div className="flex items-center gap-3">
                                            <div className={cn("w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0", isExpanded ? "bg-zinc-800 text-white" : "bg-zinc-100 text-zinc-400")}>{i+1}</div>
                                            <div className="flex flex-col gap-0.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-semibold text-zinc-700">{translateViolation(log.event_type)}</span>
                                                    <span className={cn(
                                                        "text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border",
                                                        isWarning ? "bg-amber-50 text-amber-700 border-amber-100" : isEvidence ? "bg-blue-50 text-blue-700 border-blue-100" : isViolation ? "bg-red-50 text-red-700 border-red-100" : "bg-zinc-50 text-zinc-600 border-zinc-100"
                                                    )}>
                                                        {isWarning ? "Peringatan" : isEvidence ? "Bukti" : isViolation ? (isInProgressAttempt ? "Sementara" : "Pelanggaran") : "Info"}
                                                    </span>
                                                </div>
                                                <span className="text-[10px] font-medium text-zinc-400">{formatTimestampTimeOnly(log.created_at)}</span>
                                            </div>
                                        </div>
                                        {hasMedia && (
                                            <div className="flex items-center gap-2">
                                                <span className="hidden sm:inline-flex text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-full border border-zinc-200 bg-zinc-50 text-zinc-600">
                                                    {evidenceItems.length} Bukti
                                                </span>
                                                <div className={cn("p-1.5 rounded-lg transition-colors", isExpanded ? "bg-zinc-100 text-zinc-900" : "bg-zinc-50 text-zinc-400")}>
                                                    {evidenceItems.some((evidence) => evidence.isVideo) ? <VideoIcon size={17} /> : <ImageIcon size={17} />}
                                                </div>
                                                <ChevronDown size={20} className={cn("text-zinc-400 transition-transform duration-300", isExpanded && "rotate-180")} />
                                            </div>
                                        )}
                                    </div>
                                    {isExpanded && hasMedia && (
                                        <div className="px-4 pb-4 animate-in slide-in-from-top-2 duration-300">
                                            <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 space-y-3">
                                                <div className="flex items-center justify-between gap-3">
                                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                                                        Bukti Terkait Kejadian Ini
                                                    </p>
                                                    <span className="text-[10px] font-medium text-zinc-500">
                                                        {evidenceItems.length} media
                                                    </span>
                                                </div>

                                                <div className="space-y-3">
                                                    {evidenceItems.map((evidence) => (
                                                        <div key={evidence.id} className="rounded-xl border border-zinc-200 bg-white p-3 space-y-3">
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div className="min-w-0">
                                                                    <p className="text-xs font-semibold text-zinc-800">{evidence.label}</p>
                                                                    {evidence.createdAt ? (
                                                                        <p className="text-[10px] font-medium text-zinc-400 mt-0.5">
                                                                            {formatTimestampTimeOnly(evidence.createdAt)}
                                                                        </p>
                                                                    ) : null}
                                                                </div>
                                                                <span className={cn(
                                                                    "text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0",
                                                                    evidence.isVideo ? "bg-blue-50 text-blue-700 border-blue-100" : "bg-zinc-50 text-zinc-700 border-zinc-200"
                                                                )}>
                                                                    {evidence.isVideo ? "Video" : "Foto"}
                                                                </span>
                                                            </div>

                                                            {evidence.metaParts.length > 0 ? (
                                                                <p className="text-[10px] font-semibold text-zinc-600">
                                                                    {evidence.metaParts.join(' • ')}
                                                                </p>
                                                            ) : null}

                                                            <MediaWrapper
                                                                mediaUrl={evidence.mediaUrl}
                                                                mediaType={evidence.mediaType}
                                                                isVideo={evidence.isVideo}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="py-8 text-center flex flex-col items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500 mb-1"><CheckCircle2 size={24} /></div>
                        <div className="space-y-1">
                            <p className="text-sm font-bold text-zinc-900 uppercase tracking-tight">Tidak Ada Pelanggaran</p>
                            <p className="text-xs font-medium text-zinc-500 max-w-60 leading-relaxed mx-auto italic">Sistem tidak mendeteksi aktivitas mencurigakan selama ujian.</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ParticipantDetailView;
