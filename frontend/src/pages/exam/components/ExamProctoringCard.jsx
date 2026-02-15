import React from "react";
import Webcam from 'react-webcam';
import { Card } from "@/components/ui";

const ExamProctoringCard = ({ webcamRef, startRecording, user }) => {
    return (
        <Card className="overflow-hidden border-zinc-100 shadow-sm">
            <div className="bg-zinc-800 aspect-video relative flex items-center justify-center">
                <Webcam 
                    audio={true} 
                    ref={webcamRef} 
                    mirrored={true} 
                    onUserMedia={startRecording} 
                    className="w-full h-full object-cover opacity-90" 
                    screenshotFormat="image/jpeg"
                    videoConstraints={{
                        width: 480,
                        height: 360,
                        frameRate: 15,
                        facingMode: "user"
                    }}
                />
                <div className="absolute top-2 left-2 flex items-center gap-1 bg-red-600/90 text-white text-[10px] px-2 py-0.5 rounded-md uppercase font-bold animate-pulse">
                    <div className="w-1.5 h-1.5 bg-white rounded-full" /> AKTIF + AUDIO
                </div>
            </div>
            <div className="p-3 bg-white flex flex-col items-center gap-0.5 border-t border-zinc-50">
                <span className="text-sm font-normal text-zinc-700 truncate w-full text-center">{user?.name}</span>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" /> Peserta Aktif
                </span>
            </div>
        </Card>
    );
};

export default ExamProctoringCard;
