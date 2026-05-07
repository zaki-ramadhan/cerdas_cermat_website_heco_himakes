import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { CheckCircle2, Mail, ShieldAlert, XCircle } from 'lucide-react';
import { toast } from 'react-toastify';

import api from '@/api/axios';
import ConfirmModal from '@/components/ConfirmModal';
import { Card, Button } from '@/components/ui';
import NavActions from '@/components/NavActions';
import PublicLayout from '@/components/PublicLayout';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { useParticipantResultDeliverySync } from '@/hooks/useParticipantResultDeliverySync';
import { downloadBlob } from '@/utils/fileUtils';
import {
    PARTICIPANT_RESULT_EMAIL_NOTICE,
    PARTICIPANT_RESULT_STATUS_NOTICE,
    PARTICIPANT_SUPPORT_CTA,
} from '@/utils/participantCopy';
import {
    getParticipantDashboardState,
    getParticipantResultDeliveryState,
    getResolvedParticipantExam,
    hasCompletedExamStatus,
} from '@/utils/participantExamStatus';
import { getParticipantExamRouteByStatus, isParticipantExamResultPath } from '@/utils/participantExamRoutes';
import { cn } from '@/utils/utils';
import {
    participantMicroLabelClass,
    participantMicroTextStrongClass,
    participantNumberBadgeClass,
} from '@/utils/participantTypography';

const RESULT_DOWNLOAD_PROMPT_KEY = 'participant-result-download-prompt';

