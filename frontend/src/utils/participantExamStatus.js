import {
    PARTICIPANT_RESULT_DELIVERY_SOURCE_NOTICE,
    PARTICIPANT_RESULT_EMAIL_NOTICE,
    PARTICIPANT_RESULT_FAILED_NOTICE,
    PARTICIPANT_RESULT_PENDING_NOTICE,
    PARTICIPANT_RESULT_QUEUED_NOTICE,
    PARTICIPANT_RESULT_SENT_NOTICE,
    PARTICIPANT_SUPPORT_CTA,
} from '@/utils/participantCopy';
import { getParticipantExamRouteByStatus } from '@/utils/participantExamRoutes';

const ACTIVE_EXAM_STATUSES = new Set(['in_progress']);
const COMPLETED_EXAM_STATUSES = new Set(['submitted', 'forced_submitted', 'cheated']);
const RESULT_DELIVERY_STATUSES = new Set(['pending', 'queued', 'sent', 'failed']);

const hasStorage = () => typeof window !== 'undefined' && !!window.localStorage;

const readStoredJson = (key) => {
    if (!hasStorage()) return null;

    const rawValue = window.localStorage.getItem(key);
    if (!rawValue) return null;

    try {
        return JSON.parse(rawValue);
    } catch (error) {
        return null;
    }
};

const getResolvedAttemptValue = (latestAttempt, fallbackAttempt, key) => {
    if (latestAttempt?.[key] !== undefined && latestAttempt?.[key] !== null) {
        return latestAttempt[key];
    }

    return fallbackAttempt?.[key] ?? null;
};

const resolveAttemptStatus = (latestStatus, fallbackStatus) => {
    const normalizedLatestStatus = normalizeExamStatus(latestStatus);
    const normalizedFallbackStatus = normalizeExamStatus(fallbackStatus);

    if (hasCompletedExamStatus(normalizedLatestStatus) && !hasCompletedExamStatus(normalizedFallbackStatus)) {
        return normalizedLatestStatus;
    }

    if (hasCompletedExamStatus(normalizedFallbackStatus) && !hasCompletedExamStatus(normalizedLatestStatus)) {
        return normalizedFallbackStatus;
    }

    return normalizedLatestStatus || normalizedFallbackStatus;
};

const normalizeAttempt = (attempt) => {
    if (!attempt) return null;

    const status = normalizeExamStatus(attempt.status);
    if (!status) return null;

    return {
        ...attempt,
        status,
        result_delivery_status: normalizeResultDeliveryStatus(attempt.result_delivery_status, status),
    };
};

const mergeResolvedAttempt = ({ latestAttempt, fallbackAttempt, source }) => {
    const resolvedStatus = resolveAttemptStatus(latestAttempt?.status, fallbackAttempt?.status);
    if (!resolvedStatus) {
        return null;
    }

    return {
        ...fallbackAttempt,
        ...latestAttempt,
        status: resolvedStatus,
        result_delivery_status: normalizeResultDeliveryStatus(
            getResolvedAttemptValue(latestAttempt, fallbackAttempt, 'result_delivery_status'),
            resolvedStatus
        ),
        result_sent_at: getResolvedAttemptValue(latestAttempt, fallbackAttempt, 'result_sent_at'),
        source,
    };
};

const formatExamTimestamp = (value) => {
    if (!value) return null;

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;

    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
};

export const normalizeExamStatus = (status) => {
    if (!status) return null;
    return status === 'disqualified' ? 'cheated' : status;
};

export const normalizeResultDeliveryStatus = (status, examStatus = null) => {
    const normalizedExamStatus = normalizeExamStatus(examStatus);
    const normalizedStatus = typeof status === 'string' ? status.toLowerCase() : null;

    if (normalizedStatus && RESULT_DELIVERY_STATUSES.has(normalizedStatus)) {
        return normalizedStatus;
    }

    return hasCompletedExamStatus(normalizedExamStatus) ? 'pending' : null;
};

export const isInProgressExamStatus = (status) => ACTIVE_EXAM_STATUSES.has(normalizeExamStatus(status));

export const hasCompletedExamStatus = (status) => COMPLETED_EXAM_STATUSES.has(normalizeExamStatus(status));

export const readStoredExamAttempt = () => normalizeAttempt(readStoredJson('exam_attempt'));

export const readStoredExamResult = () => normalizeAttempt(readStoredJson('exam_result_details'));

export const getResolvedParticipantExam = ({ user } = {}) => {
    const latestAttempt = normalizeAttempt(user?.latest_exam_attempt);

    if (hasCompletedExamStatus(latestAttempt?.status)) {
        return {
            ...latestAttempt,
            source: 'server',
        };
    }

    const storedAttempt = readStoredExamAttempt();
    if (isInProgressExamStatus(storedAttempt?.status)) {
        return mergeResolvedAttempt({
            latestAttempt,
            fallbackAttempt: storedAttempt,
            source: 'stored_attempt',
        });
    }

    const storedResult = readStoredExamResult();
    if (hasCompletedExamStatus(storedResult?.status)) {
        return mergeResolvedAttempt({
            latestAttempt,
            fallbackAttempt: storedResult,
            source: 'stored_result',
        });
    }

    if (!latestAttempt) {
        return null;
    }

    return {
        ...latestAttempt,
        source: 'server',
    };
};

