const ADMIN_PROCTORING_STORAGE_KEY = 'admin_proctoring_enabled';
const EXAM_SIMULATION_PROCTORING_STORAGE_KEY = 'exam_simulation_proctoring_enabled';

const hasStorage = () => typeof window !== 'undefined' && !!window.localStorage;

const readBoolean = (key, fallback = false) => {
    if (!hasStorage()) return fallback;

    const value = window.localStorage.getItem(key);
    if (value === null) return fallback;
    return value === 'true';
};

const writeBoolean = (key, value) => {
    if (!hasStorage()) return;
    window.localStorage.setItem(key, value ? 'true' : 'false');
};

export const getAdminProctoringPreference = () => readBoolean(ADMIN_PROCTORING_STORAGE_KEY, false);

export const setAdminProctoringPreference = (enabled) => {
    writeBoolean(ADMIN_PROCTORING_STORAGE_KEY, enabled);
};

export const persistExamSimulationProctoring = ({ isSimulation, isEnabled }) => {
    if (!hasStorage()) return;

    if (!isSimulation) {
        window.localStorage.removeItem(EXAM_SIMULATION_PROCTORING_STORAGE_KEY);
        return;
    }

    writeBoolean(EXAM_SIMULATION_PROCTORING_STORAGE_KEY, isEnabled);
};

export const clearExamSimulationProctoring = () => {
    if (!hasStorage()) return;
    window.localStorage.removeItem(EXAM_SIMULATION_PROCTORING_STORAGE_KEY);
};

export const getExamSimulationProctoringEnabled = () => readBoolean(EXAM_SIMULATION_PROCTORING_STORAGE_KEY, false);

export const getExamSimulationMode = (isSimulation) => {
    if (!isSimulation) {
        return {
            isSimulation: false,
            isPreviewOnly: false,
            isProctoringEnabled: true,
            shouldCaptureEvidence: true,
            shouldEnforceAbsenceRules: true,
            shouldCaptureAudio: true,
            bannerVariant: null,
            bannerMessage: null,
        };
    }

    const simulationProctoringEnabled = getExamSimulationProctoringEnabled();

    if (simulationProctoringEnabled) {
        return {
            isSimulation: true,
            isPreviewOnly: false,
            isProctoringEnabled: true,
            shouldCaptureEvidence: true,
            shouldEnforceAbsenceRules: true,
            shouldCaptureAudio: true,
            bannerVariant: 'warning',
            bannerMessage: 'Mode Simulasi QA Aktif - Deteksi pelanggaran dan bukti simulasi berjalan penuh.',
        };
    }

    return {
        isSimulation: true,
        isPreviewOnly: true,
        isProctoringEnabled: false,
        shouldCaptureEvidence: false,
        shouldEnforceAbsenceRules: false,
        shouldCaptureAudio: false,
        bannerVariant: 'danger',
        bannerMessage: 'Mode Simulasi Aman Aktif - Kamera hanya preview dan pengawasan formal tidak dijalankan.',
    };
};