const RESULT_STATE_CONFIG = {
    submitted: {
        status: 'submitted',
        badgeStatus: 'submitted',
        accentClassName: 'text-blue-700',
        surfaceClassName: 'bg-blue-50 border-blue-100',
        iconWrapClassName: 'bg-green-50 border-green-100 text-green-600',
        InfoIcon: Mail,
        Icon: CheckCircle2,
        title: 'Ujian Berhasil Dikirim',
        subtitle: 'Lembar jawaban Anda telah diterima oleh sistem dan saat ini sedang menunggu verifikasi serta penilaian dari panitia.',
        summaryTitle: 'Menunggu Penilaian Panitia',
        summaryBody: `${PARTICIPANT_RESULT_STATUS_NOTICE} ${PARTICIPANT_RESULT_EMAIL_NOTICE}`,
        infoTitle: 'Pengumuman Hasil',
        infoBody: PARTICIPANT_RESULT_EMAIL_NOTICE,
        nextSteps: [
            'Pastikan email terdaftar Anda aktif dan dapat menerima pesan dari panitia.',
            'Tidak perlu mengulang atau mengirim ulang sesi ujian yang sudah berhasil dikirim.',
            'Hasil resmi dan informasi nilai akan disampaikan melalui email, bukan dari halaman ini.',
        ],
    },
    forced_submitted: {
        status: 'forced_submitted',
        badgeStatus: 'forced_submitted',
        accentClassName: 'text-amber-700',
        surfaceClassName: 'bg-amber-50 border-amber-100',
        iconWrapClassName: 'bg-amber-50 border-amber-100 text-amber-600',
        InfoIcon: Mail,
        Icon: CheckCircle2,
        title: 'Sesi Diselesaikan Otomatis',
        subtitle: 'Sistem mengakhiri sesi Anda secara otomatis. Jawaban yang sempat tersimpan tetap akan diproses lebih lanjut oleh panitia.',
        summaryTitle: 'Tetap Menunggu Verifikasi',
        summaryBody: `${PARTICIPANT_RESULT_STATUS_NOTICE} ${PARTICIPANT_RESULT_EMAIL_NOTICE}`,
        infoTitle: 'Pengumuman Hasil',
        infoBody: PARTICIPANT_RESULT_EMAIL_NOTICE,
        nextSteps: [
            'Status ini biasanya terjadi karena waktu habis atau gangguan koneksi melewati batas aman.',
            'Jawaban yang sempat tersimpan tidak hilang dan tetap masuk ke proses penilaian.',
            'Periksa email terdaftar Anda untuk hasil resmi setelah panitia selesai memverifikasi sesi.',
        ],
    },
    cheated: {
        status: 'cheated',
        badgeStatus: 'cheated',
        accentClassName: 'text-red-700',
        surfaceClassName: 'bg-red-50 border-red-100',
        iconWrapClassName: 'bg-red-50 border-red-100 text-red-600',
        InfoIcon: ShieldAlert,
        Icon: XCircle,
        title: 'Sesi Ujian Dihentikan',
        subtitle: 'Sistem mendeteksi pelanggaran integritas sehingga sesi ujian Anda dihentikan secara otomatis.',
        summaryTitle: 'Status Diskualifikasi',
        summaryBody: 'Sesi ini tercatat sebagai diskualifikasi. Hasil ujian tidak diproses sebagai kelulusan normal dan tindak lanjut akhir tetap mengikuti verifikasi panitia.',
        infoTitle: 'Tindak Lanjut Panitia',
        infoBody: `Jika Anda membutuhkan klarifikasi status ujian, siapkan kronologi singkat lalu ${PARTICIPANT_SUPPORT_CTA.charAt(0).toLowerCase()}${PARTICIPANT_SUPPORT_CTA.slice(1)}`,
        nextSteps: [
            `Jika Anda merasa terjadi kesalahan teknis, ${PARTICIPANT_SUPPORT_CTA.charAt(0).toLowerCase()}${PARTICIPANT_SUPPORT_CTA.slice(1)}`,
            'Siapkan kronologi singkat dan waktu kejadian agar proses pengecekan lebih mudah.',
            'Keputusan akhir tetap mengikuti hasil verifikasi data pengawasan oleh panitia.',
        ],
    },
    default: {
        status: 'submitted',
        badgeStatus: 'submitted',
        accentClassName: 'text-blue-700',
        surfaceClassName: 'bg-blue-50 border-blue-100',
        iconWrapClassName: 'bg-green-50 border-green-100 text-green-600',
        InfoIcon: Mail,
        Icon: CheckCircle2,
        title: 'Ujian Selesai',
        subtitle: 'Sesi Anda telah ditutup dan data jawaban berhasil diterima sistem.',
        summaryTitle: 'Menunggu Penilaian Panitia',
        summaryBody: `${PARTICIPANT_RESULT_STATUS_NOTICE} ${PARTICIPANT_RESULT_EMAIL_NOTICE}`,
        infoTitle: 'Pengumuman Hasil',
        infoBody: PARTICIPANT_RESULT_EMAIL_NOTICE,
        nextSteps: [
            'Pastikan email terdaftar tetap aktif.',
            'Hasil resmi akan disampaikan melalui email.',
            PARTICIPANT_SUPPORT_CTA,
        ],
    },
    empty: {
        status: 'empty',
        badgeStatus: undefined,
        accentClassName: 'text-slate-700',
        surfaceClassName: 'bg-slate-50 border-slate-200',
        iconWrapClassName: 'bg-slate-100 border-slate-200 text-slate-600',
        InfoIcon: Mail,
        Icon: CheckCircle2,
        title: 'Status Ujian Belum Tersedia',
        subtitle: 'Halaman ini belum menemukan data status ujian yang bisa ditampilkan untuk akun Anda saat ini.',
        summaryTitle: 'Kembali ke Dashboard Peserta',
        summaryBody: 'Gunakan dashboard untuk melihat apakah Anda perlu memulai ujian, melanjutkan sesi aktif, atau menunggu status terbaru dari panitia.',
        infoTitle: 'Akses Status Ujian',
        infoBody: 'Jika Anda baru saja menyelesaikan ujian, buka kembali halaman ini dari dashboard peserta agar sistem memakai status terbaru akun Anda.',
        nextSteps: [
            'Kembali ke dashboard peserta untuk melihat tindakan yang tersedia.',
            'Jika Anda masih punya sesi aktif, gunakan tombol Lanjutkan Ujian dari dashboard.',
            'Jika ada kendala teknis, hubungi panitia melalui tombol Bantuan.',
        ],
    },
    in_progress: {
        status: 'in_progress',
        badgeStatus: 'in_progress',
        accentClassName: 'text-blue-700',
        surfaceClassName: 'bg-blue-50 border-blue-100',
        iconWrapClassName: 'bg-blue-50 border-blue-100 text-blue-600',
        InfoIcon: Mail,
        Icon: CheckCircle2,
        title: 'Sesi Ujian Masih Aktif',
        subtitle: 'Halaman hasil tidak bisa dipakai karena sesi ujian Anda ternyata masih berjalan dan belum benar-benar selesai.',
        summaryTitle: 'Lanjutkan Sesi Aktif',
        summaryBody: 'Sistem mendeteksi sesi aktif untuk akun Anda. Lanjutkan ujian dari perangkat dan browser yang sama agar progres tetap aman.',
        infoTitle: 'Arahkan ke Halaman Ujian',
        infoBody: 'Gunakan tombol di bawah untuk kembali ke sesi aktif. Halaman hasil baru relevan setelah ujian benar-benar diselesaikan.',
        nextSteps: [
            'Gunakan tombol Lanjutkan Ujian untuk kembali ke sesi aktif.',
            'Jangan membuka tab atau perangkat lain saat melanjutkan sesi yang sama.',
            'Jika Anda yakin tadi sudah submit tetapi status belum berubah, hubungi panitia melalui tombol Bantuan.',
        ],
        homeLabel: 'Lanjutkan Ujian',
        homePath: '/exam/main',
    },
    not_started: {
        status: 'not_started',
        badgeStatus: undefined,
        accentClassName: 'text-slate-700',
        surfaceClassName: 'bg-slate-50 border-slate-200',
        iconWrapClassName: 'bg-slate-100 border-slate-200 text-slate-600',
        InfoIcon: Mail,
        Icon: CheckCircle2,
        title: 'Belum Ada Hasil Ujian',
        subtitle: 'Akun Anda belum memiliki sesi ujian selesai yang bisa ditampilkan di halaman ini.',
        summaryTitle: 'Mulai dari Akses Ujian',
        summaryBody: 'Halaman ini hanya dipakai setelah ujian selesai. Jika Anda belum memulai sesi, masuk ke halaman persiapan ujian terlebih dahulu.',
        infoTitle: 'Akses Halaman Ini',
        infoBody: 'Setelah sesi berhasil dimulai dan diselesaikan, halaman ini akan menampilkan status pengiriman hasil serta tindak lanjutnya.',
        nextSteps: [
            'Gunakan tombol Masuk Ruang Ujian untuk membuka halaman persiapan.',
            'Pastikan perangkat, kamera, mikrofon, dan screen sharing sudah siap sebelum mulai.',
            'Jika Anda merasa pernah menyelesaikan ujian tetapi data tidak muncul, hubungi panitia melalui tombol Bantuan.',
        ],
        homeLabel: 'Masuk Ruang Ujian',
        homePath: '/exam/prep',
    },
};

