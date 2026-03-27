import React from "react";
import Webcam from 'react-webcam';
import { Card } from "@/components/ui";
import { CameraOff } from "lucide-react";
import { cn } from "@/utils/utils";

const ExamProctoringCard = ({ webcamRef, startRecording, user, isSimulation }) => {
    return (
        <Card className="overflow-hidden border-zinc-100 shadow-sm">
            <div className="bg-zinc-800 aspect-video relative flex items-center justify-center">
                <Webcam
                    audio={!isSimulation}
                    ref={webcamRef}
                    mirrored={true}
                    onUserMedia={!isSimulation ? startRecording : undefined}
                    className="w-full h-full object-cover opacity-90"
                    screenshotFormat="image/jpeg"
                    videoConstraints={{
                        width: 480,
                        height: 360,
                        frameRate: 15,
                        facingMode: "user"
                    }}
                />

                {!isSimulation ? (
                    <div className="absolute top-2 left-2 flex items-center gap-1 bg-red-600/90 text-white text-[10px] px-2 py-0.5 rounded-md uppercase font-bold animate-pulse">
                        <div className="w-1.5 h-1.5 bg-white rounded-full" /> AKTIF + AUDIO
                    </div>
                ) : (
                    <div className="absolute top-2 left-2 flex items-center gap-1 bg-red-500/90 text-white text-[10px] px-2 py-0.5 rounded-md uppercase font-bold">
                        <div className="w-1.5 h-1.5 bg-white rounded-full" /> KAMERA AKTIF (PREVIEW)
                    </div>
                )}
            </div>
            <div className="p-3 bg-white flex flex-col items-center gap-0.5 border-t border-zinc-50">
                <span className="text-sm font-semibold text-zinc-700 truncate w-full text-center">{user?.name}</span>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <div className={cn("w-1.5 h-1.5 rounded-full animate-pulse", isSimulation ? "bg-red-400" : "bg-green-500")} />
                    Peserta {isSimulation ? 'Simulasi' : 'Aktif'}
                </span>
            </div>
        </Card>
    );
};

export default ExamProctoringCard;
