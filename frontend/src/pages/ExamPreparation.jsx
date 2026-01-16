/* eslint-disable no-unused-vars */
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router';
import Webcam from 'react-webcam';
import { toast } from 'react-toastify';
import api from '../api/axios';
import { cn } from '../utils/utils';
import { Card, CardContent, Button, Input, Badge } from '../components/ui';
import { Loader2, CheckCircle2, XCircle, AlertCircle, Monitor, Video, KeyRound, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ExamPreparation = () => {
    const [step, setStep] = useState(1);
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    
    // Exam Details
    const [examDetails, setExamDetails] = useState({ duration: 0, questions_count: 0 });
    
    // Real States
    const [cameraReady, setCameraReady] = useState(false);
    const [micReady, setMicReady] = useState(false);
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [browserSupported, setBrowserSupported] = useState(false);
    const [retryKey, setRetryKey] = useState(0);
    const [readTimer, setReadTimer] = useState(5);
    const [agreed, setAgreed] = useState(false);

    const webcamRef = useRef(null);
    const navigate = useNavigate();

    const requestMediaAccess = useCallback(async () => {
        setError('');
        try {
            // Force re-request using native API
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            handleUserMedia(stream);
            setRetryKey(prev => prev + 1); // Remount webcam component
            toast.success('Akses perangkat berhasil diaktifkan');
        } catch (err) {
            console.error("Media access error:", err);
            handleUserMediaError(err);
        }
    }, []);

    useEffect(() => {
        // 1. Real Browser Support Check
        const supportsMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
        const supportsRecorder = typeof MediaRecorder !== 'undefined';
        setBrowserSupported(supportsMedia && supportsRecorder);

        // 2. Real Online Status Listener
        const handleStatusChange = () => setIsOnline(navigator.onLine);
        window.addEventListener('online', handleStatusChange);
        window.addEventListener('offline', handleStatusChange);

        return () => {
            window.removeEventListener('online', handleStatusChange);
            window.removeEventListener('offline', handleStatusChange);
        };
    }, []);

    useEffect(() => {
        let interval;
        if (step === 3 && agreed && readTimer > 0) {
            interval = setInterval(() => {
                setReadTimer(prev => prev - 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [step, readTimer, agreed]);

    const handleValidateCode = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const trimmedCode = code.trim();
        try {
            const response = await api.post('/exam/validate-code', { code: trimmedCode });

            if (response.data.is_resume) {
                toast.info('Sesi sebelumnya ditemukan. Melanjutkan ujian...');
            } else {
                toast.success('Kode akses valid! Silakan persiapkan perangkat Anda.');
            }

            setExamDetails({
                duration: response.data.duration,
                questions_count: response.data.questions_count
            });

            setStep(2);
        } catch (err) {
            console.error("Validation error:", err);
            const msg = err.response?.data?.message || 'Kode akses tidak valid';
            setError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleUserMedia = useCallback((stream) => {
        setCameraReady(true);
        const audioTracks = stream.getAudioTracks();
        const videoTracks = stream.getVideoTracks();

        if (audioTracks.length > 0 && audioTracks[0].enabled) {
            setMicReady(true);
        } else {
            setMicReady(false);
        }

        // Listen for manual track termination (e.g., from browser bar)
        [...audioTracks, ...videoTracks].forEach(track => {
            track.onended = () => {
                if (track.kind === 'video') setCameraReady(false);
                if (track.kind === 'audio') {
                    setMicReady(false);
                }
            };
        });
    }, []);

    const handleUserMediaError = useCallback((err) => {
        let msg = 'Akses kamera atau mikrofon ditolak.';
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
            msg = 'Akses diblokir oleh browser. Silakan klik ikon GEMBOK di address bar (pojok kiri atas) dan aktifkan Izin Kamera & Mikrofon, lalu coba lagi.';
        }
        setError(msg);
        toast.error(msg, { autoClose: 7000 });
        setCameraReady(false);
        setMicReady(false);
    }, []);

    const handleStartExam = async () => {
        if (!cameraReady || !micReady || !isOnline || !browserSupported || !agreed) {
            setError("Mohon setujui tata tertib dan pastikan semua perangkat siap.");
            return;
        }

        try {
            if (document.documentElement.requestFullscreen) {
                await document.documentElement.requestFullscreen();
            }
        } catch (e) {
            console.error("Fullscreen denied", e);
            setError("Gagal masuk mode layar penuh. Silakan coba lagi.");
            return;
        }

        setLoading(true);
        try {
            const deviceType = /Mobi|Android/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
            const response = await api.post('/exam/start', { code: code.trim(), device_type: deviceType });
            localStorage.setItem('exam_attempt', JSON.stringify(response.data.attempt));
            navigate('/exam/main');
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal memulai sesi ujian');
            document.exitFullscreen?.();
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 relative">
             <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

            <AnimatePresence mode="wait">
                {/* ... existing steps ... */}
                {step === 1 && (
                    <motion.div
                        key="step1"
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="w-full max-w-md z-10"
                    >
                        <Card className="border border-slate-200 shadow-sm bg-white">
                            <div className="p-6 pb-0">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-10 h-10 bg-blue-50 border border-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                                        <KeyRound className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-800">Verifikasi Kode Akses</h2>
                                        <p className="text-slate-500 text-xs">Masukkan kode akses untuk memulai ujian.</p>
                                    </div>
                                </div>
                            </div>

                            <CardContent className="px-6 pb-6 pt-0">
                                <form onSubmit={handleValidateCode} className="space-y-3">
                                    <div>
                                        <label className={cn("mb-2 text-xs font-semibold uppercase tracking-wider", error ? "text-red-600" : "text-slate-500")}>Kode Akses</label>
                                        <Input
                                            className={cn(
                                                "mt-2 font-mono text-center text-2xl tracking-[0.2em] h-14 uppercase transition-all rounded-lg bg-white placeholder:text-slate-300",
                                                error ? "border-red-500 focus:ring-red-200 ring-2 ring-red-100" : "border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                                            )}
                                            placeholder="XXXX-XXXX"
                                            value={code}
                                            onChange={(e) => setCode(e.target.value)}
                                            maxLength={12}
                                            autoFocus
                                        />
                                        {error && <p className="mt-1.5 text-[11px] text-red-600 font-medium flex items-center gap-1">
                                            <AlertCircle size={12} />
                                            {error}
                                        </p>}
                                    </div>

                                    <Button
                                        className="w-full h-12 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm"
                                        disabled={loading || !code}
                                    >
                                        {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : 'Validasi Kode'}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                        <div className="text-center mt-6">
                            <button onClick={() => navigate('/')} className="text-sm text-slate-400 hover:text-slate-600 transition-colors">
                                Kembali ke Beranda
                            </button>
                        </div>
                    </motion.div>
                )}

                {step === 2 && (
                    <motion.div
                        key="step2"
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="w-full max-w-3xl z-10"
                    >
                        <Card className="border border-slate-200 shadow-sm bg-white overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-white border border-slate-200 rounded-md shadow-sm">
                                        <Monitor className="w-4 h-4 text-slate-600" />
                                    </div>
                                    <h2 className="text-sm font-bold text-slate-700">Persiapan Sesi Ujian</h2>
                                </div>
                                <Badge variant={(cameraReady && micReady) ? 'success' : 'secondary'} className="rounded-md font-medium">
                                    {(cameraReady && micReady) ? 'Siap' : 'Menunggu Akses'}
                                </Badge>
                            </div>

                            <CardContent className="grid lg:grid-cols-5 gap-8 p-6">
                                <div className="lg:col-span-3 space-y-3">
                                    <div className="bg-slate-900 rounded-lg overflow-hidden aspect-video relative flex items-center justify-center border border-slate-800 shadow-inner">
                                        <Webcam
                                            key={retryKey}
                                            audio={true}
                                            ref={webcamRef}
                                            mirrored={true}
                                            screenshotFormat="image/jpeg"
                                            onUserMedia={handleUserMedia}
                                            onUserMediaError={handleUserMediaError}
                                            className="w-full h-full object-cover"
                                            videoConstraints={{
                                                width: 640,
                                                height: 480,
                                                facingMode: "user"
                                            }}
                                        />
                                        {!cameraReady && (
                                            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                                                <Video className="w-8 h-8 mb-2 opacity-50" />
                                                <span className="text-xs font-medium">Meminta akses kamera & mikrofon...</span>
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 text-center">
                                        Pastikan wajah Anda terlihat jelas dalam kotak di atas.
                                    </p>
                                </div>

                                <div className="lg:col-span-2 flex flex-col justify-between py-2">
                                    <div className="space-y-4">
                                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-4">
                                            <h3 className="text-xs font-bold text-blue-700 uppercase tracking-widest mb-2">Panduan Persiapan:</h3>
                                            <ul className="text-[11px] text-blue-600 space-y-1.5 font-medium">
                                                <li className="flex items-center gap-2">
                                                    <CheckCircle2 className="w-3 h-3 text-blue-500" />
                                                    <span>Berpakaian rapi dan sopan</span>
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <CheckCircle2 className="w-3 h-3 text-blue-500" />
                                                    <span>Pencahayaan ruangan cukup terang</span>
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <CheckCircle2 className="w-3 h-3 text-blue-500" />
                                                    <span>Lingkungan tenang (tidak berisik)</span>
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <CheckCircle2 className="w-3 h-3 text-blue-500" />
                                                    <span>Dilarang bertanya/berteriak</span>
                                                </li>
                                            </ul>
                                        </div>
                                        <div className="space-y-2">
                                            <CheckItem label="Browser Support" status={browserSupported} />
                                            <CheckItem label="Koneksi Internet" status={isOnline} />
                                            <CheckItem label="Akses Kamera" status={cameraReady} onRetry={requestMediaAccess} />
                                            <CheckItem label="Akses Mikrofon" status={micReady} onRetry={requestMediaAccess} />
                                        </div>
                                    </div>
                                    <Button
                                        className="w-full mt-6 bg-slate-700 hover:bg-slate-800 text-white rounded-lg h-11 text-sm font-medium transition-all"
                                        disabled={!cameraReady || !micReady || !isOnline || !browserSupported}
                                        onClick={() => setStep(3)}
                                    >
                                        Lanjut
                                        <ArrowRight className="ml-2 w-4 h-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}

                {step === 3 && (
                    <motion.div
                        key="step3"
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="w-full max-w-2xl z-10"
                    >
                        <Card className="border border-red-100 shadow-sm bg-white overflow-hidden">
                            <div className="px-6 py-4 border-b border-red-50 bg-red-50/30 flex items-center gap-3">
                                <AlertCircle className="w-5 h-5 text-red-600" />
                                <h2 className="text-sm font-bold text-red-700">Aturan & Tata Tertib Penting</h2>
                            </div>

                            <CardContent className="p-6 space-y-5">
                                {/* Exam Info Summary */}
                                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                    <div className="text-center space-y-1">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Waktu Pengerjaan</p>
                                        <p className="text-lg font-bold text-slate-700">{examDetails.duration} Menit</p>
                                    </div>
                                    <div className="text-center border-l border-slate-200 space-y-1">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Pertanyaan</p>
                                        <p className="text-lg font-bold text-slate-700">{examDetails.questions_count} Soal</p>
                                    </div>
                                </div>

                                <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
                                    <p className="font-semibold text-slate-800">Mohon perhatikan poin-poin berikut sebelum memulai:</p>
                                    <ul className="space-y-2.5">
                                        <li className="flex gap-3">
                                            <span className="flex-shrink-0 w-5 h-5 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-[10px] font-bold">1</span>
                                            <span className="text-slate-700"><strong>Mode Layar Penuh:</strong> Wajib aktif. Keluar dari fullscreen akan dianggap sebagai satu pelanggaran.</span>
                                        </li>
                                        <li className="flex gap-3">
                                            <span className="flex-shrink-0 w-5 h-5 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-[10px] font-bold">2</span>
                                            <span className="text-slate-700"><strong>Integritas Browser:</strong> Dilarang berpindah tab atau membuka aplikasi lain. Fokus window harus tetap pada halaman ujian.</span>
                                        </li>
                                        <li className="flex gap-3">
                                            <span className="flex-shrink-0 w-5 h-5 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-[10px] font-bold">3</span>
                                            <span className="text-slate-700"><strong>Sistem Proctoring:</strong> Kamera dan Mikrofon akan aktif. Sistem mengambil snapshot setiap 2 menit dan merekam video bukti jika terjadi pelanggaran.</span>
                                        </li>
                                        <li className="flex gap-3">
                                            <span className="flex-shrink-0 w-5 h-5 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-[10px] font-bold">4</span>
                                            <span className="text-slate-700"><strong>Batas Pelanggaran:</strong> Maksimal 5 kali pelanggaran (tab switch/fullscreen exit). Pelanggaran ke-5 akan menyebabkan <strong>Diskualifikasi Otomatis</strong>.</span>
                                        </li>
                                    </ul>
                                </div>

                                <div className="bg-amber-50 p-4 rounded-lg border border-amber-100 flex items-start gap-3">
                                    <div className="mt-0.5">
                                        <input 
                                            type="checkbox" 
                                            id="agree" 
                                            className="w-4 h-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500" 
                                            checked={agreed}
                                            onChange={(e) => setAgreed(e.target.checked)}
                                        />
                                    </div>
                                    <label htmlFor="agree" className="text-xs text-amber-800 font-medium leading-tight cursor-pointer">
                                        Saya mengerti bahwa ujian ini diawasi secara elektronik dan saya setuju untuk mematuhi semua tata tertib yang berlaku. Saya siap didiskualifikasi jika terbukti melanggar.
                                    </label>
                                </div>

                                <div className="pt-2">
                                    <Button
                                        className="w-full h-12 bg-slate-700 hover:bg-slate-800 text-white font-semibold rounded-lg shadow-sm transition-all disabled:opacity-50 disabled:bg-slate-300"
                                        onClick={handleStartExam}
                                        disabled={loading || !agreed || readTimer > 0}
                                    >
                                        {loading ? (
                                            <Loader2 className="animate-spin mr-2 w-4 h-4" />
                                        ) : readTimer > 0 ? (
                                            `Baca Aturan (${readTimer}s)`
                                        ) : (
                                            'Mulai Ujian Sekarang'
                                        )}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const CheckItem = ({ label, status, onRetry }) => (

    <div className="flex items-center justify-between text-sm py-2 border-b border-slate-50 last:border-0">

        <span className="text-slate-600 font-medium">{label}</span>

        <div className="flex items-center gap-2">

            {!status && onRetry && (

                <button 

                    onClick={onRetry}

                    className="text-[10px] bg-blue-100 text-blue-700 px-2 py-1 rounded-md hover:bg-blue-200 transition-colors font-bold uppercase"

                >

                    Aktifkan

                </button>

            )}

            {status ?

                <CheckCircle2 className="w-4 h-4 text-green-600" /> :

                <XCircle className="w-4 h-4 text-red-500" />

            }

        </div>

        </div>

    );

    

    export default ExamPreparation;

    
