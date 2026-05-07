import React from 'react';
import { Monitor, Video, ArrowRight, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import Webcam from 'react-webcam';
import { Card, CardContent, Button, Badge } from '@/components/ui';
import {
    participantMicroLabelClass,
} from '@/utils/participantTypography';

const preparationNoticeBodyClass = 'text-[11px] sm:text-xs font-medium leading-relaxed';
const preparationGuideListClass = 'text-[11px] sm:text-xs font-medium';
const preparationInlineActionClass = 'text-[10px] sm:text-[11px] font-semibold';

const PreparationStep2 = ({
    retryKey, webcamRef, handleUserMedia, handleUserMediaError,
    cameraReady, micReady, screenReady, browserSupported, isOnline,
    isLowLight,
    requestMediaAccess, requestScreenShare, onNext, isMobileDevice, requiresScreenShare = true, nextLabel = "Lanjut"
}) => {
    const isPreparationReady = cameraReady && micReady && isOnline && browserSupported && (requiresScreenShare ? screenReady : true);

    return (
        <div className="w-full max-w-3xl">
            <Card className="border border-slate-200 shadow-sm bg-white overflow-hidden">
                <div className="px-6 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white border border-slate-200 rounded-md">
                            <Monitor className="w-4 h-4 text-slate-600" />
                        </div>
                        <h2 className="text-sm font-bold text-slate-700">Persiapan Sesi Ujian</h2>
                    </div>
                    <Badge variant={isPreparationReady ? 'success' : 'secondary'} className="py-1.5 rounded-md font-medium">
                        {isPreparationReady ? 'Siap' : 'Menunggu Akses'}
                    </Badge>
                </div>
                <CardContent className="grid lg:grid-cols-5 gap-8 p-6">
                    <div className="lg:col-span-3 space-y-3">
                        <div className="bg-slate-400 rounded-lg overflow-hidden aspect-video relative flex items-center justify-center border border-slate-600 shadow-inner">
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
                                    width: { ideal: 640 },
                                    height: { ideal: 480 },
                                    frameRate: { ideal: 24, max: 30 },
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
                        <div className="bg-amber-50/80 p-3 rounded-lg border border-amber-100 flex items-start gap-3">
                            <div className="p-1.5 bg-amber-100 rounded-md">
                                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                            </div>
                            <div className="space-y-1">
                                <h3 className={`${participantMicroLabelClass} text-amber-800`}>{requiresScreenShare ? 'SYARAT WAJIB: BERBAGI LAYAR' : 'MODE MOBILE: PENGAWASAN TERBATAS'}</h3>
                                <p className={`text-amber-600 ${preparationNoticeBodyClass}`}>
                                    {requiresScreenShare
                                        ? 'Pilih "Seluruh Layar" (Entire Screen) agar pengerjaan Anda dianggap sah dan tidak dibatalkan.'
                                        : 'Browser mobile tidak mendukung berbagi layar penuh secara konsisten. Sistem akan mengandalkan kamera, mikrofon, snapshot, dan rekaman singkat sebagai bukti pengawasan.'}
                                </p>
                            </div>
                        </div>
                        {cameraReady && isLowLight && (
                            <div className="bg-orange-50/80 p-3 rounded-lg border border-orange-100 flex items-start gap-3">
                                <div className="p-1.5 bg-orange-100 rounded-md">
                                    <AlertCircle className="w-3.5 h-3.5 text-orange-700" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className={`${participantMicroLabelClass} text-orange-800`}>PERINGATAN: PENCAHAYAAN KURANG</h3>
                                    <p className={`text-orange-700 ${preparationNoticeBodyClass}`}>Nyalakan lampu / hadap ke sumber cahaya agar wajah terlihat jelas.</p>
                                </div>
                            </div>
                        )}
                        {isMobileDevice && (
                            <div className="bg-blue-50/80 p-3 rounded-lg border border-blue-100 flex items-start gap-3">
                                <div className="p-1.5 bg-blue-100 rounded-md">
                                    <AlertCircle className="w-3.5 h-3.5 text-blue-700" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className={`${participantMicroLabelClass} text-blue-800`}>PENGAWASAN MOBILE AKTIF</h3>
                                    <p className={`text-blue-700 ${preparationNoticeBodyClass}`}>Tetap berada di halaman ujian. Jika aplikasi berpindah, layar terkunci, kamera/mikrofon mati, atau koneksi terganggu, sistem tetap dapat mencatat pelanggaran dan bukti terbatas.</p>
                                </div>
                            </div>
                        )}
                        <p className="text-xs text-slate-500 text-center">Pastikan wajah Anda terlihat jelas dalam kotak di atas.</p>
                    </div>
                    <div className="lg:col-span-2 flex flex-col justify-between py-2">
                        <div className="space-y-4">
                            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-4">
                                <h3 className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2">Panduan Persiapan:</h3>
                                <ul className={`text-blue-600 space-y-1.5 ${preparationGuideListClass}`}>
                                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-blue-500" /><span>Berpakaian rapi dan sopan</span></li>
                                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-blue-500" /><span>Pencahayaan ruangan cukup terang</span></li>
                                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-blue-500" /><span>Lingkungan tenang (tidak berisik)</span></li>
                                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-blue-500" /><span>Dilarang bertanya/berteriak</span></li>
                                </ul>
                            </div>
                            <div className="space-y-2">
                                <CheckItem label="Browser Support" status={browserSupported} />
                                <CheckItem label="Koneksi Internet" status={isOnline} />
                                <CheckItem label={isMobileDevice ? "Mode Mobile Terbatas" : "Perangkat Desktop / Laptop"} status={isMobileDevice ? true : !isMobileDevice} />
                                <CheckItem label="Akses Kamera" status={cameraReady} onRetry={requestMediaAccess} />
                                <CheckItem label="Akses Mikrofon" status={micReady} onRetry={requestMediaAccess} />
                                {requiresScreenShare ? (
                                    <CheckItem label="Akses Layar" status={screenReady} onRetry={requestScreenShare} />
                                ) : (
                                    <CheckItem label="Snapshot & Rekaman Webcam" status={cameraReady && micReady} />
                                )}
                                <CheckItem
                                    label="Pencahayaan"
                                    status={cameraReady ? !isLowLight : false}
                                />
                            </div>
                        </div>
                        <Button
                            className="w-full mt-6 bg-slate-700 hover:bg-slate-800 text-white rounded-lg h-11 text-sm font-medium transition-all"
                            disabled={!isPreparationReady}
                            onClick={onNext}
                        >
                            {nextLabel} <ArrowRight className="ml-2 w-4 h-4" />
                        </Button>
                    </div>
                </CardContent>
            </Card>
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
                    className={`bg-blue-100 text-blue-700 px-2.5 py-1 rounded-md hover:bg-blue-100/80 transition-colors uppercase leading-none ${preparationInlineActionClass}`}
                >
                    Aktifkan
                </button>
                
            )}
            {status ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <XCircle className="w-4 h-4 text-red-500" />}
        </div>
    </div>
);

export default PreparationStep2;
