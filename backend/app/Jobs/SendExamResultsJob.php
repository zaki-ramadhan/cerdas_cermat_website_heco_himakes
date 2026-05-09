<?php

namespace App\Jobs;

use App\Events\EmailProgressUpdated;
use App\Jobs\GenerateSharedReportsJob;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class SendExamResultsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $lockKey;
    protected string $mode;

    public function __construct(?string $lockKey = null, string $mode = 'remaining')
    {
        $this->lockKey = $lockKey;
        $this->mode = $mode;
    }

    public function handle(): void
    {
        try {
            broadcast(new EmailProgressUpdated([
                'total' => 0,
                'current' => 0,
                'processed' => 0,
                'sent' => 0,
                'failed' => 0,
                'is_finished' => false,
                'stage' => 'preparing',
                'message' => $this->mode === 'all'
                    ? 'Menyiapkan kirim ulang email hasil ujian...'
                    : 'Menyiapkan pengiriman email hasil ujian yang tersisa...',
                'type' => 'result',
                'mode' => $this->mode,
            ]));
        } catch (\Throwable $e) {
            Log::warning('Exam results progress broadcast failed', [
                'message' => $e->getMessage(),
            ]);
        }

        GenerateSharedReportsJob::dispatch($this->lockKey, $this->mode);
    }
}
