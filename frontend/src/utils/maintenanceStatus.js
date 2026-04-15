export const MAINTENANCE_DEFAULT_DURATION = '15-30 Menit';

const STORAGE_KEYS = {
    active: 'maintenance_is_active',
    duration: 'maintenance_duration',
    countdown: 'maintenance_countdown',
    startedAt: 'maintenance_started_at',
};

export const readMaintenanceCache = () => {
    try {
        return {
            isMaintenance: localStorage.getItem(STORAGE_KEYS.active) === 'true',
            duration: localStorage.getItem(STORAGE_KEYS.duration) || MAINTENANCE_DEFAULT_DURATION,
            countdown: Number(localStorage.getItem(STORAGE_KEYS.countdown) || 0),
            startedAtRaw: localStorage.getItem(STORAGE_KEYS.startedAt),
        };
    } catch (e) {
        return {
            isMaintenance: false,
            duration: MAINTENANCE_DEFAULT_DURATION,
            countdown: 0,
            startedAtRaw: null,
        };
    }
};

export const writeMaintenanceCache = ({
    isMaintenance,
    duration = MAINTENANCE_DEFAULT_DURATION,
    countdown = 0,
    startedAtRaw = null,
}) => {
    try {
        if (isMaintenance) {
            localStorage.setItem(STORAGE_KEYS.active, 'true');
        } else {
            localStorage.removeItem(STORAGE_KEYS.active);
        }

        if (duration) localStorage.setItem(STORAGE_KEYS.duration, String(duration));
        if (countdown !== null && countdown !== undefined) localStorage.setItem(STORAGE_KEYS.countdown, String(countdown));

        if (startedAtRaw) localStorage.setItem(STORAGE_KEYS.startedAt, String(startedAtRaw));
        else localStorage.removeItem(STORAGE_KEYS.startedAt);
    } catch (e) {
        /* ignore storage errors */
    }
};

export const getCachedMaintenanceDuration = () => readMaintenanceCache().duration;

export const getCachedMaintenanceNotice = () => {
    const { isMaintenance, duration, countdown, startedAtRaw } = readMaintenanceCache();
    if (!isMaintenance) return { mode: null, remaining: 0, duration: null };

    let remaining = 0;
    if (startedAtRaw && countdown > 0) {
        const startedAt = new Date(startedAtRaw);
        if (!Number.isNaN(startedAt.getTime())) {
            const elapsed = Math.max(0, Math.floor((Date.now() - startedAt.getTime()) / 1000));
            remaining = Math.max(0, countdown - elapsed);
        }
    }

    return {
        mode: remaining > 0 ? 'countdown' : 'active',
        remaining,
        duration,
    };
};
