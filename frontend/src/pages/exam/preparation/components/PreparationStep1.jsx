import React, { useMemo } from 'react';
import { KeyRound, AlertCircle, HelpCircle, Loader2 } from 'lucide-react';
import { Card, CardContent, Input, Button, InfoBox } from '@/components/ui';
import { cn } from '@/utils/utils';
import { PARTICIPANT_SUPPORT_CTA } from '@/utils/participantCopy';
import {
    participantMicroTextClass,
    participantMicroTextStrongClass,
} from '@/utils/participantTypography';

const PreparationStep1 = ({ code, setCode, onValidate, onBypass, loading, error, disqualifiedInfo, onBack, user }) => {
    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

    const lastDqText = useMemo(() => {
        if (!disqualifiedInfo) return null;
        if (disqualifiedInfo.last_disqualified_at_wib) return disqualifiedInfo.last_disqualified_at_wib;
        if (disqualifiedInfo.last_disqualified_at) {
            try {
                return new Date(disqualifiedInfo.last_disqualified_at).toLocaleString('id-ID', {
                    timeZone: 'Asia/Jakarta',
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false
                }) + ' WIB';
            } catch (e) {
                return null;
            }
        }
        return null;
    }, [disqualifiedInfo]);

    return (
        <div className="w-full max-w-md">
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
                    <form onSubmit={onValidate} className="space-y-3">
                        <div>
                            <label className={cn("mb-2 text-xs font-semibold uppercase tracking-wider", error ? "text-red-600" : "text-slate-500")}>
                                Kode Akses
                            </label>
                            <Input
                                className={cn(
                                    "mt-2 font-mono text-center text-2xl tracking-[0.2em] h-14 uppercase transition-all rounded-lg bg-white placeholder:text-slate-300",
                                    error ? "border-red-500 focus:ring-red-200 ring-2 ring-red-100" : "border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                                )}
                                placeholder="XXXX-XXXX"
                                value={code}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().substring(0, 8);
                                    if (val.length > 4) {
                                        setCode(`${val.slice(0, 4)}-${val.slice(4)}`);
                                    } else {
                                        setCode(val);
                                    }
                                }}
                                maxLength={9}
                                autoFocus
                                disabled={loading}
                            />

                            {error && !disqualifiedInfo && (
                                <p className={`mt-1.5 text-red-600 flex items-center gap-1 ${participantMicroTextStrongClass}`}>
                                    <AlertCircle size={12} />
                                    {error}
                                </p>
                            )}

                            {error && disqualifiedInfo && (
                                <div className="mt-2 p-3 rounded-xl border border-red-200 bg-red-50">
                                    <div className="flex items-start gap-2 text-red-700">
                                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                                        <div className="space-y-1 leading-relaxed">
                                            <p className={`${participantMicroTextClass} font-semibold`}>{error}</p>
                                            {lastDqText && (
                                                <p className={`text-red-700/90 ${participantMicroTextStrongClass}`}>
                                                    Terakhir diskualifikasi: <span className="font-semibold">{lastDqText}</span>
                                                </p>
                                            )}
                                            <p className={`text-red-700/90 ${participantMicroTextStrongClass}`}>
                                                Akses hanya dapat dibuka kembali oleh panitia.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            <Button variant="blue" className="w-full h-12 text-sm font-semibold rounded-lg transition-all shadow-sm" disabled={loading || !code}>
                                {loading ? (
                                    <>
                                        <Loader2 className="animate-spin w-4 h-4 mr-2" />
                                        <span>Memvalidasi...</span>
                                    </>
                                ) : 'Validasi Kode'}
                            </Button>

                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={onBypass}
                                    disabled={loading}
                                    className="w-full h-12 text-sm font-semibold text-blue-600 hover:text-blue-700 hover:bg-zinc-50 rounded-lg transition-all border border-blue-100 border-dashed cursor-pointer"
                                >
                                    Masuk Tanpa Kode
                                </button>
                            )}
                        </div>

                        <div className="mt-2">
                            <InfoBox
                                icon={HelpCircle}
                                title="Belum mendapatkan kode akses?"
                                variant="slate"
                                className="bg-slate-50 border-slate-100"
                            >
                                Cek folder <span className="text-blue-600 font-bold">Inbox</span> atau <span className="text-blue-600 font-bold">Spam</span> pada email Anda. Kode akses dikirim ke email terdaftar saat akun siap digunakan. Jika masih ada kendala, {PARTICIPANT_SUPPORT_CTA.toLowerCase()}
                            </InfoBox>
                        </div>
                    </form>
                </CardContent>
            </Card>
            <div className="text-center mt-6">
                <button onClick={onBack} className="text-sm text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">
                    Kembali ke Beranda
                </button>
            </div>
        </div>
    );
};

export default PreparationStep1;
