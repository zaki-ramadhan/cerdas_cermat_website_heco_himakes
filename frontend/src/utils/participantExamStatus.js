import {
    PARTICIPANT_RESULT_EMAIL_NOTICE,
    PARTICIPANT_SUPPORT_CTA,
} from '@/utils/participantCopy';

const ACTIVE_EXAM_STATUSES = new Set(['in_progress']);
const COMPLETED_EXAM_STATUSES = new Set(['submitted', 'forced_submitted', 'cheated']);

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

const normalizeAttempt = (attempt) => {
    if (!attempt) return null;

    const status = normalizeExamStatus(attempt.status);
    if (!status) return null;

    return {
        ...attempt,
        status,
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

export const isInProgressExamStatus = (status) => ACTIVE_EXAM_STATUSES.has(normalizeExamStatus(status));

export const hasCompletedExamStatus = (status) => COMPLETED_EXAM_STATUSES.has(normalizeExamStatus(status));

export const readStoredExamAttempt = () => normalizeAttempt(readStoredJson('exam_attempt'));

export const readStoredExamResult = () => normalizeAttempt(readStoredJson('exam_result_details'));

export const getResolvedParticipantExam = ({ user } = {}) => {
    const latestAttempt = normalizeAttempt(user?.latest_exam_attempt);
    const storedAttempt = readStoredExamAttempt();

    if (isInProgressExamStatus(storedAttempt?.status)) {
        return {
            ...latestAttempt,
            ...storedAttempt,
            source: 'stored_attempt',
        };
    }

    const storedResult = readStoredExamResult();
    if (hasCompletedExamStatus(storedResult?.status)) {
        return {
            ...latestAttempt,
            ...storedResult,
            source: 'stored_result',
        };
    }

    if (!latestAttempt) {
        return null;
    }

    return {
        ...latestAttempt,
        source: 'server',
    };
};

export const getParticipantDashboardState = (user) => {
    const exam = getResolvedParticipantExam({ user });
    const status = normalizeExamStatus(exam?.status);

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
            ctaPath: '/exam/main',
            ctaVariant: 'primary',
        };
    }

    if (status === 'submitted') {
        return {
            status,
            badgeStatus: status,
            title: 'Menunggu Penilaian Panitia',
            description: 'Jawaban Anda sudah berhasil dikirim dan saat ini sedang menunggu verifikasi serta penilaian dari panitia.',
            metaLabel: 'Jawaban Dikirim',
            metaValue: formatExamTimestamp(exam?.submitted_at) || 'Status terkirim berhasil tercatat',
            helperText: PARTICIPANT_RESULT_EMAIL_NOTICE,
            ctaLabel: 'Lihat Status Ujian',
            ctaPath: '/exam/finished',
            ctaVariant: 'secondary',
        };
    }

    if (status === 'forced_submitted') {
        return {
            status,
            badgeStatus: status,
            title: 'Sesi Diselesaikan Otomatis',
            description: 'Sistem telah menutup sesi Anda secara otomatis. Jawaban yang sempat tersimpan tetap masuk ke proses verifikasi panitia.',
            metaLabel: 'Status Terakhir',
            metaValue: formatExamTimestamp(exam?.submitted_at) || 'Penyelesaian otomatis tercatat',
            helperText: PARTICIPANT_RESULT_EMAIL_NOTICE,
            ctaLabel: 'Lihat Status Ujian',
            ctaPath: '/exam/finished',
            ctaVariant: 'secondary',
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
            ctaPath: '/exam/finished',
            ctaVariant: 'danger',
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
        ctaPath: '/exam/prep',
        ctaVariant: 'primary',
    };
};
