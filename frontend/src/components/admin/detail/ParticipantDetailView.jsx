import React, { useState } from "react";
import { User, Trophy, Clock, Target, Monitor, ShieldAlert, CheckCircle2, ChevronDown, Image as ImageIcon, Video as VideoIcon } from "lucide-react";
import { cn, maskEmail } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";

const MediaWrapper = ({ mediaUrl, mediaType, isVideo }) => {
    const [isLoaded, setIsLoaded] = useState(false);

    return (
        <div className="relative group/media overflow-hidden rounded-lg border border-zinc-100 bg-zinc-950 min-h-[160px] flex items-center justify-center">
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
                    className={cn("w-full aspect-video shadow-sm transition-opacity duration-300", isLoaded ? "opacity-100" : "opacity-0")}
                    onLoadedData={() => setIsLoaded(true)}
                />
            ) : (
                <img 
                    src={mediaUrl} 
                    alt="Bukti Pelanggaran" 
                    className={cn("w-full h-auto object-contain max-h-87.5 shadow-sm transition-opacity duration-300", isLoaded ? "opacity-100" : "opacity-0")}
                    onLoad={() => setIsLoaded(true)}
                />
            )}
            
            {isLoaded && (
                <div className="absolute top-2 right-2 opacity-0 group-hover/media:opacity-100 transition-opacity">
                    <a href={mediaUrl} download target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="bg-white/90 backdrop-blur px-2.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-900 shadow-xl hover:bg-white transition-all flex items-center gap-1.5">Download Bukti</a>
                </div>
            )}
        </div>
    );
};

