import { useRef, useCallback, useEffect } from 'react';
import RecordRTC from 'recordrtc';
import fixWebmDuration from 'fix-webm-duration';
import api from '@/api/axios';

export const useMediaRecorder = (user) => {
    const recordRTCRef = useRef(null);
    const startTimeRef = useRef(null);
    const webcamRef = useRef(null);
    const screenStreamRef = useRef(null);

    useEffect(() => {
        return () => {
            if (recordRTCRef.current) {
                recordRTCRef.current.destroy();
                recordRTCRef.current = null;
            }
        };
    }, []);

    const setScreenStream = useCallback((stream) => {
        screenStreamRef.current = stream;
    }, []);

    const startRecording = useCallback((stream) => {
        if (!recordRTCRef.current) {
            startTimeRef.current = Date.now();

            const recorder = new RecordRTC(stream, {
                type: 'video',
                mimeType: 'video/webm;codecs=vp8,opus',
                bitsPerSecond: 128000,
                frameRate: 10,
                video: { width: 1280, height: 720 },
                canvas: { width: 1280, height: 720 }
            });

            recorder.startRecording();
            recordRTCRef.current = recorder;
        }
    }, []);

    const stopRecording = useCallback(async () => {
        return new Promise((resolve) => {
            if (recordRTCRef.current && recordRTCRef.current.getState() !== 'destroyed') {
                try {
                    recordRTCRef.current.stopRecording(() => {
                        const blob = recordRTCRef.current ? recordRTCRef.current.getBlob() : null;
                        resolve(blob);
                    });
                } catch (e) {
                    console.warn("Stop recording failed", e);
                    resolve(null);
                }
            } else {
                resolve(null);
            }
        });
    }, []);

    const captureSnapshot = useCallback(async (violationMsg = null) => {
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');

        if (screenStreamRef.current) {
            const video = document.createElement('video');
            video.srcObject = screenStreamRef.current;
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

        // 1. Draw "System Warning Banner" at the top (if violation occurs)
        if (violationMsg) {
            const bannerH = 60;
            const bannerW = 600;
            const bannerX = (canvas.width - bannerW) / 2;
            const bannerY = 40;

            // Shadow/Glow effect
            ctx.shadowColor = "rgba(0,0,0,0.5)";
            ctx.shadowBlur = 15;
            
            // Banner Background (Red Gradient-like)
            ctx.fillStyle = "#ef4444"; // Tailwind red-500
            ctx.beginPath();
            if (ctx.roundRect) {
                ctx.roundRect(bannerX, bannerY, bannerW, bannerH, 12);
            } else {
                ctx.rect(bannerX, bannerY, bannerW, bannerH);
            }
            ctx.fill();

            // Icon/Prefix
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

            // The actual message
            ctx.font = "bold 16px sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(violationMsg.toUpperCase(), bannerX + 165, bannerY + (bannerH/2) + 6);
        }

        // 2. Draw Bottom Watermark (Watermark Overlay)
        ctx.shadowBlur = 0;
        ctx.textAlign = "left";
        ctx.fillStyle = "rgba(0,0,0,0.85)";
        ctx.fillRect(0, 660, 1280, 60);
        
        ctx.fillStyle = "white";
        ctx.font = "bold 18px monospace";
        ctx.textBaseline = "middle";
        
        const timestamp = new Date().toLocaleString('id-ID', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false
        });
        
        const text = `BUKTI PELANGGARAN | ${user?.name || 'Peserta'} | ${timestamp} WIB`;
        ctx.fillText(text, 30, 690);

        return new File([await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))], "evidence.jpg", { type: "image/jpeg" });
    }, [user]);

    const uploadEvidence = useCallback(async (blob) => {
        if (!blob) return false;

        const duration = Date.now() - (startTimeRef.current || Date.now());

        return new Promise((resolve) => {
            fixWebmDuration(blob, duration, async (fixedBlob) => {
                const formData = new FormData();
                formData.append('video', fixedBlob, 'evidence_dq.webm');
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
        startRecording,
        stopRecording,
        captureSnapshot,
        uploadEvidence,
        downloadRecording
    };
};
