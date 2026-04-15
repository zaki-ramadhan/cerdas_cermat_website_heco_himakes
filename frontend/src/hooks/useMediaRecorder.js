import { useRef, useCallback, useEffect } from 'react';
import RecordRTC from 'recordrtc';
import fixWebmDuration from 'fix-webm-duration';
import api from '@/api/axios';

export const useMediaRecorder = (user) => {
    const recordRTCRef = useRef(null);
    const startTimeRef = useRef(null);
    const webcamRef = useRef(null);
    const screenStreamRef = useRef(null);
    const webcamStreamRef = useRef(null);
    const clipInProgressRef = useRef(false);
    const lastClipAtRef = useRef(0);

    useEffect(() => {
        return () => {
            if (recordRTCRef.current) {
                recordRTCRef.current.destroy();
                recordRTCRef.current = null;
            }
        };
    }, []);

    const buildRecordStream = useCallback(() => {
        const screenStream = screenStreamRef.current || globalThis.examScreenStream || null;
        const webcamStream = webcamStreamRef.current || null;

        const hasScreenVideo = !!(screenStream && screenStream.getVideoTracks && screenStream.getVideoTracks().length > 0);
        const hasWebcamVideo = !!(webcamStream && webcamStream.getVideoTracks && webcamStream.getVideoTracks().length > 0);
        const hasWebcamAudio = !!(webcamStream && webcamStream.getAudioTracks && webcamStream.getAudioTracks().length > 0);

        const recordStream = new MediaStream();

        if (hasScreenVideo) recordStream.addTrack(screenStream.getVideoTracks()[0]);
        else if (hasWebcamVideo) recordStream.addTrack(webcamStream.getVideoTracks()[0]);

        if (hasWebcamAudio) recordStream.addTrack(webcamStream.getAudioTracks()[0]);

        return recordStream.getTracks().length > 0 ? recordStream : null;
    }, []);

    const startRecording = useCallback(() => {
        if (recordRTCRef.current) return;
        const inputStream = buildRecordStream();
        if (!inputStream) return;

        startTimeRef.current = Date.now();
        const recorder = new RecordRTC(inputStream, {
            type: 'video',
            mimeType: 'video/webm;codecs=vp8,opus',
            bitsPerSecond: 256000,
            frameRate: 10,
            video: { width: 1280, height: 720 },
            canvas: { width: 1280, height: 720 }
        });

        recorder.startRecording();
        recordRTCRef.current = recorder;
    }, [buildRecordStream]);

    const ensureRecordingStarted = useCallback(() => {
        if (recordRTCRef.current) return;

        const screenStream = screenStreamRef.current || globalThis.examScreenStream || null;
        const webcamStream = webcamStreamRef.current || null;
        const hasScreenVideo = !!screenStream?.getVideoTracks?.()?.length;
        const hasWebcamVideo = !!webcamStream?.getVideoTracks?.()?.length;
        const hasWebcamAudio = !!webcamStream?.getAudioTracks?.()?.length;

        if ((!hasScreenVideo && !hasWebcamVideo) || !hasWebcamAudio) {
            return;
        }

        startRecording();
    }, [startRecording]);

    const setScreenStream = useCallback((stream) => {
        screenStreamRef.current = stream;
        ensureRecordingStarted();
    }, [ensureRecordingStarted]);

    const registerWebcamStream = useCallback((stream) => {
        if (stream) webcamStreamRef.current = stream;
        ensureRecordingStarted();
    }, [ensureRecordingStarted]);

    const stopRecording = useCallback(async () => {
        return new Promise((resolve) => {
            const recorder = recordRTCRef.current;
            if (recorder && recorder.getState() !== 'destroyed') {
                try {
                    recorder.stopRecording(() => {
                        const blob = recorder.getBlob ? recorder.getBlob() : null;
                        try { recorder.destroy(); } catch (e) { /* ignore */ }
                        if (recordRTCRef.current === recorder) {
                            recordRTCRef.current = null;
                        }
                        resolve(blob);
                    });
                } catch (e) {
                    console.warn("Stop recording failed", e);
                    try { recorder.destroy(); } catch (err) { /* ignore */ }
                    if (recordRTCRef.current === recorder) {
                        recordRTCRef.current = null;
                    }
                    resolve(null);
                }
            } else {
                resolve(null);
            }
        });
    }, []);

    const recordClip = useCallback(async (seconds = 15) => {
        if (clipInProgressRef.current) return null;
        const now = Date.now();
        if (now - lastClipAtRef.current < 90_000) return null;

        const inputStream = buildRecordStream();
        if (!inputStream) return null;

        clipInProgressRef.current = true;
        lastClipAtRef.current = now;
        startTimeRef.current = Date.now();

        const recorder = new RecordRTC(inputStream, {
            type: 'video',
            mimeType: 'video/webm;codecs=vp8,opus',
            bitsPerSecond: 256000,
            frameRate: 10,
            video: { width: 1280, height: 720 },
            canvas: { width: 1280, height: 720 }
        });

        return new Promise((resolve) => {
            recorder.startRecording();
            setTimeout(() => {
                try {
                    recorder.stopRecording(() => {
                        const blob = recorder.getBlob();
                        recorder.destroy();
                        clipInProgressRef.current = false;
                        resolve(blob || null);
                    });
                } catch (e) {
                    try { recorder.destroy(); } catch (err) { /* ignore */ }
                    clipInProgressRef.current = false;
                    resolve(null);
                }
            }, Math.max(5, seconds) * 1000);
        });
    }, [buildRecordStream]);

    const captureSnapshot = useCallback(async (violationMsg = null) => {
        const screenStream = screenStreamRef.current || globalThis.examScreenStream || null;
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');

        if (screenStream) {
            const video = document.createElement('video');
            video.srcObject = screenStream;
            video.muted = true;
            try {
                await video.play();
                await new Promise(r => setTimeout(r, 150));
                ctx.drawImage(video, 0, 0, 1280, 720);
            } catch (e) {
                console.error("Screen capture frame error", e);
            }
            video.pause();
            video.srcObject = null;
        } else {
            ctx.fillStyle = "#000000";
            ctx.fillRect(0, 0, 1280, 720);
            ctx.fillStyle = "#FFFFFF";
            ctx.font = "24px Arial";
            ctx.fillText("SCREEN SHARE TIDAK AKTIF", 450, 360);
        }

        if (webcamRef.current) {
            const faceBase64 = webcamRef.current.getScreenshot();
            if (faceBase64) {
                const faceImg = new Image();
                faceImg.src = faceBase64;
                await new Promise(r => faceImg.onload = r);
                const faceW = 320;
                const faceH = 240;
                ctx.strokeStyle = "white";
                ctx.lineWidth = 4;
                ctx.strokeRect(canvas.width - faceW - 20, canvas.height - faceH - 20, faceW, faceH);
                ctx.drawImage(faceImg, canvas.width - faceW - 20, canvas.height - faceH - 20, faceW, faceH);
            }
        }

        if (violationMsg) {
            const bannerH = 60;
            const bannerW = 600;
            const bannerX = (canvas.width - bannerW) / 2;
            const bannerY = 40;

            ctx.shadowColor = "rgba(0,0,0,0.5)";
            ctx.shadowBlur = 15;

            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            if (ctx.roundRect) {
                ctx.roundRect(bannerX, bannerY, bannerW, bannerH, 12);
            } else {
                ctx.rect(bannerX, bannerY, bannerW, bannerH);
            }
            ctx.fill();

            ctx.shadowBlur = 0;
            ctx.fillStyle = "rgba(255,255,255,0.2)";
            ctx.beginPath();
            if (ctx.roundRect) {
                ctx.roundRect(bannerX + 5, bannerY + 5, 140, bannerH - 10, 8);
            } else {
                ctx.rect(bannerX + 5, bannerY + 5, 140, bannerH - 10);
            }
            ctx.fill();

            ctx.fillStyle = "white";
            ctx.font = "bold 14px monospace";
            ctx.textAlign = "center";
            ctx.fillText("SYSTEM WARNING", bannerX + 75, bannerY + (bannerH/2) + 5);

            ctx.font = "bold 16px sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(violationMsg.toUpperCase(), bannerX + 165, bannerY + (bannerH/2) + 6);
        }

        ctx.shadowBlur = 0;
        ctx.textAlign = "left";
        ctx.fillStyle = "rgba(0,0,0,0.85)";
        ctx.fillRect(0, 660, 1280, 60);

        ctx.fillStyle = "white";
        ctx.textBaseline = "top";

        const timestamp = new Date().toLocaleString('id-ID', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false
        });

        const header = `BUKTI PELANGGARAN | ${user?.name || 'Peserta'} | ${timestamp} WIB`;
        ctx.font = "bold 14px monospace";
        ctx.fillText(header, 30, 666);

        const track = screenStream?.getVideoTracks?.()?.[0] || null;
        const settings = track?.getSettings?.() || {};
        const surface = settings.displaySurface ? String(settings.displaySurface).toUpperCase() : "UNKNOWN";
        const srcRes = settings.width && settings.height ? `${settings.width}x${settings.height}` : "UNKNOWN";
        const footer = `SURF:${surface} | SRC:${srcRes}`;
        ctx.font = "12px monospace";
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.fillText(footer, 30, 688);

        return new File([await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))], "evidence.jpg", { type: "image/jpeg" });
    }, [user]);

    const uploadEvidence = useCallback(async (blob, reason = null) => {
        if (!blob) return false;

        const duration = Date.now() - (startTimeRef.current || Date.now());

        return new Promise((resolve) => {
            fixWebmDuration(blob, duration, async (fixedBlob) => {
                const formData = new FormData();
                formData.append('video', fixedBlob, 'evidence_dq.webm');
                if (reason) formData.append('reason', reason);
                try {
                    await api.post('/exam/upload-recording', formData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    });
                    resolve(true);
                } catch (e) {
                    console.error("Upload failed", e);
                    resolve(false);
                }
            });
        });
    }, []);

    const recordAndUploadClip = useCallback(async ({ seconds = 15, reason = null } = {}) => {
        const blob = await recordClip(seconds);
        if (!blob) return false;
        return uploadEvidence(blob, reason);
    }, [recordClip, uploadEvidence]);

    const downloadRecording = useCallback((blob) => {
        if (!blob) return Promise.resolve();
        const duration = Date.now() - (startTimeRef.current || Date.now());
        return new Promise((resolve) => {
            fixWebmDuration(blob, duration, (fixedBlob) => {
                const userName = user?.name?.replace(/\s+/g, '_') || 'Peserta';
                const now = new Date();
                const dateStr = now.toLocaleDateString('id-ID').replace(/\//g, '-');
                const timeStr = now.getHours() + '-' + now.getMinutes() + '-' + now.getSeconds();
                const fileName = `RECORDING_${userName}_${dateStr}_${timeStr}.webm`;
                const url = URL.createObjectURL(fixedBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                resolve();
            });
        });
    }, [user]);

    return {
        webcamRef,
        setScreenStream,
        registerWebcamStream,
        startRecording,
        stopRecording,
        recordClip,
        recordAndUploadClip,
        captureSnapshot,
        uploadEvidence,
        downloadRecording
    };
};