const ParticipantDetailView = ({ item, user, loading, activeTab }) => {
    const [expandedLogId, setExpandedLogId] = useState(null);
    const isSuperAdmin = user?.role === 'super_admin';
    const excludedCountEvents = ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start', 'full_recording_evidence', 'low_light'];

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
            'full_recording_evidence': 'Rekaman Aktivitas Ujian',
            'absent_timeout': 'Terlalu Lama Meninggalkan Halaman',
            'low_light': 'Peringatan: Pencahayaan Kurang'
        };
        if (map[type]) return map[type];
        return type?.replace(/_/g, ' ').split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ') || 'Kejadian';
    };

    // Detail view for single proctoring log row (violations "logs" mode).
    const isSingleLogItem = activeTab === 'violations' && !!item?.event_type && !!item?.exam_attempt_id;
    if (isSingleLogItem) {
        const participantName = item?.attempt?.user?.name || item?.name || 'Peserta';
        const participantEmail = isSuperAdmin ? (item?.attempt?.user?.email || item?.email) : maskEmail(item?.attempt?.user?.email || item?.email);
        const mediaUrl = item?.media_path
            ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, '')}/storage/${item.media_path}`
            : (item?.media?.[0]?.media_url ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, '')}/storage/${item.media[0].media_url}` : null);
        const isVideo = item?.event_type === 'full_recording_evidence' || item?.media_type === 'video';
        const createdAt = item?.created_at ? new Date(item.created_at).toLocaleString('id-ID', { hour12: false }) : '-';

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
                            isVideo ? "bg-blue-50 text-blue-700 border-blue-100" : "bg-red-50 text-red-700 border-red-100"
                        )}>
                            {isVideo ? "Bukti Video" : "Bukti Foto"}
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

                    {mediaUrl ? (
                        <MediaWrapper mediaUrl={mediaUrl} mediaType={item?.media_type} isVideo={isVideo} />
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

    const totalQuestions =
        attempt?.total_questions ||
        (Array.isArray(attempt?.question_order) ? attempt.question_order.length : null) ||
        (Array.isArray(item?.question_order) ? item.question_order.length : null) ||
        60;

    const correctCount = attempt?.correct_answers_count ?? item.correct_count ?? 0;
    const answeredCount = attempt?.answered_count ?? item.answered_count ?? null;
    const flaggedCount = attempt?.flagged_count ?? item.flagged_count ?? null;
    const unansweredCount = typeof answeredCount === 'number' ? Math.max(0, totalQuestions - answeredCount) : null;

    const logs = item.proctoring_logs || attempt?.proctoring_logs || [];
    const warningsCount = logs.filter(l => l.event_type === 'low_light').length;
    const eventsCount = logs.length;
    const computedViolationsCount = Math.max(
        item.violations_count || 0,
        item.latest_exam_attempt?.violations_count || 0,
        logs.filter(l => !excludedCountEvents.includes(l.event_type)).length
    );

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
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-5">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-zinc-400"><Trophy size={14} /><span className="text-xs font-medium uppercase tracking-wider">Skor Akhir</span></div>
                        <p className="text-sm font-semibold text-zinc-800">{attempt?.score || item.score || 0} <span className="text-xs text-zinc-400 ml-0.5 font-semibold">POIN</span></p>
                    </div>
                    <div className="space-y-2 text-right sm:text-left">
                        <div className="flex items-center justify-end sm:justify-start gap-2 text-zinc-400"><Clock size={14} /><span className="text-xs font-medium uppercase tracking-wider">Durasi</span></div>
                        <p className="text-sm font-semibold text-zinc-800">{calculateDuration(attempt?.started_at || item.started_at, attempt?.submitted_at || item.submitted_at) || (item.duration_formatted || "-")}</p>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-zinc-400"><Target size={14} /><span className="text-xs font-medium uppercase tracking-wider">Jawaban Benar</span></div>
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
                        <p className="text-sm font-semibold text-zinc-800 capitalize truncate">{attempt?.device_type || item.device_type || 'Personal Computer'}</p>
                    </div>
                </div>
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                    <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Log Kejadian Lengkap</p>
                    <div className="flex items-center gap-1.5 text-zinc-900 font-semibold text-sm">
                        <ShieldAlert size={16} className={cn(computedViolationsCount > 0 ? "text-red-500" : "text-zinc-400")} />
                        <span>{computedViolationsCount} pelanggaran</span>
                        {warningsCount > 0 && <span className="text-amber-700">• {warningsCount} peringatan</span>}
                        <span className="text-zinc-400 font-semibold">• {eventsCount} kejadian</span>
                    </div>
                </div>

                {logs.length > 0 ? (
                    <div className="space-y-2">
                        {logs.map((log, i) => {
                            const hasMedia = log.media_path || log.media?.length > 0;
                            const mediaUrl = log.media_path ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, '')}/storage/${log.media_path}` : (log.media?.[0] ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, '')}/storage/${log.media[0].media_url}` : null);
                            const isExpanded = expandedLogId === log.id;
                            const isWarning = log.event_type === 'low_light';
                            const isEvidence = log.event_type === 'full_recording_evidence' || log.media_type === 'video';
                            const isViolation = !isWarning && !excludedCountEvents.includes(log.event_type) && !isEvidence;

                            return (
                                <div key={log.id || i} className={cn("bg-white rounded-xl border transition-all duration-200 overflow-hidden", isExpanded ? "border-zinc-400 shadow-sm" : "border-zinc-200/80 hover:border-zinc-400/70", hasMedia && "cursor-pointer")} onClick={() => hasMedia && setExpandedLogId(isExpanded ? null : log.id)}>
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
                                                        {isWarning ? "Peringatan" : isEvidence ? "Bukti" : isViolation ? "Pelanggaran" : "Info"}
                                                    </span>
                                                </div>
                                                <span className="text-[10px] font-medium text-zinc-400">{new Date(log.created_at).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit', second: '2-digit'})} WIB</span>
                                            </div>
                                        </div>
                                        {hasMedia && (
                                            <div className="flex items-center gap-2">
                                                <div className={cn("p-1.5 rounded-lg transition-colors", isExpanded ? "bg-zinc-100 text-zinc-900" : "bg-zinc-50 text-zinc-400")}>
                                                    {log.event_type === 'full_recording_evidence' || log.media_type === 'video' ? <VideoIcon size={17} /> : <ImageIcon size={17} />}
                                                </div>
                                                <ChevronDown size={20} className={cn("text-zinc-400 transition-transform duration-300", isExpanded && "rotate-180")} />
                                            </div>
                                        )}
                                    </div>
                                    {isExpanded && mediaUrl && (
                                        <div className="px-4 pb-4 animate-in slide-in-from-top-2 duration-300">
                                            <MediaWrapper 
                                                mediaUrl={mediaUrl} 
                                                mediaType={log.media_type} 
                                                isVideo={log.event_type === 'full_recording_evidence' || log.media_type === 'video'} 
                                            />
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
