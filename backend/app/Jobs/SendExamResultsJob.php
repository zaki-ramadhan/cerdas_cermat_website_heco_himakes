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

    public function __construct(?string $lockKey = null)
    {
        $this->lockKey = $lockKey;
    }

    public function handle(): void
    {
        try {
            broadcast(new EmailProgressUpdated([
                'total'   => 100,
                'current' => 1,
                'message' => "Memulai persiapan laporan...",
                'type'    => 'result'
            ]));
        } catch (\Throwable $e) {
            Log::warning('Exam results progress broadcast failed', [
                'message' => $e->getMessage(),
            ]);
        }

        GenerateSharedReportsJob::dispatch($this->lockKey);
    }
}
