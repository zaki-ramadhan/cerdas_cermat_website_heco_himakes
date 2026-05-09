<?php

namespace App\Jobs;

use App\Mail\ExamResultMail;
use App\Models\ExamAttempt;
use App\Support\ParticipantEmailEligibility;
use App\Support\ResultDeliveryStatus;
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
    protected $progressKey;
    protected $total;

    public $tries = 3;
    public $backoff = [60, 300, 900];

    public function __construct($item, $certContent, $personalResultContent, $progressKey = null, $total = null)
    {
        $this->item = $item;
        $this->progressKey = $progressKey;
        $this->total = $total;
    }

    public function handle(): void
    {
        $attempt = ExamAttempt::find($this->item['id']);
        $assessment = ParticipantEmailEligibility::assess($this->item['email'] ?? null, true);

        if (!$assessment['deliverable']) {
            if ($attempt) {
                $attempt->update([
                    'result_delivery_status' => ResultDeliveryStatus::FAILED,
                    'result_delivery_error' => $assessment['reason'],
                ]);
            }

            Log::warning('Skipping result email because participant email is not deliverable.', [
                'attempt_id' => $this->item['id'] ?? null,
                'email' => $this->item['email'] ?? null,
                'reason' => $assessment['reason'],
            ]);
            $this->updateProgress(false);
            return;
        }

        $this->item['violation_media_count'] = $attempt
            ? (int) $attempt->proctoringLogs()->whereNotNull('media_type')->count()
            : (int) ($this->item['violation_media_count'] ?? 0);

        Mail::to($this->item['email'])->send(new ExamResultMail($this->item));

        if ($attempt) {
            $attempt->update([
                'result_delivery_status' => ResultDeliveryStatus::SENT,
                'result_sent_at' => now(),
                'result_delivery_error' => null,
            ]);
        }

        $this->updateProgress(true);
    }

    private function updateProgress(bool $wasSent = false): void
    {
        if (!$this->progressKey || !$this->total) {
            return;
        }

        $processedKey = "{$this->progressKey}:processed";
        $sentKey = "{$this->progressKey}:sent";
        $failedKey = "{$this->progressKey}:failed";

        $current = Cache::increment($processedKey);
        $wasSent ? Cache::increment($sentKey) : Cache::increment($failedKey);

        $sent = (int) Cache::get($sentKey, 0);
        $failed = (int) Cache::get($failedKey, 0);
        $isFinished = $current >= $this->total;
        $message = $isFinished
            ? ($failed > 0
                ? "Batch email hasil selesai diproses: {$sent} diteruskan ke server email, {$failed} gagal."
                : "Batch email hasil selesai diproses. {$sent} email diteruskan ke server email.")
            : "Memproses email hasil... ({$current}/{$this->total})";

        try {
            broadcast(new \App\Events\EmailProgressUpdated([
                'total' => $this->total,
                'current' => $current,
                'processed' => $current,
                'sent' => $sent,
                'failed' => $failed,
                'is_finished' => $isFinished,
                'stage' => $isFinished ? 'finished' : 'processing',
                'message' => $message,
                'type' => 'result',
            ]));
        } catch (\Throwable $e) {
            Log::warning('Individual result progress broadcast failed', [
                'message' => $e->getMessage(),
                'attempt_id' => $this->item['id'] ?? null,
            ]);
        }

        if ($isFinished) {
            Cache::forget($processedKey);
            Cache::forget($sentKey);
            Cache::forget($failedKey);
        }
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
        $this->updateProgress(false);
    }
}
