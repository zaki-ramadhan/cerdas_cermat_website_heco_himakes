<?php

namespace App\Console\Commands;

use App\Models\ExamAttempt;
use App\Models\ExamAnswer;
use App\Support\ResultDeliveryStatus;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CloseExpiredExams extends Command
{
    protected $signature = 'exams:close-expired';
    protected $description = 'Otomatis menutup ujian yang sudah melewati batas waktu ends_at';

    public function handle()
    {
        $expiredExams = ExamAttempt::where('status', 'in_progress')
            ->where('ends_at', '<', now())
            ->get();

        if ($expiredExams->isEmpty()) {
            $this->info('Tidak ada ujian yang kedaluwarsa.');
            return;
        }

        $this->info('Menutup ' . $expiredExams->count() . ' ujian...');

        foreach ($expiredExams as $attempt) {
            DB::transaction(function () use ($attempt) {
                $attempt->update([
                    'status' => 'forced_submitted',
                    'submitted_at' => $attempt->ends_at,
                    'result_delivery_status' => ResultDeliveryStatus::PENDING,
                    'result_sent_at' => null,
                    'result_delivery_error' => null,
                ]);

                $this->calculateScore($attempt);
            });
            $this->line("Ujian ID: {$attempt->id} (User: {$attempt->user->name}) telah ditutup.");
        }

        $this->info('Proses selesai.');
    }

    private function calculateScore($attempt)
    {
        $answers = ExamAnswer::where('exam_attempt_id', $attempt->id)
            ->with(['question.options' => function($q) {
                $q->where('is_correct', true);
            }])
            ->get();

        $totalScore = 0;
        foreach ($answers as $answer) {
            $correctOption = $answer->question->options->first();
            $isCorrect = $correctOption && $answer->option_id == $correctOption->id;
            
            if ($answer->is_correct !== $isCorrect) {
                $answer->update(['is_correct' => $isCorrect]);
            }

            if ($isCorrect) {
                $totalScore += $answer->question->points ?? 1;
            }
        }

        $attempt->update(['score' => $totalScore]);
    }
}
