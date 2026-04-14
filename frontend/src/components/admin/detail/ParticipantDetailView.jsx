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

    const logs = item.proctoring_logs || item.latest_exam_attempt?.proctoring_logs || [];
    const computedViolationsCount = Math.max(
        item.violations_count || 0,
        item.latest_exam_attempt?.violations_count || 0,
        logs.filter(l => !['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start', 'full_recording_evidence', 'low_light'].includes(l.event_type)).length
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
                <div className="grid grid-cols-2 gap-x-8 gap-y-5">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-zinc-400"><Trophy size={14} /><span className="text-xs font-medium uppercase tracking-wider">Skor Akhir</span></div>
                        <p className="text-sm font-semibold text-zinc-800">{item.latest_exam_attempt?.score || item.score || 0} <span className="text-xs text-zinc-400 ml-0.5 font-semibold">POIN</span></p>
                    </div>
                    <div className="space-y-2 text-right sm:text-left">
                        <div className="flex items-center justify-end sm:justify-start gap-2 text-zinc-400"><Clock size={14} /><span className="text-xs font-medium uppercase tracking-wider">Durasi</span></div>
                        <p className="text-sm font-semibold text-zinc-800">{calculateDuration(item.latest_exam_attempt?.started_at || item.started_at, item.latest_exam_attempt?.submitted_at || item.submitted_at) || (item.duration_formatted || "-")}</p>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-zinc-400"><Target size={14} /><span className="text-xs font-medium uppercase tracking-wider">Jawaban Benar</span></div>
                        <p className="text-sm font-semibold text-zinc-800">{item.latest_exam_attempt?.correct_answers_count || item.correct_count || 0} Soal</p>
                    </div>
                    <div className="space-y-2 text-right sm:text-left">
                        <div className="flex items-center justify-end sm:justify-start gap-2 text-zinc-400"><Monitor size={14} /><span className="text-xs font-medium uppercase tracking-wider">Perangkat</span></div>
                        <p className="text-sm font-semibold text-zinc-800 capitalize truncate">{item.latest_exam_attempt?.device_type || item.device_type || 'Personal Computer'}</p>
                    </div>
                </div>
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                    <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Log Kejadian Lengkap</p>
                    <div className="flex items-center gap-1.5 text-zinc-900 font-semibold text-sm">
                        <ShieldAlert size={16} className={cn(computedViolationsCount > 0 ? "text-red-500" : "text-zinc-400")} />
                        <span>{logs.length}x</span>
                    </div>
                </div>

                {logs.length > 0 ? (
                    <div className="space-y-2">
                        {logs.map((log, i) => {
                            const hasMedia = log.media_path || log.media?.length > 0;
                            const mediaUrl = log.media_path ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, '')}/storage/${log.media_path}` : (log.media?.[0] ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, '')}/storage/${log.media[0].media_url}` : null);
                            const isExpanded = expandedLogId === log.id;

                            return (
                                <div key={log.id || i} className={cn("bg-white rounded-xl border transition-all duration-200 overflow-hidden", isExpanded ? "border-zinc-400 shadow-sm" : "border-zinc-200/80 hover:border-zinc-400/70", hasMedia && "cursor-pointer")} onClick={() => hasMedia && setExpandedLogId(isExpanded ? null : log.id)}>
                                    <div className="px-4 py-3.5 flex justify-between items-center select-none">
                                        <div className="flex items-center gap-3">
                                            <div className={cn("w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0", isExpanded ? "bg-zinc-800 text-white" : "bg-zinc-100 text-zinc-400")}>{i+1}</div>
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-sm font-semibold text-zinc-700">{translateViolation(log.event_type)}</span>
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
