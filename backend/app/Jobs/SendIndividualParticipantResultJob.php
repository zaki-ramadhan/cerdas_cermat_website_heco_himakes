<?php

namespace App\Jobs;

use App\Mail\ExamResultMail;
use App\Models\ExamAttempt;
use App\Support\ResultDeliveryStatus;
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
use App\Support\ProctoringEventCatalog;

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

    public $tries = 1;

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
        $attempt = ExamAttempt::find($this->item['id']);

        try {
            if ($this->item['status'] !== 'cheated' && !$this->certContent && view()->exists('reports.certificate')) {
                $this->certContent = Pdf::loadView('reports.certificate', ['data' => $this->item])
                    ->setPaper('a4', 'landscape')
                    ->output();
            }

            $media = collect();
            $hasViolations = !empty($this->item['violations']) || !empty($this->item['violation_details']);
            if ($hasViolations && view()->exists('reports.exam_result')) {
                $media = \App\Models\ProctoringLog::where('exam_attempt_id', $this->item['id'])
                    ->whereNotNull('media_path')
                    ->whereNotIn('event_type', array_merge(
                        ProctoringEventCatalog::passiveListEvents(),
                        ProctoringEventCatalog::warningOnlyEvents()
                    ))
                    ->latest()
                    ->take(5)
                    ->get()
                    ->map(fn($log) => [
                        'local_path' => public_path('storage/' . $log->media_path),
                        'public_url' => config('app.url') . \Illuminate\Support\Facades\Storage::url($log->media_path),
                        'type' => $log->event_type,
                        'media_type' => $log->media_type,
                        'time' => ($log->timestamp ?? $log->created_at)->format('H:i:s')
                    ]);
            }

            $this->item['violation_media_links'] = $media->map(fn($m) => [
                'url' => $m['public_url'],
                'type' => $m['type'],
                'media_type' => $m['media_type'],
                'time' => $m['time'],
            ])->values()->all();

            if (!$this->personalResultContent && view()->exists('reports.exam_result')) {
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

        try {
            Mail::to($this->item['email'])->send(new ExamResultMail(
                $this->item,
                $this->certContent,
                $this->personalResultContent,
                $sharedPdf,
                $sharedExcel
            ));

            if ($attempt) {
                $attempt->update([
                    'result_delivery_status' => ResultDeliveryStatus::SENT,
                    'result_sent_at' => now(),
                    'result_delivery_error' => null,
                ]);
            }
        } catch (\Throwable $e) {
            if ($attempt) {
                $attempt->update([
                    'result_delivery_status' => ResultDeliveryStatus::FAILED,
                    'result_delivery_error' => mb_substr($e->getMessage(), 0, 1000),
                ]);
            }

            Log::error("Failed to send result email to {$this->item['email']}: " . $e->getMessage());
        } finally {
            $this->updateProgress();
        }
    }

    private function updateProgress(): void
    {
        if (!$this->progressKey || !$this->total) {
            return;
        }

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