const getResultState = (results, user) => {
    const normalizedStatus = results?.status;

    if (hasCompletedExamStatus(normalizedStatus)) {
        return RESULT_STATE_CONFIG[normalizedStatus] || RESULT_STATE_CONFIG.default;
    }

    const dashboardState = getParticipantDashboardState(user);

    if (dashboardState.status === 'in_progress') {
        return RESULT_STATE_CONFIG.in_progress;
    }

    return RESULT_STATE_CONFIG.not_started;
};

const ResultHero = ({ config }) => {
    const { Icon } = config;

    return (
        <div className="space-y-5 text-center">
            <div className="inline-flex items-center gap-3 px-4 py-2 bg-white border border-slate-200 rounded-full text-xs font-semibold text-slate-600 shadow-sm">
                <img src="/LOGO HIMAKES.PNG" alt="Logo Himakes" className="w-6 h-6 object-contain" />
                <span>Sistem Ujian Terintegrasi</span>
            </div>

            <div className={cn("w-16 h-16 sm:w-20 sm:h-20 rounded-[1.75rem] mx-auto flex items-center justify-center border shadow-sm", config.iconWrapClassName)}>
                <Icon className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>

            <div className="space-y-3">
                <div className="flex justify-center">
                    <StatusBadge type="exam" status={config.badgeStatus} />
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-800 tracking-tight leading-tight">
                    <span className={config.accentClassName}>{config.title}</span>
                </h1>
                <p className="text-sm sm:text-base lg:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed">
                    {config.subtitle}
                </p>
            </div>
        </div>
    );
};

const ResultSummaryCard = ({ config }) => (
    <Card className="h-full bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 lg:p-7 space-y-4">
            <div className={cn("rounded-2xl border p-4 sm:p-5 text-left", config.surfaceClassName)}>
                <p className={`text-slate-500 mb-2 tracking-[0.18em] ${participantMicroLabelClass}`}>Status Ujian</p>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">{config.summaryTitle}</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{config.summaryBody}</p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:p-5 text-left">
                <div className="flex items-start gap-3">
                    <config.InfoIcon className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div className="space-y-1.5">
                        <p className="text-sm font-bold text-slate-900">{config.infoTitle}</p>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            {config.infoBody}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </Card>
);

