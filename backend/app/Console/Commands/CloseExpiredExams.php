<?php

namespace App\Console\Commands;

use App\Models\ExamAttempt;
use App\Services\ExamService;
use App\Support\ResultDeliveryStatus;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CloseExpiredExams extends Command
{
    protected $signature = 'exams:close-expired';
    protected $description = 'Otomatis menutup ujian yang sudah melewati batas waktu ends_at';

    public function handle(ExamService $examService)
    {
        $expiredExams = ExamAttempt::where('status', 'in_progress')
            ->where('ends_at', '<', now())
            ->with('user:id,name')
            ->get();

        if ($expiredExams->isEmpty()) {
            $this->info('Tidak ada ujian yang kedaluwarsa.');
            return;
        }

        $this->info('Menutup ' . $expiredExams->count() . ' ujian...');

        foreach ($expiredExams as $attempt) {
            DB::transaction(function () use ($attempt, $examService) {
                $attempt->update([
                    'status' => 'forced_submitted',
                    'submitted_at' => $attempt->ends_at,
                    ...$examService->pendingResultDeliveryState(),
                ]);

                $examService->calculateScore($attempt);
            });
            $this->line("Ujian ID: {$attempt->id} (User: {$attempt->user?->name}) telah ditutup.");
        }

        $this->info('Proses selesai.');
    }
}
