import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router';
import Webcam from 'react-webcam';
import api from '../api/axios';
import { Card, CardContent, Button, Input, Badge } from '../components/ui';
import { Loader2, CheckCircle2, XCircle, AlertCircle, Monitor, Video, KeyRound, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ExamPreparation = () => {
    const [step, setStep] = useState(1);
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [cameraReady, setCameraReady] = useState(false);
    const webcamRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        // Cleanup if needed
    }, []);

    const handleValidateCode = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const response = await api.post('/exam/validate-code', { code });
            
            if (response.data.is_resume) {
                if (response.data.attempt) {
                    localStorage.setItem('exam_attempt', JSON.stringify(response.data.attempt));
                    navigate('/exam/main');
                } else {
                    const deviceType = /Mobi|Android/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
                    const startResponse = await api.post('/exam/start', { code, device_type: deviceType });
                    localStorage.setItem('exam_attempt', JSON.stringify(startResponse.data.attempt));
                    navigate('/exam/main');
                }
                return;
            }

            setStep(2);
        } catch (err) {
            console.error("Validation error:", err);
            setError(err.response?.data?.message || 'Kode akses tidak valid');
        } finally {
            setLoading(false);
        }
    };

    const handleUserMedia = useCallback(() => {
        setCameraReady(true);
    }, []);

    const handleUserMediaError = useCallback(() => {
        setError('Akses kamera ditolak. Mohon izinkan akses kamera untuk melanjutkan.');
        setCameraReady(false);
    }, []);

    const handleStartExam = async () => {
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
            const response = await api.post('/exam/start', { code, device_type: deviceType });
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
                                        <h2 className="text-lg font-bold text-slate-800">Verifikasi Token</h2>
                                        <p className="text-slate-500 text-xs">Masukkan kode akses ujian.</p>
                                    </div>
                                </div>
                            </div>

                            <CardContent className="px-6 pb-6 pt-0">
                                {error && (
                                    <div className="flex items-start gap-3 text-red-600 text-sm mb-6 bg-red-50 p-3 rounded-md border border-red-100">
                                        <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                        <span className="leading-tight">{error}</span>
                                    </div>
                                )}
                                
                                <form onSubmit={handleValidateCode} className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Kode Akses</label>
                                        <Input 
                                            className="font-mono text-center text-2xl tracking-[0.2em] h-14 uppercase border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all rounded-lg bg-white placeholder:text-slate-300"
                                            placeholder="XXXX-XXXX"
                                            value={code}
                                            onChange={(e) => setCode(e.target.value)}
                                            maxLength={12}
                                            autoFocus
                                        />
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
                                    <h2 className="text-sm font-bold text-slate-700">Persiapan Perangkat</h2>
                                </div>
                                <Badge variant={cameraReady ? 'success' : 'secondary'} className="rounded-md font-medium">
                                    {cameraReady ? 'Siap' : 'Menunggu Kamera'}
                                </Badge>
                            </div>
                            
                            <CardContent className="grid lg:grid-cols-5 gap-8 p-6">
                                <div className="lg:col-span-3 space-y-3">
                                    <div className="bg-slate-900 rounded-lg overflow-hidden aspect-video relative flex items-center justify-center border border-slate-800 shadow-inner">
                                        <Webcam
                                            audio={false}
                                            ref={webcamRef}
                                            screenshotFormat="image/jpeg"
                                            onUserMedia={handleUserMedia}
                                            onUserMediaError={handleUserMediaError}
                                            className="w-full h-full object-cover"
                                        />
                                        {!cameraReady && (
                                            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                                                <Video className="w-8 h-8 mb-2 opacity-50" />
                                                <span className="text-xs font-medium">Meminta akses kamera...</span>
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 text-center">
                                        Pastikan wajah Anda terlihat jelas dalam kotak di atas.
                                    </p>
                                </div>
                                
                                <div className="lg:col-span-2 flex flex-col justify-between py-2">
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Status Sistem</h3>
                                        <div className="space-y-2">
                                            <CheckItem label="Browser Support" status={true} />
                                            <CheckItem label="Koneksi Internet" status={navigator.onLine} />
                                            <CheckItem label="Akses Kamera" status={cameraReady} />
                                        </div>
                                    </div>
                                    <Button 
                                        className="w-full mt-6 bg-slate-900 hover:bg-black text-white rounded-lg h-11 text-sm font-medium transition-all" 
                                        disabled={!cameraReady}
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
                                <h2 className="text-sm font-bold text-red-700">Aturan & Tata Tertib Ujian</h2>
                            </div>
                            
                            <CardContent className="p-6 space-y-6">
                                <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
                                    <p>Demi menjaga integritas ujian, sistem akan menerapkan aturan berikut:</p>
                                    <ul className="list-disc pl-5 space-y-2 marker:text-slate-400">
                                        <li>Mode <strong>Layar Penuh (Fullscreen)</strong> wajib aktif selama ujian berlangsung.</li>
                                        <li>Dilarang berpindah tab, membuka aplikasi lain, atau meminimize browser.</li>
                                        <li>Sistem pengawasan (Proctoring) akan merekam aktivitas mencurigakan.</li>
                                        <li>Jika terdeteksi kecurangan, sesi ujian dapat dihentikan otomatis.</li>
                                    </ul>
                                </div>

                                <div className="bg-slate-50 p-3 rounded border border-slate-100 flex justify-between items-center text-xs font-mono text-slate-500">
                                    <span>TOKEN: {code}</span>
                                    <span>{new Date().toLocaleDateString('id-ID')}</span>
                                </div>

                                <div className="pt-2">
                                    <Button 
                                        className="w-full h-12 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg shadow-sm shadow-red-600/10 transition-colors"
                                        onClick={handleStartExam}
                                        disabled={loading}
                                    >
                                        {loading ? <Loader2 className="animate-spin mr-2 w-4 h-4" /> : 'Saya Mengerti & Mulai Ujian'}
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

const CheckItem = ({ label, status }) => (
    <div className="flex items-center justify-between text-sm py-2 border-b border-slate-50 last:border-0">
        <span className="text-slate-600">{label}</span>
        {status ? 
            <CheckCircle2 className="w-4 h-4 text-green-600" /> : 
            <XCircle className="w-4 h-4 text-red-500" />
        }
    </div>
);

export default ExamPreparation;