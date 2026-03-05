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
        // 1. Berikan respon instan ke Dashboard agar UI loading
        broadcast(new EmailProgressUpdated([
            'total'   => 100,
            'current' => 1,
            'message' => "Memulai persiapan laporan...",
            'type'    => 'result'
        ]));

        // 2. Lempar tugas berat ke Job khusus laporan (GenerateSharedReportsJob)
        GenerateSharedReportsJob::dispatch();
    }
}