const DELIVERY_TONE_MAP = {
    neutral: {
        wrap: 'border-slate-200 bg-slate-50',
        accent: 'text-slate-700',
    },
    success: {
        wrap: 'border-green-100 bg-green-50',
        accent: 'text-green-700',
    },
    warning: {
        wrap: 'border-amber-100 bg-amber-50',
        accent: 'text-amber-700',
    },
    danger: {
        wrap: 'border-red-100 bg-red-50',
        accent: 'text-red-700',
    },
};

const ResultDeliveryCard = ({ deliveryState }) => {
    if (!deliveryState) {
        return null;
    }

    const tone = DELIVERY_TONE_MAP[deliveryState.tone] || DELIVERY_TONE_MAP.neutral;

    return (
        <Card className="h-full bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 lg:p-7 space-y-4 text-left">
                <div className={cn('rounded-2xl border p-4 sm:p-5 space-y-2', tone.wrap)}>
                    <p className={`tracking-[0.18em] ${participantMicroLabelClass}`}>Status Pengiriman Hasil</p>
                    <h2 className={cn('text-lg sm:text-xl font-bold', tone.accent)}>{deliveryState.title}</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">{deliveryState.description}</p>
                    <div className="pt-2 space-y-2">
                        <p className="text-sm font-semibold text-slate-900">
                            {deliveryState.metaLabel}: <span className="font-normal text-slate-600">{deliveryState.metaValue}</span>
                        </p>
                        <p className="text-sm text-slate-500 leading-relaxed">{deliveryState.helperText}</p>
                    </div>
                </div>
            </div>
        </Card>
    );
};

const ResultActionCard = ({ config, deliveryState, onOpenDownload, canDownloadResult, isDownloadingResult, downloadLabel }) => (
    <Card className="h-full bg-white border border-slate-200 shadow-sm">
        <div className="p-5 sm:p-6 text-center h-full flex flex-col justify-center">
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-2xl mx-auto">
                {config.status === 'empty'
                    ? 'Halaman ini digunakan untuk melihat status ujian setelah sistem menemukan data ujian yang relevan untuk akun Anda.'
                    : deliveryState?.status === 'sent'
                        ? <>{PARTICIPANT_RESULT_STATUS_NOTICE} <strong>Nilai tidak ditampilkan ulang di aplikasi</strong> karena hasil resmi sudah dikirim ke email terdaftar Anda.</>
                        : <>{PARTICIPANT_RESULT_STATUS_NOTICE} <strong>Nilai tidak ditampilkan secara langsung</strong> dan akan diinformasikan melalui email resmi setelah proses verifikasi serta penilaian selesai.</>}
            </p>
            <div className="pt-5 space-y-3">
                {canDownloadResult && (
                    <Button
                        variant="secondary"
                        className="w-full sm:w-auto"
                        onClick={onOpenDownload}
                        disabled={isDownloadingResult}
                    >
                        {isDownloadingResult ? 'Menyiapkan PDF...' : downloadLabel}
                    </Button>
                )}
                <NavActions
                    homeLabel={config.homeLabel || "Kembali ke Dashboard"}
                    homePath={config.homePath || "/"}
                    showBack={false}
                />
            </div>
        </div>
    </Card>
);

