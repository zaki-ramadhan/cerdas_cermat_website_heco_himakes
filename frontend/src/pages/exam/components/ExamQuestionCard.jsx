import React from "react";
import { Loader2, Inbox, Flag, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Card, Button } from "@/components/ui";
import { cn } from "@/utils/utils";
import { QuestionRenderer, OptionRenderer } from "./Renderers";

const ExamQuestionCard = ({
    currentQuestion, currentIdx, totalQuestions,
    fetchingQuestion, answers, flagged, isSavingAnswer,
    onOptionSelect, onToggleFlag, onPrev, onNext, onFinish
}) => {
    return (
        <Card className="min-w-0 flex-1 flex flex-col min-h-[500px] overflow-hidden border-zinc-100 shadow-sm">
            <div className="border-b border-zinc-50 px-8 py-6 flex justify-between items-center bg-zinc-50/30 rounded-t-xl">
                <span className="text-sm font-semibold text-zinc-500 uppercase">{currentQuestion?.category?.name || 'UMUM'}</span>
                <span className="text-sm font-medium text-zinc-400">Soal {currentIdx + 1} / {totalQuestions}</span>
            </div>
            <div className="min-w-0 p-8 flex-1 overflow-y-auto overflow-x-hidden bg-white relative">
                {fetchingQuestion && (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-30 flex flex-col items-center justify-center gap-3">
                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                        <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Memuat soal...</span>
                    </div>
                )}
                {currentQuestion ? (
                    <>
                        <div className="prose max-w-none mb-8 min-w-0 overflow-x-hidden">
                            <QuestionRenderer htmlContent={currentQuestion.question_text} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl min-w-0">
                            {currentQuestion.options.map((opt, idx) => {
                                const isSelected = answers[currentQuestion.id] === opt.id;
                                return (
                                    <div
                                        key={opt.id}
                                        onClick={() => onOptionSelect(currentQuestion.id, opt.id)}
                                        className={cn(
                                            "group p-4 rounded-xl border transition-all cursor-pointer",
                                            isSelected ? "border-blue-600 bg-blue-50" : "border-zinc-100 bg-white hover:border-zinc-200 hover:bg-zinc-50"
                                        )}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={cn(
                                                "w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 font-bold",
                                                isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-zinc-200 text-zinc-400",
                                                isSavingAnswer && isSelected && "animate-pulse"
                                            )}>{String.fromCharCode(65 + idx)}</div>
                                            <div className="min-w-0 flex-1">
                                                <OptionRenderer htmlContent={opt.option_text} isSelected={isSelected} />
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-zinc-400 gap-3 min-h-[300px]">
                        <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mb-2">
                            <Inbox className="w-8 h-8 text-zinc-300" />
                        </div>
                        <h3 className="text-lg font-semibold text-zinc-600">Belum Ada Soal</h3>
                        <p className="text-sm max-w-[250px] text-center text-zinc-500">
                            Halaman ini masih kosong. Admin mungkin belum mengunggah paket soal untuk sesi ini.
                        </p>
                    </div>
                )}
            </div>
            <div className="p-6 border-t border-zinc-100 bg-zinc-50/30 rounded-b-xl grid grid-cols-3 items-center">
                <div className="flex justify-start">
                    <Button variant="secondary" className="hidden sm:inline-flex min-w-[120px] border-zinc-200 cursor-pointer active:scale-95" onClick={onPrev} disabled={currentIdx === 0}>Sebelumnya</Button>
                    <Button
                        variant="secondary"
                        className="sm:hidden w-11 h-11 p-0 border-zinc-200 rounded-2xl cursor-pointer active:scale-95"
                        onClick={onPrev}
                        disabled={currentIdx === 0}
                        title="Soal sebelumnya"
                    >
                        <ChevronsLeft className="w-5 h-5" />
                    </Button>
                </div>
                <div className="flex justify-center">
                    <Button variant="secondary" onClick={onToggleFlag} className={cn("font-bold gap-2 min-w-[44px] sm:min-w-[140px] px-3 sm:px-4 shadow-sm cursor-pointer active:scale-95", flagged[currentQuestion?.id] ? "bg-amber-400 enabled:hover:bg-amber-500 text-white border-amber-400" : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50")}>
                        <Flag className={cn("w-4 h-4", flagged[currentQuestion?.id] ? "fill-current" : "")} />{flagged[currentQuestion?.id] ? "Hapus Ragu" : "Ragu-Ragu"}
                    </Button>
                </div>
                <div className="flex justify-end">
                    {currentIdx === totalQuestions - 1 ?
                        <Button variant="blue" className="px-8 min-w-[120px] shadow-lg shadow-blue-600/20 cursor-pointer active:scale-95" onClick={onFinish}>Selesai Ujian</Button> :
                        <>
                            <Button className="hidden sm:inline-flex bg-zinc-800 hover:bg-zinc-900 text-white min-w-[120px] shadow-md cursor-pointer active:scale-95" onClick={onNext}>Selanjutnya</Button>
                            <Button
                                className="sm:hidden w-11 h-11 p-0 rounded-2xl bg-zinc-800 hover:bg-zinc-900 text-white shadow-md cursor-pointer active:scale-95"
                                onClick={onNext}
                                title="Soal selanjutnya"
                            >
                                <ChevronsRight className="w-5 h-5" />
                            </Button>
                        </>
                    }
                </div>
            </div>
        </Card>
    );
};

export default ExamQuestionCard;
