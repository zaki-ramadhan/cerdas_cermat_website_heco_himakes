import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";

export const useLowLightMonitor = ({
    enabled,
    webcamRef,
    logEventWithMedia,
    captureSnapshot,
    intervalMs = 2000,
    thresholdLow = 35,
    thresholdOk = 50,
    samplesToTrigger = 4,
    samplesToRecover = 2,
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
            // Avoid synchronous setState in effect body (eslint rule in this repo).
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
                const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

                let sum = 0;
                for (let i = 0; i < img.length; i += 4) {
                    const r = img[i];
                    const g = img[i + 1];
                    const b = img[i + 2];
                    sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
                }
                const avg = sum / (img.length / 4);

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
                    // middle zone: avoid flapping; require clear low/ok signal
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
                }

                if (!nextLow) return;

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
            } catch (e) {
                // Ignore capture errors; avoid breaking the exam flow.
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