const ResultNextStepsCard = ({ config, isCheated }) => (
    <Card className="h-full bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 lg:p-7 space-y-4 text-left">
            <div className="flex items-start gap-3">
                {isCheated ? (
                    <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                ) : (
                    <Mail className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1.5">
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900">Yang Perlu Anda Ketahui</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        Berikut ringkasan tindak lanjut yang paling relevan setelah sesi ini selesai.
                    </p>
                </div>
            </div>

            <div className="space-y-3">
                {config.nextSteps.map((item, index) => (
                    <div key={`${config.status}-${index}`} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white p-3.5">
                        <div className={cn(
                            `mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${participantNumberBadgeClass}`,
                            isCheated ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"
                        )}>
                            {index + 1}
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed">{item}</p>
                    </div>
                ))}
            </div>
        </div>
    </Card>
);

const ResultHelpCard = () => (
    <div className="pt-6 border-t border-slate-100 max-w-3xl mx-auto text-center">
        <div className="max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Bantuan & Kendala</p>
            <p className={`text-slate-500 leading-relaxed ${participantMicroTextStrongClass}`}>
                Jika Anda mengalami kendala teknis atau perlu klarifikasi status ujian, <strong>{PARTICIPANT_SUPPORT_CTA}</strong>
            </p>
        </div>
    </div>
);

const ExamFinished = () => {
    const { user } = useAuth();
    const location = useLocation();
    const [isResultDownloadModalOpen, setIsResultDownloadModalOpen] = useState(false);
    const [isDownloadingResult, setIsDownloadingResult] = useState(false);
    useParticipantResultDeliverySync(user);
    const results = useMemo(() => getResolvedParticipantExam({ user }), [user]);
    const config = useMemo(() => getResultState(results, user), [results, user]);
    const deliveryState = useMemo(() => getParticipantResultDeliveryState(results), [results]);
    const isCheated = config.status === 'cheated';
    const expectedPath = useMemo(() => getParticipantExamRouteByStatus(results?.status), [results?.status]);
    const shouldRedirect = isParticipantExamResultPath(location.pathname) && location.pathname !== expectedPath;
    const canDownloadResult = hasCompletedExamStatus(results?.status);
    const downloadLabel = isCheated ? 'Unduh Laporan Status Ujian' : 'Unduh Hasil Ujian (PDF)';

    useEffect(() => {
        localStorage.removeItem('exam_attempt');
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => { /* ignore */ });
        }
        if (document.pictureInPictureElement) {
            document.exitPictureInPicture().catch(() => { /* ignore */ });
        }
    }, []);

    useEffect(() => {
        if (!canDownloadResult) {
            return;
        }

        try {
            if (sessionStorage.getItem(RESULT_DOWNLOAD_PROMPT_KEY) === '1') {
                sessionStorage.removeItem(RESULT_DOWNLOAD_PROMPT_KEY);
                setIsResultDownloadModalOpen(true);
            }
        } catch (error) {
            /* ignore storage errors */
        }
    }, [canDownloadResult]);

    const handleDownloadResult = useCallback(async () => {
        setIsDownloadingResult(true);

        try {
            const response = await api.get('/exam/download-result', {
                responseType: 'blob',
            });

            downloadBlob(response, 'Laporan_Hasil_Ujian_HECO.pdf');
            setIsResultDownloadModalOpen(false);
            toast.success('File hasil ujian berhasil diunduh.');
        } catch (error) {
            toast.error('Gagal mengunduh hasil ujian. Silakan coba lagi beberapa saat lagi.');
        } finally {
            setIsDownloadingResult(false);
        }
    }, []);

    if (shouldRedirect) {
        return <Navigate to={expectedPath} replace />;
    }

    return (
        <PublicLayout>
            <div className="max-w-5xl w-full px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
                <div className="space-y-6 sm:space-y-7">
                    <ResultHero config={config} />

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-stretch">
                        <ResultSummaryCard config={config} />
                        <ResultNextStepsCard config={config} isCheated={isCheated} />
                    </div>

                    <ResultDeliveryCard deliveryState={deliveryState} />

                    <ResultActionCard
                        config={config}
                        deliveryState={deliveryState}
                        onOpenDownload={() => setIsResultDownloadModalOpen(true)}
                        canDownloadResult={canDownloadResult}
                        isDownloadingResult={isDownloadingResult}
                        downloadLabel={downloadLabel}
                    />

                    <ResultHelpCard />

                    <footer className="text-center text-xs text-slate-400 font-medium">
                        &copy; 2026 Heco by Himakes.
                    </footer>
                </div>
            </div>
            <ConfirmModal
                isOpen={isResultDownloadModalOpen}
                onClose={() => !isDownloadingResult && setIsResultDownloadModalOpen(false)}
                onConfirm={handleDownloadResult}
                title={isCheated ? 'Unduh Laporan Status Ujian?' : 'Unduh Hasil Ujian?'}
                message={isCheated
                    ? 'Sistem dapat menyiapkan PDF ringkasan status akhir sesi ujian Anda untuk disimpan ke perangkat ini.'
                    : 'Sistem dapat menyiapkan PDF hasil ujian personal Anda untuk disimpan ke perangkat ini.'}
                confirmText="Unduh PDF"
                cancelText="Nanti Saja"
                type="info"
                isLoading={isDownloadingResult}
            />
        </PublicLayout>
    );
};

export default ExamFinished;