export const getParticipantResultDeliveryState = (exam) => {
    const examStatus = normalizeExamStatus(exam?.status);
    if (!hasCompletedExamStatus(examStatus)) {
        return null;
    }

    const deliveryStatus = normalizeResultDeliveryStatus(exam?.result_delivery_status, examStatus);
    const sentAtLabel = formatExamTimestamp(exam?.result_sent_at);
    const isDisqualified = examStatus === 'cheated';
    const subjectLabel = isDisqualified ? 'pemberitahuan status ujian' : 'hasil resmi';

    if (deliveryStatus === 'sent') {
        return {
            status: 'sent',
            tone: 'success',
            title: isDisqualified ? 'Pemberitahuan Status Telah Dikirim ke Email' : 'Hasil Telah Dikirim ke Email',
            description: isDisqualified
                ? 'Panitia telah mengirim pemberitahuan status ujian Anda ke email terdaftar. Periksa folder Inbox dan Spam jika email belum terlihat.'
                : PARTICIPANT_RESULT_SENT_NOTICE,
            metaLabel: 'Waktu Pengiriman',
            metaValue: sentAtLabel || 'Pengiriman email berhasil dicatat',
            helperText: 'Jika email belum terlihat, periksa folder Spam atau Promosi sebelum menghubungi panitia.',
            indicatorText: PARTICIPANT_RESULT_DELIVERY_SOURCE_NOTICE,
        };
    }

    if (deliveryStatus === 'queued') {
        return {
            status: 'queued',
            tone: 'warning',
            title: isDisqualified ? 'Pemberitahuan Status Sedang Diproses untuk Dikirim' : 'Hasil Sedang Diproses untuk Dikirim',
            description: isDisqualified
                ? 'Pemberitahuan status ujian Anda sedang masuk antrean pengiriman email. Tunggu hingga proses distribusi panitia selesai, lalu periksa Inbox dan Spam.'
                : PARTICIPANT_RESULT_QUEUED_NOTICE,
            metaLabel: 'Proses Pengiriman',
            metaValue: 'Sedang masuk antrean pengiriman panitia',
            helperText: 'Tidak perlu mengirim ulang ujian. Sistem akan memperbarui status ini setelah proses pengiriman selesai.',
            indicatorText: PARTICIPANT_RESULT_DELIVERY_SOURCE_NOTICE,
        };
    }

    if (deliveryStatus === 'failed') {
        return {
            status: 'failed',
            tone: 'danger',
            title: isDisqualified ? 'Pengiriman Pemberitahuan Memerlukan Tindak Lanjut' : 'Pengiriman Hasil Memerlukan Tindak Lanjut',
            description: isDisqualified
                ? 'Status email pemberitahuan sesi masih memerlukan tindak lanjut panitia. Jika email belum diterima setelah periode pengumuman selesai, segera hubungi panitia melalui tombol Bantuan.'
                : PARTICIPANT_RESULT_FAILED_NOTICE,
            metaLabel: 'Proses Pengiriman',
            metaValue: 'Panitia perlu mengulangi proses pengiriman email',
            helperText: PARTICIPANT_SUPPORT_CTA,
            indicatorText: PARTICIPANT_RESULT_DELIVERY_SOURCE_NOTICE,
        };
    }

    return {
        status: 'pending',
        tone: 'neutral',
        title: isDisqualified ? 'Pemberitahuan Status Belum Dikirim ke Email' : 'Hasil Belum Dikirim ke Email',
        description: isDisqualified
            ? `Panitia belum mengirim ${subjectLabel} ke email terdaftar Anda. Status ini akan diperbarui setelah proses verifikasi dan distribusi email dimulai.`
            : PARTICIPANT_RESULT_PENDING_NOTICE,
        metaLabel: 'Proses Pengiriman',
        metaValue: 'Menunggu proses pengiriman resmi dari panitia',
        helperText: isDisqualified
            ? 'Panitia akan mengirim pemberitahuan status ujian ke email terdaftar Anda setelah proses verifikasi selesai.'
            : PARTICIPANT_RESULT_EMAIL_NOTICE,
        indicatorText: PARTICIPANT_RESULT_DELIVERY_SOURCE_NOTICE,
    };
};

