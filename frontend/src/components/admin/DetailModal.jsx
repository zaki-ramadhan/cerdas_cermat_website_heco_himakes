import React from 'react';
import { 
    X, CheckCircle2, AlertTriangle, Smartphone, Monitor, Target, ShieldAlert, Inbox 
} from 'lucide-react';

import { Card, Button, Badge } from '@/components/ui';
import { cn } from '@/utils/utils';
import { StatusBadge } from '@/components/StatusBadge';

const DetailModal = ({ isOpen, onClose, activeTab, selectedItem }) => {
    if (!isOpen || !selectedItem) return null;

    const calculateDuration = (start, end) => {
        if (!start || !end) return null;
        const diff = Math.floor((new Date(end) - new Date(start)) / 1000);
        const m = Math.floor(diff / 60);
        const s = diff % 60;
        return `${m}m ${s}s`;
    };

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-6 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
            <Card className="relative w-full max-w-lg bg-white shadow-xl rounded-xl border border-zinc-200 animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
                <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/30 shrink-0">
                    <h3 className="text-xs font-bold text-zinc-900 uppercase">Inspeksi Data</h3>
                    <button onClick={onClose} className="text-zinc-400 hover:text-zinc-900 transition-colors cursor-pointer"><X size={22} /></button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <div className="space-y-6 text-zinc-800">
                        {activeTab === 'questions' ? (
                            <div className="space-y-4">
                                <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                                    <p className="text-xs font-bold text-zinc-400 uppercase mb-2">Pertanyaan</p>
                                    <p className="text-sm font-medium">{selectedItem.question_text}</p>
                                    {selectedItem.image_url && (
                                        <div className="mt-4 rounded-lg overflow-hidden border border-zinc-200 shadow-sm bg-white">
                                            <img src={selectedItem.image_url} alt="Soal" className="w-full h-auto object-contain max-h-[300px]" />
                                        </div>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <p className="text-xs font-bold text-zinc-400 uppercase">Pilihan Jawaban</p>
                                    {selectedItem.options?.map((opt, i) => (
                                        <div key={i} className={cn("p-3 rounded-lg border flex items-center gap-3", opt.is_correct ? "bg-green-50 border-green-200 text-green-800" : "bg-white border-zinc-200 text-zinc-600")}>
                                            <div className={cn("w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold border", opt.is_correct ? "bg-green-600 text-white border-green-600" : "bg-zinc-100 border-zinc-200")}>{String.fromCharCode(65+i)}</div>
                                            <span className="text-sm">{opt.option_text}</span>
                                            {opt.is_correct && <CheckCircle2 size={16} className="ml-auto text-green-600" />}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center gap-5 pb-6 border-b border-zinc-50">
                                    {selectedItem.image_url ? (
                                        <div className="w-32 h-32 rounded-xl border border-gray-100 shadow-sm overflow-hidden bg-gray-50">
                                            <img src={selectedItem.image_url} alt="Detail" className="w-full h-full object-contain" />
                                        </div>
                                    ) : (
                                        <div className="w-16 h-16 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-2xl font-bold text-blue-600 shadow-inner overflow-hidden">
                                            {selectedItem.avatar ? <img src={selectedItem.avatar} className="w-full h-full object-cover" alt="avatar" /> : <span className="font-black">{(selectedItem.name || selectedItem.code || 'Q').charAt(0)}</span>}
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-xl font-bold text-zinc-900 truncate">{selectedItem.name || selectedItem.code || 'Objek Sistem'}</h4>
                                        <div className="mt-1">
                                            {(activeTab === 'participants' || activeTab === 'dashboard') && (
                                                <StatusBadge 
                                                    type={activeTab} 
                                                    status={selectedItem.latest_exam_attempt?.status} 
                                                />
                                            )}
                                            {activeTab === 'violations' && (
                                                <Badge variant="destructive" className="capitalize">
                                                    {selectedItem.event_type?.replace(/_/g, ' ')}
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                
                                {activeTab === 'violations' && (
                                    <div className="space-y-4">
                                        <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                                            <p className="text-xs font-bold text-zinc-400 uppercase mb-2">Waktu & Detail</p>
                                            <p className="text-sm font-semibold text-zinc-700">
                                                {new Date(selectedItem.created_at).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })}
                                            </p>
                                            <p className="text-xs text-zinc-500 mt-1">{selectedItem.details?.message || 'Pelanggaran terdeteksi oleh sistem otomatis.'}</p>
                                        </div>
                                        
                                        {selectedItem.media_url && (
                                            <div className="space-y-2">
                                                <p className="text-xs font-bold text-zinc-400 uppercase">Bukti Digital</p>
                                                <div className="rounded-xl overflow-hidden border border-zinc-200 bg-zinc-900 aspect-video flex items-center justify-center">
                                                    {selectedItem.media_type === 'image' ? (
                                                        <img src={selectedItem.media_url} className="w-full h-full object-contain" alt="Bukti Pelanggaran" />
                                                    ) : (
                                                        <video src={selectedItem.media_url} controls className="w-full h-full" />
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeTab === 'participants' && (
                                    <div className="space-y-6 font-medium">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className={cn("p-4 rounded-xl border", selectedItem.latest_exam_attempt ? "bg-blue-50 border-blue-100 text-blue-700" : "bg-zinc-50 border-zinc-100 opacity-60")}>
                                                <p className="text-xs font-bold text-zinc-400 uppercase mb-1">Skor Akhir</p>
                                                <div className="flex items-baseline gap-1">
                                                    <span className="text-2xl font-black">{selectedItem.latest_exam_attempt?.score || 0}</span>
                                                    <span className="text-xs font-bold text-zinc-400">Poin</span>
                                                </div>
                                            </div>
                                            <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                                                <p className="text-xs font-bold text-zinc-400 uppercase mb-1">Durasi</p>
                                                <p className="text-sm font-bold text-zinc-800">{calculateDuration(selectedItem.latest_exam_attempt?.started_at, selectedItem.latest_exam_attempt?.submitted_at) || "-"}</p>
                                            </div>
                                        </div>
                                        {selectedItem.latest_exam_attempt?.proctoring_logs?.length > 0 ? (
                                            <div className="mt-4 border-t border-zinc-100 pt-4">
                                                <h5 className="text-xs font-bold text-red-600 uppercase mb-3 flex items-center gap-2"><AlertTriangle size={14} /> Riwayat Pelanggaran</h5>
                                                <div className="space-y-2 max-h-[150px] overflow-y-auto pr-2">
                                                    {selectedItem.latest_exam_attempt.proctoring_logs.map((log, i) => (
                                                        <div key={i} className="flex items-start gap-3 p-2 bg-red-50/50 rounded-lg border border-red-100 text-xs">
                                                            <div className="mt-0.5 text-red-500 font-bold shrink-0">{i+1}.</div>
                                                            <div>
                                                                <p className="font-semibold text-red-800 capitalize">{log.event_type.replace(/_/g, ' ')}</p>
                                                                <p className="text-red-500 text-[10px]">{new Date(log.created_at).toLocaleTimeString()}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : (!selectedItem.latest_exam_attempt ? (
                                            <div className="bg-zinc-50 border border-zinc-100 p-6 rounded-xl flex flex-col items-center text-center gap-3">
                                                <Inbox size={32} className="text-zinc-300" />
                                                <p className="text-xs font-bold text-zinc-500 uppercase tracking-normal">Belum Ada Data Ujian</p>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-3 gap-3">
                                                <div className="text-center p-3 bg-zinc-50 rounded-lg border border-zinc-100">
                                                    <Target size={14} className="mx-auto text-green-500 mb-1" />
                                                    <p className="text-xs font-bold text-zinc-800">{selectedItem.latest_exam_attempt.correct_answers_count || 0}</p>
                                                </div>
                                                <div className="text-center p-3 bg-zinc-50 rounded-lg border border-zinc-100">
                                                    <ShieldAlert size={14} className="mx-auto text-red-500 mb-1" />
                                                    <p className="text-xs font-bold text-zinc-800">{selectedItem.latest_exam_attempt.proctoring_logs_count || 0}</p>
                                                </div>
                                                <div className="text-center p-3 bg-zinc-50 rounded-lg border border-zinc-100">
                                                    {selectedItem.latest_exam_attempt.device_type === 'mobile' ? <Smartphone size={14} className="mx-auto text-zinc-500 mb-1" /> : <Monitor size={14} className="mx-auto text-zinc-500 mb-1" />}
                                                    <p className="text-xs font-bold text-zinc-800 capitalize">{selectedItem.latest_exam_attempt.device_type || 'PC'}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>

                <div className="p-6 border-t border-zinc-100 bg-white shrink-0">
                    <Button onClick={onClose} className="w-full bg-zinc-900 text-white rounded-lg h-12 font-bold shadow-none hover:bg-zinc-800 transition-all cursor-pointer">Tutup Inspeksi</Button>
                </div>
            </Card>
        </div>
    );
};

export default DetailModal;
