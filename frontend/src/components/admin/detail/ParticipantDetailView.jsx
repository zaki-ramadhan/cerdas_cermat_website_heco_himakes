import React, { useState } from "react";
import { User, Trophy, Clock, Target, Monitor, BarChart3, Activity, ShieldAlert, CheckCircle2, ChevronDown, Image as ImageIcon, Video as VideoIcon } from "lucide-react";
import { cn, maskEmail } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";

const ParticipantDetailView = ({ item, user, loading, activeTab }) => {
    const [expandedLogId, setExpandedLogId] = useState(null);
    const isSuperAdmin = user?.role === 'super_admin';

    const calculateDuration = (start, end) => {
        if (!start || !end) return null;
        const diff = Math.floor((new Date(end) - new Date(start)) / 1000);
        return `${Math.floor(diff / 60)}m ${diff % 60}s`;
    };

    const translateViolation = (type) => {
        const map = {
            'tab_switch': 'Pindah Tab Browser',
            'fullscreen_exit': 'Keluar Layar Penuh',
            'window_blur': 'Membuka Aplikasi Lain',
            'window_blur_start': 'Mulai Buka App Lain',
            'window_blur_end': 'Kembali ke Ujian',
            'periodic_snapshot': 'Snapshot Kamera'
        };
        return map[type] || type.replace(/_/g, ' ');
    };

    const logs = item.latest_exam_attempt?.proctoring_logs || item.proctoring_logs || [];
    const computedViolationsCount = Math.max(
        item.latest_exam_attempt?.violations_count || 0,
        item.violations_count || 0,
        logs.length
    );

    return (
        <div className="space-y-5">
            <div className="bg-zinc-50 p-5 rounded-xl border border-zinc-100 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-white border border-zinc-200 flex items-center justify-center text-zinc-400 shrink-0 shadow-sm"><User size={24} /></div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <h4 className="text-sm font-medium text-zinc-900 truncate">{(item.name || item.user?.name) || 'Peserta'}</h4>
                        <StatusBadge type="violation-indicator" status={item.latest_exam_attempt?.status === 'cheated' || item.status === 'cheated' ? 'cheated' : (item.violations_count > 0 ? 'violation' : 'clean')} />
                    </div>
                    <p className="text-xs font-medium text-zinc-500 truncate mt-0.5">{isSuperAdmin ? (item.email || item.user?.email) : maskEmail(item.email || item.user?.email)}</p>
                </div>
            </div>

            <div className="bg-white border border-zinc-100 rounded-xl p-5 space-y-5">
                <div className="grid grid-cols-2 gap-x-8 gap-y-5">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 text-zinc-400"><Trophy size={14} /><span className="text-[10px] font-bold uppercase tracking-wider">Skor Akhir</span></div>
                        <p className="text-sm font-medium text-zinc-900">{item.latest_exam_attempt?.score || item.score || 0} <span className="text-[10px] text-zinc-400 ml-0.5 font-bold">POIN</span></p>
                    </div>
                    <div className="space-y-1 text-right sm:text-left">
                        <div className="flex items-center justify-end sm:justify-start gap-2 text-zinc-400"><Clock size={14} /><span className="text-[10px] font-bold uppercase tracking-wider">Durasi</span></div>
                        <p className="text-sm font-medium text-zinc-800">{calculateDuration(item.latest_exam_attempt?.started_at || item.started_at, item.latest_exam_attempt?.submitted_at || item.submitted_at) || (item.duration_minutes ? `${item.duration_minutes}m` : "-")}</p>
                    </div>
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 text-zinc-400"><Target size={14} /><span className="text-[10px] font-bold uppercase tracking-wider">Jawaban Benar</span></div>
                        <p className="text-sm font-medium text-zinc-800">{item.latest_exam_attempt?.correct_answers_count || item.correct_count || 0} Soal</p>
                    </div>
                    <div className="space-y-1 text-right sm:text-left">
                        <div className="flex items-center justify-end sm:justify-start gap-2 text-zinc-400"><Monitor size={14} /><span className="text-[10px] font-bold uppercase tracking-wider">Perangkat</span></div>
                        <p className="text-sm font-medium text-zinc-800 capitalize truncate">{item.latest_exam_attempt?.device_type || item.device_type || 'Personal Computer'}</p>
                    </div>
                </div>
                
                {item.latest_exam_attempt?.category_analysis && Object.keys(item.latest_exam_attempt.category_analysis).length > 0 && (
                    <div className="pt-4 border-t border-zinc-100 space-y-3">
                        <div className="flex items-center gap-2 text-zinc-400"><BarChart3 size={14} /><span className="text-[10px] font-bold uppercase tracking-wider">Analisis Kategori</span></div>
                        <div className="grid gap-2">
                            {Object.entries(item.latest_exam_attempt.category_analysis).map(([cat, stats]) => (
                                <div key={cat} className="space-y-1.5">
                                    <div className="flex justify-between items-center text-[10px] font-bold">
                                        <span className="text-zinc-600 truncate mr-4">{cat}</span>
                                        <span className="text-zinc-900 shrink-0">{stats.correct} / {stats.total}</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                                        <div 
                                            className={cn("h-full rounded-full transition-all duration-1000", (stats.correct/stats.total) > 0.7 ? "bg-emerald-500" : (stats.correct/stats.total) > 0.4 ? "bg-blue-500" : "bg-zinc-400")} 
                                            style={{ width: `${(stats.correct / stats.total) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {logs.length > 0 && (
                <div className="bg-white rounded-xl p-5 space-y-4 border border-zinc-100">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-blue-50 rounded-lg"><Activity size={16} className="text-blue-600" /></div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-blue-600">Analisis Perilaku Cerdas</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        {(() => {
                            const totalOutsideSec = logs.reduce((acc, curr) => acc + (parseInt(curr.duration) || 0), 0);
                            const tabSwitches = logs.filter(l => ['tab_switch', 'window_blur', 'Meninggalkan Tab'].includes(l.event_type)).length;
                            const formattedTime = totalOutsideSec > 60 ? `${Math.floor(totalOutsideSec / 60)}m ${totalOutsideSec % 60}s` : `${totalOutsideSec} Detik`;
                            return (
                                <>
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-bold text-zinc-500 uppercase">Waktu di Luar App</p>
                                        <p className={cn("text-sm font-bold", totalOutsideSec > 30 ? "text-red-600" : "text-emerald-600")}>{formattedTime}</p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-bold text-zinc-500 uppercase">Frekuensi Keluar</p>
                                        <p className={cn("text-sm font-bold", tabSwitches > 3 ? "text-red-600" : "text-zinc-700")}>{tabSwitches} Kali</p>
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                    
                    <div className="pt-3 border-t border-zinc-100">
                        {(() => {
                            const totalSec = logs.reduce((acc, curr) => acc + (parseInt(curr.duration) || 0), 0);
                            if (totalSec > 60) return <p className="text-[12px] text-zinc-500 leading-relaxed font-medium">Peserta menghabiskan cukup banyak waktu di luar aplikasi. Ini adalah indikator kuat pencarian jawaban di internet.</p>;
                            if (totalSec > 0) return <p className="text-[12px] text-zinc-500 leading-relaxed font-medium">Peserta sempat keluar aplikasi namun dalam durasi singkat. Masih dalam batas toleransi wajar.</p>;
                            return <p className="text-[12px] text-zinc-500 leading-relaxed font-medium">Tidak ada aktivitas keluar jendela aplikasi yang terdeteksi.</p>;
                        })()}
                    </div>
                </div>
            )}

            <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Log Integritas</p>
                    <div className="flex items-center gap-1.5 text-zinc-900 font-bold text-xs">
                        <ShieldAlert size={14} className="text-red-500" />
                        <span>{computedViolationsCount} Kejadian</span>
                    </div>
                </div>
                {loading && activeTab === 'results' && computedViolationsCount > 0 ? (
                    <div className="py-8 text-center flex flex-col items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-500 animate-pulse"><Activity size={18} /></div>
                        <p className="text-xs font-medium text-zinc-500">Memuat detail pelanggaran...</p>
                    </div>
                ) : logs.length > 0 ? (
                    <div className="space-y-2">
                        {logs.map((log, i) => {
                            const hasMedia = log.media?.length > 0 || log.media_path;
                            const mediaUrl = log.media_path ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, '')}/storage/${log.media_path}` : (log.media?.[0] ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, '')}/storage/${log.media[0].media_url}` : null);
                            const isExpanded = expandedLogId === log.id;

                            return (
                                <div 
                                    key={i} 
                                    className={cn(
                                        "bg-white rounded-xl border transition-all duration-200 overflow-hidden",
                                        isExpanded ? "border-blue-200 ring-1 ring-blue-50 shadow-sm" : "border-zinc-200/60 hover:border-zinc-300",
                                        hasMedia && "cursor-pointer"
                                    )}
                                    onClick={() => hasMedia && setExpandedLogId(isExpanded ? null : log.id)}
                                >
                                    <div className="px-4 py-3.5 flex justify-between items-center select-none">
                                        <div className="flex items-center gap-3">
                                            <div className={cn("w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0", isExpanded ? "bg-blue-600 text-white" : "bg-zinc-100 text-zinc-400")}>{i+1}</div>
                                            <div className="flex flex-col">
                                                <span className="text-xs font-bold text-zinc-700">{translateViolation(log.event_type)}</span>
                                                <span className="text-[10px] font-medium text-zinc-400">{new Date(log.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second: '2-digit'})}</span>
                                            </div>
                                        </div>
                                        {hasMedia && (
                                            <div className="flex items-center gap-2">
                                                <div className={cn("p-1.5 rounded-lg transition-colors", isExpanded ? "bg-blue-50 text-blue-600" : "bg-zinc-50 text-zinc-400")}>
                                                    {log.media_type === 'video' || (log.media?.[0]?.media_type === 'video') ? <VideoIcon size={14} /> : <ImageIcon size={14} />}
                                                </div>
                                                <ChevronDown size={16} className={cn("text-zinc-400 transition-transform duration-300", isExpanded && "rotate-180 text-blue-600")} />
                                            </div>
                                        )}
                                    </div>
                                    {isExpanded && mediaUrl && (
                                        <div className="px-4 pb-4 animate-in slide-in-from-top-2 duration-300">
                                            <div className="relative group/media overflow-hidden rounded-lg border border-zinc-100 bg-zinc-950">
                                                {log.media_type === 'video' || (log.media?.[0]?.media_type === 'video') ? (
                                                    <video src={mediaUrl} controls className="w-full aspect-video shadow-sm" />
                                                ) : (
                                                    <img src={mediaUrl} alt="Bukti Pelanggaran" className="w-full h-auto object-contain max-h-[350px] shadow-sm" />
                                                )}
                                                <div className="absolute top-2 right-2 opacity-0 group-hover/media:opacity-100 transition-opacity">
                                                    <a href={mediaUrl} download target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="bg-white/90 backdrop-blur px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-zinc-900 shadow-xl hover:bg-white transition-all flex items-center gap-1.5">Download File</a>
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
                            <p className="text-xs font-medium text-zinc-500 max-w-[240px] leading-relaxed mx-auto">Sistem tidak mendeteksi aktivitas mencurigakan selama sesi ujian peserta ini berjalan.</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ParticipantDetailView;
