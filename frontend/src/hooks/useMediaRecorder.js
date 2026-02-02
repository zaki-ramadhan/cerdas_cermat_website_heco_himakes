import { useRef, useCallback, useEffect } from 'react';
import RecordRTC from 'recordrtc';
import fixWebmDuration from 'fix-webm-duration';
import api from '@/api/axios';

export const useMediaRecorder = (user) => {
    const recordRTCRef = useRef(null);
    const startTimeRef = useRef(null);
    const webcamRef = useRef(null); // Reference to Webcam component

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (recordRTCRef.current) {
                recordRTCRef.current.destroy();
                recordRTCRef.current = null;
            }
        };
    }, []);

    const startRecording = useCallback((stream) => {
        if (!recordRTCRef.current) {
            startTimeRef.current = Date.now();
            
            const recorder = new RecordRTC(stream, {
                type: 'video',
                mimeType: 'video/webm;codecs=vp8',
                bitsPerSecond: 300000, // 300 kbps
                frameRate: 15,
                video: { width: 480, height: 360 },
                canvas: { width: 480, height: 360 }
            });
            
            recorder.startRecording();
            recordRTCRef.current = recorder;
        }
    }, []);

    const stopRecording = useCallback(async () => {
        return new Promise((resolve) => {
            if (recordRTCRef.current) {
                recordRTCRef.current.stopRecording(() => {
                    const blob = recordRTCRef.current.getBlob();
                    resolve(blob);
                });
            } else {
                resolve(null);
            }
        });
    }, []);

    const captureSnapshot = useCallback(async () => {
        if (webcamRef.current) {
            const imageSrc = webcamRef.current.getScreenshot();
            if (imageSrc) {
                try {
                    const blob = await (await fetch(imageSrc)).blob();
                    return new File([blob], "evidence.jpg", { type: "image/jpeg" });
                } catch (e) {
                    console.error("Failed to create snapshot blob", e);
                }
            }
        }
        return null;
    }, []);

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
                const fileName = `HECO_EXAM_RECORDING_${userName}_${dateStr}_${timeStr}.webm`;
                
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
        startRecording,
        stopRecording,
        captureSnapshot,
        uploadEvidence,
        downloadRecording
    };
};
