<?php

namespace App\Services;

use App\Models\ExamAttempt;
use App\Models\ExamAnswer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class ExamService
{
    public function forceSubmit(ExamAttempt $attempt)
    {
        $attempt->update([
            'submitted_at' => now(),
            'status' => 'forced_submitted'
        ]);
        $this->calculateScore($attempt);
    }

    public function calculateScore(ExamAttempt $attempt)
    {
        DB::transaction(function () use ($attempt) {
            $answers = ExamAnswer::where('exam_attempt_id', $attempt->id)
                ->with(['question.options' => fn($q) => $q->where('is_correct', true)])
                ->get();

            $earnedPoints = 0;
            foreach ($answers as $answer) {
                $correctOption = $answer->question->options->first();
                $isCorrect = $correctOption && $answer->option_id == $correctOption->id;

                if ($answer->is_correct !== $isCorrect) {
                    $answer->update(['is_correct' => $isCorrect]);
                }
                if ($isCorrect) $earnedPoints += $answer->question->points ?? 1;
            }

            $totalQuestions = Cache::remember('total_exam_questions', 3600, function() {
                return min(\App\Models\Question::count(), 60);
            });
            $finalScore = $totalQuestions > 0 ? ($earnedPoints / $totalQuestions) * 100 : 0;

            $attempt->update(['score' => round($finalScore, 1)]);
        });
    }

    public function updateHeartbeat(ExamAttempt $attempt, bool $isViolating)
    {
        if (now()->gt($attempt->ends_at)) {
            $this->forceSubmit($attempt);
            return 'expired';
        }

        $updateData = ['last_heartbeat_at' => now()];

        if ($isViolating) {
            if (!$attempt->violation_started_at) {
                $updateData['violation_started_at'] = now();
            } else {
                if (now()->diffInSeconds($attempt->violation_started_at) >= 12) {
                    $attempt->update(['status' => 'cheated', 'submitted_at' => now()]);
                    return 'disqualified';
                }
            }
        } else {
            $updateData['violation_started_at'] = null;
        }

        $attempt->update($updateData);
        return 'alive';
    }
}
