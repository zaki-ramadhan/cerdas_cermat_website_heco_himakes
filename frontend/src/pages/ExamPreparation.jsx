import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import Webcam from 'react-webcam';
import api from '../api/axios';
import { Card, CardContent, Button, Input, Badge } from '../components/ui';
import { Loader2, CheckCircle2, XCircle, ShieldAlert, Monitor, Video, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ExamPreparation = () => {
    const [step, setStep] = useState(1); // 1: Code, 2: System Check, 3: Rules
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [cameraReady, setCameraReady] = useState(false);
    const webcamRef = useRef(null);
    const navigate = useNavigate();

    const handleValidateCode = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await api.post('/exam/validate-code', { code });
            setStep(2);
        } catch (err) {
            setError(err.response?.data?.message || 'Kode tidak valid');
        } finally {
            setLoading(false);
        }
    };

    const handleUserMedia = useCallback(() => {
        setCameraReady(true);
    }, []);

    const handleUserMediaError = useCallback(() => {
        setError('Gagal mengakses kamera. Pastikan izin diberikan.');
        setCameraReady(false);
    }, []);

    const handleStartExam = async () => {
        // Enforce Fullscreen
        try {
            if (document.documentElement.requestFullscreen) {
                await document.documentElement.requestFullscreen();
            }
        } catch (e) {
            console.error("Fullscreen denied", e);
            setError("Anda wajib mengizinkan fullscreen untuk ujian.");
            return;
        }

        setLoading(true);
        try {
            const deviceType = /Mobi|Android/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
            const response = await api.post('/exam/start', { code, device_type: deviceType });
            localStorage.setItem('exam_attempt', JSON.stringify(response.data.attempt));
            navigate('/exam/main');
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal memulai ujian');
            document.exitFullscreen?.();
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4">
            <AnimatePresence mode="wait">
                {step === 1 && (
                    <motion.div
                        key="step1"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="w-full max-w-md"
                    >
                        <Card>
                            <div className="p-6 text-center border-b border-zinc-100">
                                <div className="mx-auto w-12 h-12 bg-zinc-100 rounded-full flex items-center justify-center mb-4">
                                    <Lock className="w-6 h-6 text-zinc-600" />
                                </div>
                                <h2 className="text-xl font-bold text-zinc-900">Akses Ujian</h2>
                                <p className="text-zinc-500 text-sm">Masukan kode akses unik Anda</p>
                            </div>
                            <CardContent className="pt-6">
                                {error && <div className="text-red-500 text-sm mb-4 bg-red-50 p-3 rounded-md text-center">{error}</div>}
                                <form onSubmit={handleValidateCode} className="space-y-4">
                                    <Input 
                                        className="text-center text-2xl font-mono tracking-[0.2em] h-14 uppercase"
                                        placeholder="CODE-XXXX"
                                        value={code}
                                        onChange={(e) => setCode(e.target.value)}
                                        maxLength={12}
                                    />
                                    <Button className="w-full h-12 text-base" disabled={loading || !code}>
                                        {loading ? <Loader2 className="animate-spin" /> : 'Lanjutkan'}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}

                {step === 2 && (
                    <motion.div
                        key="step2"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="w-full max-w-2xl"
                    >
                        <Card>
                            <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
                                <div>
                                    <h2 className="text-xl font-bold text-zinc-900">Pengecekan Sistem</h2>
                                    <p className="text-zinc-500 text-sm">Wajib mengaktifkan kamera</p>
                                </div>
                                <Badge variant={cameraReady ? 'success' : 'destructive'}>
                                    {cameraReady ? 'Sistem Siap' : 'Kamera Mati'}
                                </Badge>
                            </div>
                            <CardContent className="grid md:grid-cols-2 gap-6 pt-6">
                                <div className="space-y-4">
                                    <div className="bg-zinc-900 rounded-lg overflow-hidden aspect-video relative flex items-center justify-center">
                                        <Webcam
                                            audio={false}
                                            ref={webcamRef}
                                            screenshotFormat="image/jpeg"
                                            onUserMedia={handleUserMedia}
                                            onUserMediaError={handleUserMediaError}
                                            className="w-full h-full object-cover"
                                        />
                                        {!cameraReady && (
                                            <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-400">
                                                <Video className="w-10 h-10 mb-2 opacity-50" />
                                                <span className="text-xs">Menunggu izin kamera...</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="text-xs text-zinc-500 text-center">
                                        Wajah Anda harus terlihat jelas selama ujian.
                                    </div>
                                </div>
                                <div className="flex flex-col justify-center space-y-4">
                                    <div className="space-y-3">
                                        <CheckItem label="Browser Support" status={true} />
                                        <CheckItem label="Koneksi Internet" status={navigator.onLine} />
                                        <CheckItem label="Izin Kamera" status={cameraReady} />
                                    </div>
                                    <Button 
                                        className="w-full mt-4" 
                                        disabled={!cameraReady}
                                        onClick={() => setStep(3)}
                                    >
                                        Lanjut ke Peraturan
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}

                {step === 3 && (
                    <motion.div
                        key="step3"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="w-full max-w-2xl"
                    >
                        <Card className="border-red-100 shadow-red-50/50">
                            <div className="p-6 border-b border-zinc-100 bg-red-50/30">
                                <div className="flex items-center gap-3 text-red-700">
                                    <ShieldAlert className="w-6 h-6" />
                                    <h2 className="text-lg font-bold">Pakta Integritas & Aturan</h2>
                                </div>
                            </div>
                            <CardContent className="space-y-4 pt-6">
                                <ul className="space-y-3 text-sm text-zinc-700 list-disc pl-5">
                                    <li>Ujian dilakukan dalam mode <strong>Fullscreen Wajib</strong>.</li>
                                    <li>Dilarang keras <strong>berpindah tab</strong>, membuka aplikasi lain, atau meminimize browser.</li>
                                    <li>Kamera akan merekam secara acak untuk keperluan pengawasan.</li>
                                    <li>Segala bentuk kecurangan akan tercatat otomatis di sistem log juri.</li>
                                    <li>Pastikan tidak ada gangguan selama 60 menit ke depan.</li>
                                </ul>

                                <div className="bg-zinc-50 p-4 rounded-lg border border-zinc-200 mt-4">
                                    <p className="text-xs text-zinc-500 font-mono">
                                        SESSION_ID: {code}<br/>
                                        IP_ADDR: {window.location.hostname}
                                    </p>
                                </div>

                                <div className="pt-4">
                                    <Button 
                                        variant="primary" 
                                        size="lg" 
                                        className="w-full bg-red-600 hover:bg-red-700"
                                        onClick={handleStartExam}
                                        disabled={loading}
                                    >
                                        {loading ? <Loader2 className="animate-spin mr-2" /> : 'Saya Mengerti & Mulai Ujian'}
                                    </Button>
                                    <p className="text-xs text-center text-zinc-400 mt-3">
                                        Dengan klik tombol di atas, mode layar penuh akan aktif.
                                    </p>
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
    <div className="flex items-center justify-between p-3 bg-white border border-zinc-100 rounded-lg">
        <span className="text-sm font-medium text-zinc-700">{label}</span>
        {status ? <CheckCircle2 className="text-green-500 w-5 h-5" /> : <XCircle className="text-red-400 w-5 h-5" />}
    </div>
);

export default ExamPreparation;