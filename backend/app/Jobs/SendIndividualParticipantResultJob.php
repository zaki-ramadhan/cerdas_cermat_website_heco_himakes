<?php

namespace App\Jobs;

use App\Mail\ExamResultMail;
use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use App\Support\ProctoringEventCatalog;
use App\Support\ProctoringMediaStorage;
use App\Support\ResultDeliveryStatus;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class SendIndividualParticipantResultJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $item;
    protected $certContent;
    protected $personalResultContent;
    protected $progressKey;
    protected $total;

    public $tries = 3;
    public $backoff = [60, 300, 900];

    public function __construct($item, $certContent, $personalResultContent, $progressKey = null, $total = null)
    {
        $this->item = $item;
        $this->certContent = $certContent;
        $this->personalResultContent = $personalResultContent;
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
                $media = ProctoringLog::where('exam_attempt_id', $this->item['id'])
                    ->whereNotNull('media_path')
                    ->whereNotIn('event_type', array_merge(
                        ProctoringEventCatalog::passiveListEvents(),
                        ProctoringEventCatalog::warningOnlyEvents()
                    ))
                    ->latest()
                    ->take(5)
                    ->get()
                    ->map(fn ($log) => [
                        'inline_base64' => $log->media_type === 'video' ? null : $this->encodeViolationMedia($log->media_path),
                        'type' => $log->event_type,
                        'media_type' => $log->media_type,
                        'time' => ($log->timestamp ?? $log->created_at)->format('H:i:s'),
                    ])
                    ->filter(fn ($item) => $item['media_type'] === 'video' || !empty($item['inline_base64']));
            }

            $this->item['violation_media_count'] = $media->count();

            if (!$this->personalResultContent && view()->exists('reports.exam_result')) {
                $this->personalResultContent = Pdf::loadView('reports.exam_result', [
                    'name' => $this->item['name'],
                    'score' => $this->item['score'],
                    'user_id' => $this->item['user_id'],
                    'date' => $this->item['date_cert'],
                    'status' => $this->item['status'],
                    'violation_details' => $this->item['violation_details'] ?? null,
                    'violation_media' => $media,
                ])->setPaper('a4', 'portrait')->output();
            }
        } catch (\Exception $e) {
            Log::error("Document Gen Failed for {$this->item['email']}: " . $e->getMessage());
        }

        Mail::to($this->item['email'])->send(new ExamResultMail(
            $this->item,
            $this->certContent,
            $this->personalResultContent
        ));

        if ($attempt) {
            $attempt->update([
                'result_delivery_status' => ResultDeliveryStatus::SENT,
                'result_sent_at' => now(),
                'result_delivery_error' => null,
            ]);
        }

        $this->updateProgress();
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
            'type' => 'result',
        ]));

        if ($current >= $this->total) {
            Cache::forget($this->progressKey);
        }
    }

    private function encodeViolationMedia(?string $path): ?string
    {
        $contents = ProctoringMediaStorage::read($path);

        return $contents ? base64_encode($contents) : null;
    }

    public function failed(Throwable $e): void
    {
        $attempt = ExamAttempt::find($this->item['id'] ?? null);

        if ($attempt) {
            $attempt->update([
                'result_delivery_status' => ResultDeliveryStatus::FAILED,
                'result_delivery_error' => mb_substr($e->getMessage(), 0, 1000),
            ]);
        }

        Log::error("Failed to send result email to {$this->item['email']}: " . $e->getMessage());
        $this->updateProgress();
    }
}
