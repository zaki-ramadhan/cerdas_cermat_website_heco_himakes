import { useRef, useCallback, useEffect } from 'react';
import RecordRTC from 'recordrtc';
import fixWebmDuration from 'fix-webm-duration';
import api from '@/api/axios';

const EVIDENCE_PREBUFFER_SECONDS = 5;
const EVIDENCE_POSTBUFFER_SECONDS = 5;
const EVIDENCE_TOTAL_SECONDS = EVIDENCE_PREBUFFER_SECONDS + EVIDENCE_POSTBUFFER_SECONDS;
const EVIDENCE_TIMESLICE_MS = 1000;
const EVIDENCE_BUFFER_WINDOW_MS = (EVIDENCE_PREBUFFER_SECONDS + 2) * 1000;
const RECORDING_CANVAS_WIDTH = 1280;
const RECORDING_CANVAS_HEIGHT = 720;
const FACE_OVERLAY_WIDTH = 320;
const FACE_OVERLAY_HEIGHT = 240;
const FACE_OVERLAY_MARGIN = 20;
const COMPOSITE_FRAME_RATE = 12;
const MOBILE_RECORDING_BANNER_HEIGHT = 56;

export const useMediaRecorder = (user) => {
    const recordRTCRef = useRef(null);
    const startTimeRef = useRef(null);
    const webcamRef = useRef(null);
    const screenStreamRef = useRef(null);
    const webcamStreamRef = useRef(null);
    const clipInProgressRef = useRef(false);
    const lastClipAtRef = useRef(0);
    const rollingRecorderRef = useRef(null);
    const rollingChunksRef = useRef([]);
    const rollingChunkStartedAtRef = useRef(0);
    const rollingStreamSignatureRef = useRef(null);
    const compositeCanvasRef = useRef(null);
    const compositeFrameRef = useRef(null);
    const compositeOutputStreamRef = useRef(null);
    const compositeStreamSignatureRef = useRef(null);
    const compositeVideosRef = useRef({ screen: null, webcam: null });

    useEffect(() => {
        return () => {
            if (recordRTCRef.current) {
                recordRTCRef.current.destroy();
                recordRTCRef.current = null;
            }
            if (rollingRecorderRef.current && rollingRecorderRef.current.state !== 'inactive') {
                try { rollingRecorderRef.current.stop(); } catch (e) { /* ignore */ }
            }
            rollingRecorderRef.current = null;
            rollingChunksRef.current = [];
            rollingStreamSignatureRef.current = null;
            if (compositeFrameRef.current) {
                cancelAnimationFrame(compositeFrameRef.current);
                compositeFrameRef.current = null;
            }
            if (compositeOutputStreamRef.current) {
                try { compositeOutputStreamRef.current.getTracks().forEach((track) => track.stop()); } catch (e) { /* ignore */ }
            }
            try { compositeVideosRef.current.screen?.pause?.(); } catch (e) { /* ignore */ }
            try { compositeVideosRef.current.webcam?.pause?.(); } catch (e) { /* ignore */ }
            compositeVideosRef.current = { screen: null, webcam: null };
            compositeOutputStreamRef.current = null;
            compositeStreamSignatureRef.current = null;
        };
    }, []);

    const getStreamSignature = useCallback((stream) => {
        if (!stream?.getTracks) return null;
        return stream.getTracks().map((track) => `${track.kind}:${track.id}`).join('|');
    }, []);

    const stopRollingRecorder = useCallback(() => {
        const recorder = rollingRecorderRef.current;
        if (recorder && recorder.state !== 'inactive') {
            try { recorder.stop(); } catch (e) { /* ignore */ }
        }
        rollingRecorderRef.current = null;
        rollingChunksRef.current = [];
        rollingChunkStartedAtRef.current = 0;
        rollingStreamSignatureRef.current = null;
    }, []);

    const stopCompositeStream = useCallback(() => {
        if (compositeFrameRef.current) {
            cancelAnimationFrame(compositeFrameRef.current);
            compositeFrameRef.current = null;
        }

        if (compositeOutputStreamRef.current) {
            try { compositeOutputStreamRef.current.getTracks().forEach((track) => track.stop()); } catch (e) { /* ignore */ }
        }

        const { screen, webcam } = compositeVideosRef.current;
        if (screen) {
            try { screen.pause?.(); } catch (e) { /* ignore */ }
            try { screen.srcObject = null; } catch (e) { /* ignore */ }
        }
        if (webcam) {
            try { webcam.pause?.(); } catch (e) { /* ignore */ }
            try { webcam.srcObject = null; } catch (e) { /* ignore */ }
        }

        compositeVideosRef.current = { screen: null, webcam: null };
        compositeOutputStreamRef.current = null;
        compositeStreamSignatureRef.current = null;
    }, []);

    const createHiddenVideo = useCallback((stream) => {
        const video = document.createElement('video');
        video.srcObject = stream;
        video.muted = true;
        video.autoplay = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.play().catch(() => { /* ignore */ });
        return video;
    }, []);

    const startCompositeRenderer = useCallback((canvas, ctx, screenVideo, webcamVideo, layout = 'desktop_overlay') => {
        const drawFrame = () => {
            ctx.clearRect(0, 0, RECORDING_CANVAS_WIDTH, RECORDING_CANVAS_HEIGHT);

            if (layout === 'mobile_camera') {
                if (webcamVideo && webcamVideo.readyState >= 2) {
                    ctx.drawImage(webcamVideo, 0, 0, RECORDING_CANVAS_WIDTH, RECORDING_CANVAS_HEIGHT);
                } else {
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(0, 0, RECORDING_CANVAS_WIDTH, RECORDING_CANVAS_HEIGHT);
                }

                ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
                ctx.fillRect(0, RECORDING_CANVAS_HEIGHT - MOBILE_RECORDING_BANNER_HEIGHT, RECORDING_CANVAS_WIDTH, MOBILE_RECORDING_BANNER_HEIGHT);
                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 22px Arial';
                ctx.fillText('MODE MOBILE - REKAMAN KAMERA PENGAWASAN', 28, RECORDING_CANVAS_HEIGHT - 22);
            } else if (screenVideo && screenVideo.readyState >= 2) {
                ctx.drawImage(screenVideo, 0, 0, RECORDING_CANVAS_WIDTH, RECORDING_CANVAS_HEIGHT);
            } else {
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, RECORDING_CANVAS_WIDTH, RECORDING_CANVAS_HEIGHT);
            }

            if (layout !== 'mobile_camera' && webcamVideo && webcamVideo.readyState >= 2) {
                const faceX = RECORDING_CANVAS_WIDTH - FACE_OVERLAY_WIDTH - FACE_OVERLAY_MARGIN;
                const faceY = RECORDING_CANVAS_HEIGHT - FACE_OVERLAY_HEIGHT - FACE_OVERLAY_MARGIN;

                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 4;
                ctx.strokeRect(faceX, faceY, FACE_OVERLAY_WIDTH, FACE_OVERLAY_HEIGHT);
                ctx.drawImage(webcamVideo, faceX, faceY, FACE_OVERLAY_WIDTH, FACE_OVERLAY_HEIGHT);
            }

            compositeFrameRef.current = requestAnimationFrame(drawFrame);
        };

        compositeFrameRef.current = requestAnimationFrame(drawFrame);
    }, []);

    const buildRecordStream = useCallback(() => {
        const screenStream = screenStreamRef.current || globalThis.examScreenStream || null;
        const webcamStream = webcamStreamRef.current || null;
        const isMobileLimitedMode = (() => {
            try {
                return JSON.parse(localStorage.getItem('exam_attempt') || '{}')?.device_type === 'mobile';
            } catch (e) {
                return false;
            }
        })();

        const hasScreenVideo = !!(screenStream && screenStream.getVideoTracks && screenStream.getVideoTracks().length > 0);
        const hasWebcamVideo = !!(webcamStream && webcamStream.getVideoTracks && webcamStream.getVideoTracks().length > 0);
        const hasWebcamAudio = !!(webcamStream && webcamStream.getAudioTracks && webcamStream.getAudioTracks().length > 0);

        if ((hasScreenVideo && hasWebcamVideo) || (isMobileLimitedMode && hasWebcamVideo)) {
            const screenTrack = screenStream.getVideoTracks()[0];
            const webcamTrack = webcamStream.getVideoTracks()[0];
            const webcamAudioTrack = hasWebcamAudio ? webcamStream.getAudioTracks()[0] : null;
            const compositeSignature = [
                `layout:${isMobileLimitedMode && !hasScreenVideo ? 'mobile_camera' : 'desktop_overlay'}`,
                `screen:${screenTrack?.id || 'none'}`,
                `webcam:${webcamTrack.id}`,
                `audio:${webcamAudioTrack?.id || 'none'}`
            ].join('|');

            if (compositeOutputStreamRef.current && compositeStreamSignatureRef.current === compositeSignature) {
                return compositeOutputStreamRef.current;
            }

            stopCompositeStream();

            const canvas = compositeCanvasRef.current || document.createElement('canvas');
            canvas.width = RECORDING_CANVAS_WIDTH;
            canvas.height = RECORDING_CANVAS_HEIGHT;
            compositeCanvasRef.current = canvas;

            const ctx = canvas.getContext('2d');
            if (!ctx) return null;

            const screenVideo = hasScreenVideo ? createHiddenVideo(screenStream) : null;
            const webcamVideo = createHiddenVideo(webcamStream);
            compositeVideosRef.current = { screen: screenVideo, webcam: webcamVideo };

            startCompositeRenderer(
                canvas,
                ctx,
                screenVideo,
                webcamVideo,
                isMobileLimitedMode && !hasScreenVideo ? 'mobile_camera' : 'desktop_overlay'
            );

            const canvasStream = canvas.captureStream(COMPOSITE_FRAME_RATE);
            const compositeStream = new MediaStream();
            const compositeVideoTrack = canvasStream.getVideoTracks()[0];
            if (compositeVideoTrack) compositeStream.addTrack(compositeVideoTrack);
            if (webcamAudioTrack) compositeStream.addTrack(webcamAudioTrack);

            compositeOutputStreamRef.current = compositeStream;
            compositeStreamSignatureRef.current = compositeSignature;
            return compositeStream;
        }

        stopCompositeStream();

        const recordStream = new MediaStream();

        if (hasScreenVideo) recordStream.addTrack(screenStream.getVideoTracks()[0]);
        else if (hasWebcamVideo) recordStream.addTrack(webcamStream.getVideoTracks()[0]);

        if (hasWebcamAudio) recordStream.addTrack(webcamStream.getAudioTracks()[0]);

        return recordStream.getTracks().length > 0 ? recordStream : null;
    }, [createHiddenVideo, startCompositeRenderer, stopCompositeStream]);

    const ensureRollingRecorderStarted = useCallback(() => {
        if (typeof MediaRecorder === 'undefined') return;

        const inputStream = buildRecordStream();
        if (!inputStream) return;

        const streamSignature = getStreamSignature(inputStream);
        const existingRecorder = rollingRecorderRef.current;

        if (existingRecorder && existingRecorder.state !== 'inactive' && rollingStreamSignatureRef.current === streamSignature) {
            return;
        }

        stopRollingRecorder();

        let recorder;
        try {
            recorder = new MediaRecorder(inputStream, {
                mimeType: 'video/webm;codecs=vp8,opus',
                videoBitsPerSecond: 256000,
            });
        } catch (e) {
            try {
                recorder = new MediaRecorder(inputStream);
            } catch (err) {
                return;
            }
        }

        rollingChunksRef.current = [];
        rollingChunkStartedAtRef.current = Date.now();
        rollingStreamSignatureRef.current = streamSignature;

        recorder.ondataavailable = (event) => {
            if (!event.data || event.data.size <= 0) return;

            const chunkEndedAt = Date.now();
            const chunkStartedAt = rollingChunkStartedAtRef.current || (chunkEndedAt - EVIDENCE_TIMESLICE_MS);
            rollingChunkStartedAtRef.current = chunkEndedAt;

            rollingChunksRef.current.push({
                blob: event.data,
                startedAt: chunkStartedAt,
                endedAt: chunkEndedAt,
            });

            const cutoff = chunkEndedAt - EVIDENCE_BUFFER_WINDOW_MS;
            rollingChunksRef.current = rollingChunksRef.current.filter((chunk) => chunk.endedAt >= cutoff);
        };

        recorder.onerror = () => {
            stopRollingRecorder();
        };

        try {
            recorder.start(EVIDENCE_TIMESLICE_MS);
            rollingRecorderRef.current = recorder;
        } catch (e) {
            stopRollingRecorder();
        }
    }, [buildRecordStream, getStreamSignature, stopRollingRecorder]);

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
        const screenStream = screenStreamRef.current || globalThis.examScreenStream || null;
        const webcamStream = webcamStreamRef.current || null;
        const hasScreenVideo = !!screenStream?.getVideoTracks?.()?.length;
        const hasWebcamVideo = !!webcamStream?.getVideoTracks?.()?.length;

        if (!hasScreenVideo && !hasWebcamVideo) {
            return;
        }

        ensureRollingRecorderStarted();
        if (!recordRTCRef.current) startRecording();
    }, [ensureRollingRecorderStarted, startRecording]);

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
            let settled = false;

            const finalize = (blob = null) => {
                if (settled) return;
                settled = true;

                try { recorder?.destroy?.(); } catch (e) { /* ignore */ }
                if (recordRTCRef.current === recorder) {
                    recordRTCRef.current = null;
                }
                stopRollingRecorder();
                stopCompositeStream();
                resolve(blob);
            };

            if (recorder && recorder.getState() !== 'destroyed') {
                const stopTimeout = window.setTimeout(() => {
                    console.warn("Stop recording timed out, continuing without waiting for recorder callback.");
                    finalize(recorder.getBlob ? recorder.getBlob() : null);
                }, 7000);

                try {
                    recorder.stopRecording(() => {
                        window.clearTimeout(stopTimeout);
                        const blob = recorder.getBlob ? recorder.getBlob() : null;
                        finalize(blob);
                    });
                } catch (e) {
                    window.clearTimeout(stopTimeout);
                    console.warn("Stop recording failed", e);
                    finalize(null);
                }
            } else {
                finalize(null);
            }
        });
    }, [stopRollingRecorder, stopCompositeStream]);

    const waitForPostbuffer = useCallback((targetEndedAt) => {
        return new Promise((resolve) => {
            const timeoutAt = Date.now() + (EVIDENCE_POSTBUFFER_SECONDS * 1000) + 2500;

            const check = () => {
                const latestChunkEnd = rollingChunksRef.current[rollingChunksRef.current.length - 1]?.endedAt || 0;
                if (latestChunkEnd >= targetEndedAt || Date.now() >= timeoutAt) {
                    resolve();
                    return;
                }
                setTimeout(check, 250);
            };

            check();
        });
    }, []);

    const recordClip = useCallback(async ({ reason = null } = {}) => {
        if (!reason) return null;
        if (clipInProgressRef.current) return null;
        const now = Date.now();
        if (now - lastClipAtRef.current < 90_000) return null;

        ensureRollingRecorderStarted();
        if (!rollingRecorderRef.current || rollingRecorderRef.current.state === 'inactive') return null;

        clipInProgressRef.current = true;
        lastClipAtRef.current = now;
        startTimeRef.current = now - (EVIDENCE_PREBUFFER_SECONDS * 1000);

        const targetStartedAt = now - (EVIDENCE_PREBUFFER_SECONDS * 1000);
        const targetEndedAt = now + (EVIDENCE_POSTBUFFER_SECONDS * 1000);

        try {
            await waitForPostbuffer(targetEndedAt);

            const selectedChunks = rollingChunksRef.current.filter(
                (chunk) => chunk.endedAt > targetStartedAt && chunk.startedAt < targetEndedAt
            );

            if (selectedChunks.length === 0) return null;

            return new Blob(selectedChunks.map((chunk) => chunk.blob), {
                type: selectedChunks[0].blob.type || 'video/webm'
            });
        } finally {
            clipInProgressRef.current = false;
        }
    }, [ensureRollingRecorderStarted, waitForPostbuffer]);

    const captureSnapshot = useCallback(async (violationMsg = null) => {
        const screenStream = screenStreamRef.current || globalThis.examScreenStream || null;
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');
        const webcamVideo = webcamRef.current?.video || null;
        const faceBase64 = webcamRef.current?.getScreenshot?.() || null;

        const drawWebcamFrame = async (targetCtx, x, y, width, height) => {
            if (webcamVideo && webcamVideo.readyState >= 2) {
                targetCtx.drawImage(webcamVideo, x, y, width, height);
                return true;
            }

            if (!faceBase64) {
                return false;
            }

            const faceImg = new Image();
            faceImg.src = faceBase64;
            await new Promise((resolve, reject) => {
                faceImg.onload = resolve;
                faceImg.onerror = reject;
            });
            targetCtx.drawImage(faceImg, x, y, width, height);
            return true;
        };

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
        } else if (await drawWebcamFrame(ctx, 0, 0, canvas.width, canvas.height)) {

            ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
            ctx.fillRect(24, canvas.height - 76, 360, 40);
            ctx.fillStyle = "#FFFFFF";
            ctx.font = "bold 20px Arial";
            ctx.fillText("MODE MOBILE - BUKTI KAMERA", 40, canvas.height - 48);
        } else {
            ctx.fillStyle = "#000000";
            ctx.fillRect(0, 0, 1280, 720);
            ctx.fillStyle = "#FFFFFF";
            ctx.font = "24px Arial";
            ctx.fillText("SCREEN SHARE TIDAK AKTIF", 450, 360);
        }

        if (webcamRef.current && screenStream) {
            const faceW = 320;
            const faceH = 240;
            const faceX = canvas.width - faceW - 20;
            const faceY = canvas.height - faceH - 20;
            const hasFaceFrame = await drawWebcamFrame(ctx, faceX, faceY, faceW, faceH);

            if (hasFaceFrame) {
                ctx.strokeStyle = "white";
                ctx.lineWidth = 4;
                ctx.strokeRect(faceX, faceY, faceW, faceH);
            }
        }

        if (violationMsg) {
            const bannerH = 64;
            const bannerW = 660;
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
            ctx.font = "700 14px Arial";
            ctx.textAlign = "center";
            ctx.fillText("SYSTEM WARNING", bannerX + 75, bannerY + (bannerH/2) + 5);

            ctx.font = "700 16px Arial";
            ctx.textAlign = "left";
            ctx.fillText(violationMsg, bannerX + 165, bannerY + (bannerH/2) + 6);
        }

        ctx.shadowBlur = 0;
        ctx.textAlign = "left";
        ctx.fillStyle = "rgba(0,0,0,0.85)";
        ctx.fillRect(0, 648, 1280, 72);

        ctx.fillStyle = "white";
        ctx.textBaseline = "top";

        const timestamp = new Date().toLocaleString('id-ID', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false
        });

        const header = `BUKTI PELANGGARAN | ${user?.name || 'Peserta'} | ${timestamp} WIB`;
        ctx.font = "600 13px Arial";
        ctx.fillText(header, 30, 660);

        const track = screenStream?.getVideoTracks?.()?.[0] || null;
        const settings = track?.getSettings?.() || {};
        const surface = settings.displaySurface ? String(settings.displaySurface).toUpperCase() : "UNKNOWN";
        const srcRes = settings.width && settings.height ? `${settings.width}x${settings.height}` : "UNKNOWN";
        const footer = `Surface: ${surface} | Source: ${srcRes}`;
        ctx.font = "500 12px Arial";
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.fillText(footer, 30, 682);

        return new File([await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))], "evidence.jpg", { type: "image/jpeg" });
    }, [user]);

    const uploadEvidence = useCallback(async (blob, reason = null, durationMs = null) => {
        if (!blob || !reason) return false;

        const duration = durationMs ?? (Date.now() - (startTimeRef.current || Date.now()));

        return new Promise((resolve) => {
            fixWebmDuration(blob, duration, async (fixedBlob) => {
                const formData = new FormData();
                formData.append('video', fixedBlob, 'evidence_dq.webm');
                formData.append('reason', reason);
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

    const recordAndUploadClip = useCallback(async ({ reason = null } = {}) => {
        const blob = await recordClip({ reason });
        if (!blob) return false;
        return uploadEvidence(blob, reason, EVIDENCE_TOTAL_SECONDS * 1000);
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
