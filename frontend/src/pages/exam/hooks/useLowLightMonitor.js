import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";

export const useLowLightMonitor = ({
    enabled,
    webcamRef,
    logEventWithMedia,
    captureSnapshot,
    intervalMs = 2000,
    thresholdLow = 32,
    thresholdOk = 46,
    samplesToTrigger = 5,
    samplesToRecover = 3,
    toastCooldownMs = 120000,
    logCooldownMs = 120000,
    enableToast = true,
    enableLog = true
}) => {
    const [isLowLight, setIsLowLight] = useState(false);
    const [avgBrightness, setAvgBrightness] = useState(null);
    const lowStreakRef = useRef(0);
    const okStreakRef = useRef(0);
    const isLowLightRef = useRef(false);
    const lastWarnAtRef = useRef(0);
    const lastLogAtRef = useRef(0);
    const hasWarnedCurrentStateRef = useRef(false);
    const recentBrightnessRef = useRef([]);

    const canvas = useMemo(() => {
        const c = document.createElement("canvas");
        c.width = 64;
        c.height = 48;
        return c;
    }, []);

    useEffect(() => {
        if (!enabled) {
            lowStreakRef.current = 0;
            okStreakRef.current = 0;
            isLowLightRef.current = false;
            hasWarnedCurrentStateRef.current = false;
            recentBrightnessRef.current = [];
            const t = setTimeout(() => {
                setIsLowLight(false);
                setAvgBrightness(null);
            }, 0);
            return () => clearTimeout(t);
        }

        let cancelled = false;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;

        const interval = setInterval(async () => {
            if (cancelled) return;
            const videoEl = webcamRef?.current?.video;
            if (!videoEl || videoEl.readyState < 2) return;

            try {
                ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
                const focusWidth = Math.max(16, Math.floor(canvas.width * 0.55));
                const focusHeight = Math.max(16, Math.floor(canvas.height * 0.65));
                const offsetX = Math.floor((canvas.width - focusWidth) / 2);
                const offsetY = Math.floor((canvas.height - focusHeight) / 2);
                const img = ctx.getImageData(offsetX, offsetY, focusWidth, focusHeight).data;

                let sum = 0;
                for (let i = 0; i < img.length; i += 4) {
                    const r = img[i];
                    const g = img[i + 1];
                    const b = img[i + 2];
                    sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
                }
                const instantAvg = sum / (img.length / 4);
                const history = recentBrightnessRef.current;
                history.push(instantAvg);
                if (history.length > 4) history.shift();
                const avg = history.reduce((total, value) => total + value, 0) / history.length;

                setAvgBrightness(Math.round(avg));

                const isNowLow = avg < thresholdLow;
                const isNowOk = avg > thresholdOk;

                if (isNowLow) {
                    lowStreakRef.current += 1;
                    okStreakRef.current = 0;
                } else if (isNowOk) {
                    okStreakRef.current += 1;
                    lowStreakRef.current = 0;
                } else {
                    lowStreakRef.current = 0;
                    okStreakRef.current = 0;
                }

                const nextLow =
                    (!isLowLightRef.current && lowStreakRef.current >= samplesToTrigger)
                        ? true
                        : (isLowLightRef.current && okStreakRef.current >= samplesToRecover)
                            ? false
                            : isLowLightRef.current;

                if (nextLow !== isLowLightRef.current) {
                    isLowLightRef.current = nextLow;
                    setIsLowLight(nextLow);
                    if (!nextLow) {
                        hasWarnedCurrentStateRef.current = false;
                    }
                }

                if (!nextLow) return;
                if (hasWarnedCurrentStateRef.current) return;

                const now = Date.now();
                if (enableToast && now - lastWarnAtRef.current > toastCooldownMs) {
                    lastWarnAtRef.current = now;
                    toast.warn("Pencahayaan kurang. Nyalakan lampu / arahkan wajah ke sumber cahaya.", { autoClose: 4000 });
                }

                if (!enableLog || !logEventWithMedia || now - lastLogAtRef.current <= logCooldownMs) return;
                lastLogAtRef.current = now;

                let evidenceFile = null;
                if (captureSnapshot) {
                    try {
                        evidenceFile = await captureSnapshot("Pencahayaan kurang");
                    } catch (e) {
                        /* ignore capture errors */
                    }
                }

                await logEventWithMedia(
                    "low_light",
                    "warning",
                    { message: "Pencahayaan kurang", avg_brightness: Math.round(avg) },
                    evidenceFile,
                    evidenceFile ? "image" : null,
                    0
                );

                hasWarnedCurrentStateRef.current = true;
            } catch (e) {
                if (import.meta.env.DEV) {
                    console.debug("Low-light monitor error:", e);
                }
            }
        }, intervalMs);

        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [
        enabled,
        webcamRef,
        logEventWithMedia,
        captureSnapshot,
        canvas,
        intervalMs,
        thresholdLow,
        thresholdOk,
        samplesToTrigger,
        samplesToRecover,
        toastCooldownMs,
        logCooldownMs,
        enableToast,
        enableLog
    ]);

    return { isLowLight, avgBrightness };
};
