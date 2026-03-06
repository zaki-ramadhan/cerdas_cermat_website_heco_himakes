<?php

namespace App\Jobs;

use App\Events\EmailProgressUpdated;
use App\Jobs\GenerateSharedReportsJob;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SendExamResultsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function handle(): void
    {
        broadcast(new EmailProgressUpdated([
            'total'   => 100,
            'current' => 1,
            'message' => "Memulai persiapan laporan...",
            'type'    => 'result'
        ]));

        GenerateSharedReportsJob::dispatch();
    }
}
