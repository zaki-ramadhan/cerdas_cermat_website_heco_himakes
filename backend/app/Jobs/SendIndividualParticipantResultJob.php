<?php

namespace App\Jobs;

use App\Mail\ExamResultMail;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Cache;

class SendIndividualParticipantResultJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $item;
    protected $certContent;
    protected $personalResultContent;
    protected $pdfPath;
    protected $excelPath;
    protected $progressKey;
    protected $total;

    public function __construct($item, $certContent, $personalResultContent, $pdfPath, $excelPath, $progressKey = null, $total = null)
    {
        $this->item = $item;
        $this->certContent = $certContent;
        $this->personalResultContent = $personalResultContent;
        $this->pdfPath = $pdfPath;
        $this->excelPath = $excelPath;
        $this->progressKey = $progressKey;
        $this->total = $total;
    }

    public function handle(): void
    {
        if ($this->item['status'] !== 'cheated') {
            try {
                if (!$this->certContent && view()->exists('reports.certificate')) {
                    $this->certContent = Pdf::loadView('reports.certificate', ['data' => $this->item])
                        ->setPaper('a4', 'landscape')
                        ->output();
                }

                if (!$this->personalResultContent && view()->exists('reports.exam_result')) {
                    $media = [];
                    if ($this->item['status'] === 'cheated') {
                        $media = \App\Models\ProctoringLog::where('exam_attempt_id', $this->item['id'])
                            ->whereNotNull('media_path')
                            ->where('event_type', '!=', 'periodic_snapshot')
                            ->latest()
                            ->take(3)
                            ->get()
                            ->map(fn($log) => [
                                'url' => public_path('storage/' . $log->media_path),
                                'type' => $log->event_type,
                                'time' => $log->timestamp->format('H:i:s')
                            ]);
                    }

                    $this->personalResultContent = Pdf::loadView('reports.exam_result', [
                        'name' => $this->item['name'],
                        'score' => $this->item['score'],
                        'user_id' => $this->item['user_id'],
                        'date' => $this->item['date_cert'],
                        'status' => $this->item['status'],
                        'violation_details' => $this->item['violation_details'] ?? null,
                        'violation_media' => $media
                    ])->setPaper('a4', 'portrait')->output();
                }
            } catch (\Exception $e) {
                Log::error("Document Gen Failed for {$this->item['email']}: " . $e->getMessage());
            }
        }

        $sharedPdf = null;
        $sharedExcel = null;
        try {
            if ($this->pdfPath && Storage::disk('public')->exists($this->pdfPath)) {
                $sharedPdf = Storage::disk('public')->get($this->pdfPath);
            }
            if ($this->excelPath && Storage::disk('public')->exists($this->excelPath)) {
                $sharedExcel = Storage::disk('public')->get($this->excelPath);
            }
        } catch (\Exception $e) {
            Log::error("Failed to read shared reports: " . $e->getMessage());
        }

        Mail::to($this->item['email'])->send(new ExamResultMail(
            $this->item,
            $this->certContent,
            $this->personalResultContent,
            $sharedPdf,
            $sharedExcel
        ));

        if ($this->progressKey && $this->total) {
            $current = Cache::increment($this->progressKey);

            broadcast(new \App\Events\EmailProgressUpdated([
                'total' => $this->total,
                'current' => $current,
                'message' => "Mengirim email hasil ujian... ($current/{$this->total})",
                'type' => 'result'
            ]));

            if ($current >= $this->total) {
                Storage::disk('public')->delete([$this->pdfPath, $this->excelPath]);
                Cache::forget($this->progressKey);
            }
        }
    }
}
