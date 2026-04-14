<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\ExamAttempt;
use Illuminate\Support\Facades\DB;

class SyncViolationStatus extends Command
{
    protected $signature = 'sync:violations';
    protected $description = 'Sync has_violation column for existing exam attempts';

    public function handle()
    {
        $this->info('Starting sync...');

        $attempts = ExamAttempt::where('has_violation', false)->get();
        $count = 0;

        foreach ($attempts as $attempt) {
            $hasViolation = DB::table('proctoring_logs')
                ->where('exam_attempt_id', $attempt->id)
                ->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start', 'full_recording_evidence', 'low_light'])
                ->exists();

            if ($hasViolation) {
                $attempt->update(['has_violation' => true]);
                $count++;
            }
        }

        $this->info("Sync completed! Updated {$count} attempts.");
    }
}