export const getParticipantDashboardState = (user) => {
    const exam = getResolvedParticipantExam({ user });
    const status = normalizeExamStatus(exam?.status);
    const resultDelivery = getParticipantResultDeliveryState(exam);
    const deliveryStatus = resultDelivery?.status || null;

    if (status === 'in_progress') {
        return {
            status,
            badgeStatus: status,
            title: 'Sesi Ujian Masih Aktif',
            description: 'Anda masih memiliki sesi ujian yang sedang berjalan. Lanjutkan dari perangkat dan browser yang sama agar proses tetap aman.',
            metaLabel: 'Sesi Dimulai',
            metaValue: formatExamTimestamp(exam?.started_at) || 'Status aktif terdeteksi',
            helperText: 'Jika Anda sempat keluar dari halaman ujian, gunakan tombol di bawah untuk melanjutkan sesi.',
            ctaLabel: 'Lanjutkan Ujian',
            ctaPath: getParticipantExamRouteByStatus(status),
            ctaVariant: 'primary',
        };
    }

    if (status === 'submitted') {
        const title = deliveryStatus === 'sent'
            ? 'Hasil Resmi Sudah Dikirim'
            : deliveryStatus === 'queued'
                ? 'Hasil Sedang Diproses untuk Dikirim'
                : deliveryStatus === 'failed'
                    ? 'Pengiriman Hasil Perlu Tindak Lanjut'
                    : 'Menunggu Penilaian Panitia';
        const description = deliveryStatus === 'sent'
            ? 'Jawaban Anda sudah selesai diverifikasi sistem dan panitia telah mengirim hasil resmi ke email terdaftar.'
            : deliveryStatus === 'queued'
                ? 'Jawaban Anda sudah selesai diterima. Panitia sedang memproses pengiriman hasil resmi ke email terdaftar.'
                : deliveryStatus === 'failed'
                    ? 'Jawaban Anda sudah selesai diproses, namun pengiriman hasil ke email masih memerlukan tindak lanjut panitia.'
                    : 'Jawaban Anda sudah berhasil dikirim dan saat ini sedang menunggu verifikasi serta penilaian dari panitia.';

        return {
            status,
            badgeStatus: status,
            title,
            description,
            metaLabel: 'Jawaban Dikirim',
            metaValue: formatExamTimestamp(exam?.submitted_at) || 'Status terkirim berhasil tercatat',
            helperText: PARTICIPANT_RESULT_EMAIL_NOTICE,
            ctaLabel: 'Lihat Status Ujian',
            ctaPath: getParticipantExamRouteByStatus(status),
            ctaVariant: 'secondary',
            resultDelivery,
        };
    }

    if (status === 'forced_submitted') {
        const title = deliveryStatus === 'sent'
            ? 'Hasil Resmi Sudah Dikirim'
            : deliveryStatus === 'queued'
                ? 'Hasil Sedang Diproses untuk Dikirim'
                : deliveryStatus === 'failed'
                    ? 'Pengiriman Hasil Perlu Tindak Lanjut'
                    : 'Sesi Diselesaikan Otomatis';
        const description = deliveryStatus === 'sent'
            ? 'Sesi Anda telah ditutup otomatis dan hasil resmi sudah dikirim ke email terdaftar.'
            : deliveryStatus === 'queued'
                ? 'Sesi Anda telah ditutup otomatis dan panitia sedang memproses pengiriman hasil resmi ke email terdaftar.'
                : deliveryStatus === 'failed'
                    ? 'Sesi Anda telah ditutup otomatis, tetapi pengiriman hasil ke email masih memerlukan tindak lanjut panitia.'
                    : 'Sistem telah menutup sesi Anda secara otomatis. Jawaban yang sempat tersimpan tetap masuk ke proses verifikasi panitia.';

        return {
            status,
            badgeStatus: status,
            title,
            description,
            metaLabel: 'Status Terakhir',
            metaValue: formatExamTimestamp(exam?.submitted_at) || 'Penyelesaian otomatis tercatat',
            helperText: PARTICIPANT_RESULT_EMAIL_NOTICE,
            ctaLabel: 'Lihat Status Ujian',
            ctaPath: getParticipantExamRouteByStatus(status),
            ctaVariant: 'secondary',
            resultDelivery,
        };
    }

    if (status === 'cheated') {
        return {
            status,
            badgeStatus: status,
            title: 'Sesi Ujian Dihentikan',
            description: 'Sesi Anda tercatat dihentikan karena pelanggaran integritas. Detail tindak lanjut tetap mengikuti proses verifikasi panitia.',
            metaLabel: 'Status Terakhir',
            metaValue: formatExamTimestamp(exam?.submitted_at) || 'Status diskualifikasi tercatat',
            helperText: `Jika Anda merasa terjadi kesalahan teknis, buka halaman status ujian lalu ${PARTICIPANT_SUPPORT_CTA.charAt(0).toLowerCase()}${PARTICIPANT_SUPPORT_CTA.slice(1)}`,
            ctaLabel: 'Lihat Status Ujian',
            ctaPath: getParticipantExamRouteByStatus(status),
            ctaVariant: 'danger',
            resultDelivery,
        };
    }

    return {
        status: 'default',
        badgeStatus: undefined,
        title: 'Siap Memulai Ujian',
        description: 'Anda belum memiliki sesi ujian aktif. Pastikan perangkat, koneksi internet, dan tata tertib sudah siap sebelum masuk ke ruang ujian.',
        metaLabel: 'Akses Ujian',
        metaValue: 'Gunakan tombol di bawah saat Anda siap memulai sesi.',
        helperText: 'Jika panitia belum membuka akses, sistem akan memberi tahu saat Anda mencoba masuk.',
        ctaLabel: 'Masuk Ruang Ujian',
        ctaPath: getParticipantExamRouteByStatus(status),
        ctaVariant: 'primary',
    };
};
