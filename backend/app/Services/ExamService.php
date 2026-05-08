<?php

namespace App\Services;

use App\Jobs\SendParticipantNoticeJob;
use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use App\Support\ParticipantNoticeBuilder;
use App\Support\ProctoringEventCatalog;
use App\Support\ResultDeliveryStatus;
use App\Support\ViolationPenaltySettings;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use App\Models\AccessCode;

class ExamService
{
    private const LEGACY_COMPLETED_ATTEMPT_STATUSES = ['disqualified'];

    public function pendingResultDeliveryState(): array
    {
        return [
            'result_delivery_status' => ResultDeliveryStatus::PENDING,
            'result_sent_at' => null,
            'result_delivery_error' => null,
        ];
    }

    /**
     * Get exam access status and reason (for user-facing messages).
     *
     * @return array{active:bool, reason:?string, message:?string}
     */
    public function getExamAccessStatus(): array
    {
        if ($this->isMaintenanceMode()) {
            return [
                'active' => false,
                'reason' => 'maintenance',
                'message' => 'Sistem sedang dalam proses pemeliharaan. Harap tunggu beberapa saat.',
            ];
        }

        $isEnabled = (bool) \App\Models\Setting::getValue('is_exam_active', true);
        if (!$isEnabled) {
            return [
                'active' => false,
                'reason' => 'manual_closed',
                'message' => 'Akses pengerjaan ujian sedang ditutup sementara oleh panitia.',
            ];
        }

        $windows = \App\Models\Setting::getValue('exam_time_windows', []);
        if (!is_array($windows) || empty($windows)) {
            return ['active' => true, 'reason' => null, 'message' => null];
        }

        $now = Carbon::now('Asia/Jakarta');
        $validWindows = 0;

        foreach ($windows as $w) {
            if (!is_array($w)) continue;
            $start = $w['start_at'] ?? null;
            $end = $w['end_at'] ?? null;
            if (!$start || !$end) continue;

            try {
                $startAt = Carbon::parse($start, 'Asia/Jakarta');
                $endAt = Carbon::parse($end, 'Asia/Jakarta');
            } catch (\Exception $e) {
                continue;
            }

            if ($endAt->lte($startAt)) continue;

            $validWindows++;
            if ($now->betweenIncluded($startAt, $endAt)) {
                return ['active' => true, 'reason' => null, 'message' => null];
            }
        }

        if ($validWindows === 0) {
            return ['active' => true, 'reason' => null, 'message' => null];
        }

        return [
            'active' => false,
            'reason' => 'outside_schedule',
            'message' => 'Ujian sedang di luar jadwal sesi yang ditentukan panitia.',
        ];
    }

    public function resolveCurrentExamWindowEnd(?Carbon $now = null): ?Carbon
    {
        $windows = \App\Models\Setting::getValue('exam_time_windows', []);
        if (!is_array($windows) || empty($windows)) {
            return null;
        }

        $now ??= Carbon::now('Asia/Jakarta');

        foreach ($windows as $window) {
            if (!is_array($window)) {
                continue;
            }

            $start = $window['start_at'] ?? null;
            $end = $window['end_at'] ?? null;
            if (!$start || !$end) {
                continue;
            }

            try {
                $startAt = Carbon::parse($start, 'Asia/Jakarta');
                $endAt = Carbon::parse($end, 'Asia/Jakarta');
            } catch (\Exception $e) {
                continue;
            }

            if ($endAt->lte($startAt)) {
                continue;
            }

            if ($now->betweenIncluded($startAt, $endAt)) {
                return $endAt;
            }
        }

        return null;
    }

    public function resolveAttemptEndsAt(AccessCode $accessCode, ?Carbon $startedAt = null): Carbon
    {
        $startedAt ??= now();
        $startedAt = $startedAt->copy();

        $candidates = [
            $startedAt->copy()->addMinutes((int) ($accessCode->duration ?? 60)),
        ];

        if ($accessCode->expires_at) {
            $candidates[] = $accessCode->expires_at->copy();
        }

        $windowEnd = $this->resolveCurrentExamWindowEnd($startedAt->copy()->timezone('Asia/Jakarta'));
        if ($windowEnd) {
            $candidates[] = $windowEnd->copy()->timezone($startedAt->timezone);
        }

        $endsAt = collect($candidates)
            ->sortBy(fn (Carbon $value) => $value->getTimestamp())
            ->first()
            ?->copy() ?? $startedAt->copy();

        return $endsAt->lte($startedAt) ? $startedAt->copy() : $endsAt;
    }

    public function resolveEffectiveDurationMinutes(AccessCode $accessCode, ?Carbon $startedAt = null): int
    {
        $startedAt ??= now();
        $startedAt = $startedAt->copy();
        $endsAt = $this->resolveAttemptEndsAt($accessCode, $startedAt);
        $remainingSeconds = max(0, $startedAt->diffInSeconds($endsAt, false));

        return max(1, (int) ceil($remainingSeconds / 60));
    }
    public function calculateScore(ExamAttempt $attempt)
    {
        $answers = $attempt->answers()->with('option:id,is_correct')->get();

        $correctCount = 0;
        foreach ($answers as $answer) {
            $isCorrect = $answer->option ? (bool) $answer->option->is_correct : false;

            if ($answer->is_correct !== $isCorrect) {
                $answer->update(['is_correct' => $isCorrect]);
            }

            if ($isCorrect) $correctCount++;
        }

        $totalQuestions = is_array($attempt->question_order) ? count($attempt->question_order) : 60;
        $rawScore = $totalQuestions > 0 ? ($correctCount / $totalQuestions) * 100 : 0;
        $penaltySettings = ViolationPenaltySettings::resolve($attempt->violation_penalties_snapshot);
        $penaltyPoints = ViolationPenaltySettings::totalForEvents(
            $attempt->proctoringLogs()->pluck('event_type'),
            $penaltySettings
        );
        $isDisqualified = in_array($attempt->status, ['cheated', 'disqualified'], true);
        $finalScore = $isDisqualified
            ? 0
            : max(0, $rawScore - $penaltyPoints);
        $finalScore = round($finalScore, 2);

        $attempt->update([
            'score' => $finalScore,
            'raw_score' => round($rawScore, 2),
            'penalty_points' => round($penaltyPoints, 2),
            'violation_penalties_snapshot' => $penaltySettings,
        ]);

        return $finalScore;
    }

    public function recalculateCompletedAttemptScores(?array $penaltySettings = null): int
    {
        $resolvedSettings = ViolationPenaltySettings::resolve($penaltySettings);
        $updatedCount = 0;
        $completedStatuses = array_values(array_unique(array_merge(
            ProctoringEventCatalog::completedAttemptStatuses(),
            self::LEGACY_COMPLETED_ATTEMPT_STATUSES,
        )));

        ExamAttempt::withoutEvents(function () use ($resolvedSettings, $completedStatuses, &$updatedCount) {
            ExamAttempt::query()
                ->whereIn('status', $completedStatuses)
                ->chunkById(100, function (EloquentCollection $attempts) use ($resolvedSettings, &$updatedCount) {
                    foreach ($attempts as $attempt) {
                        $attempt->violation_penalties_snapshot = $resolvedSettings;
                        $this->calculateScore($attempt);
                        $updatedCount++;
                    }
                });
        });

        return $updatedCount;
    }

    public function getLeaderboardData()
    {
        $attempts = ExamAttempt::with(['user:id,name,email', 'answers:id,exam_attempt_id,is_correct'])
            ->whereHas('user', fn($q) => $q->where('role', 'user'))
            ->whereIn('status', ProctoringEventCatalog::completedAttemptStatuses())
            ->get();

        if ($attempts->isEmpty()) return collect();

        $violations = ProctoringLog::whereIn('exam_attempt_id', $attempts->pluck('id'))
            ->whereNotIn('event_type', ProctoringEventCatalog::excludedFromViolationCount())
            ->select('exam_attempt_id', 'event_type')
            ->get()
            ->groupBy('exam_attempt_id');

        $mapped = $attempts->map(function($att) use ($violations) {
            $correct = $att->answers->where('is_correct', true)->count();
            $total = is_array($att->question_order) ? count($att->question_order) : 60;

            $attViolations = $violations[$att->id] ?? collect();
            $violationCount = $attViolations->count();

            $translations = ProctoringEventCatalog::friendlyLabels();

            $violationDetails = $attViolations->pluck('event_type')
                ->unique()
                ->map(fn($type) => $translations[$type] ?? str_replace('_', ' ', $type))
                ->implode(', ');

            return [
                'id' => $att->id,
                'user_id' => $att->user_id,
                'name' => $att->user->name,
                'email' => $att->user->email,
                'email_masked' => $att->user->masked_email,
                'score' => (float) $att->score,
                'correct' => $correct,
                'total' => $total,
                'wrong' => $total - $correct,
                'duration' => $att->started_at && $att->submitted_at ? round($att->started_at->diffInSeconds($att->submitted_at) / 60, 1) : 0,
                'violations' => $violationCount,
                'violation_details' => $violationDetails,
                'status' => $att->status,
                'result_delivery_status' => $att->result_delivery_status ?: ResultDeliveryStatus::PENDING,
                'result_sent_at' => $att->result_sent_at,
                'start' => $att->started_at ? $att->started_at->format('H:i:s') : '-',
                'end' => $att->submitted_at ? $att->submitted_at->format('H:i:s') : '-',
                'started_at' => $att->started_at ? $att->started_at->format('H:i:s') : '-',
                'submitted_at' => $att->submitted_at ? $att->submitted_at->format('H:i:s') : '-',
                'submitted_at_raw' => $att->submitted_at,
                'date_cert' => $att->submitted_at ? $att->submitted_at->format('d F Y') : now()->format('d F Y')
            ];
        });

        $ranked = $mapped->where('status', '!=', 'cheated')
            ->sort(function($a, $b) {
                if ($a['score'] !== $b['score']) return $b['score'] <=> $a['score'];
                return $a['submitted_at_raw'] <=> $b['submitted_at_raw'];
            })
            ->values();

        return $mapped->map(function($item) use ($ranked) {
            $rank = null;
            if ($item['status'] !== 'cheated') {
                $rank = $ranked->search(fn($r) => $item['id'] === $r['id']) + 1;
            }

            if ($item['status'] === 'cheated') $cat = 'disqualified';
            elseif ($item['violations'] > 0) $cat = 'warning';
            elseif ($rank && $rank <= 10 && $item['violations'] === 0) $cat = 'top_performer';
            else $cat = 'honest_participant';

            $item['rank'] = $rank;
            $item['category_type'] = $cat;
            return $item;
        });
    }

    public function updateHeartbeat(ExamAttempt $attempt, bool $isViolating)
    {
        $now = now();
        if ($now->gt($attempt->ends_at)) {
            $this->forceSubmit($attempt);
            return 'expired';
        }

        $updateData = ['last_heartbeat_at' => $now];

        if ($isViolating) {
            if (!$attempt->violation_started_at) {
                $updateData['violation_started_at'] = $now;
            } else {
                if ($now->diffInSeconds($attempt->violation_started_at) >= 12) {
                    $attempt->update([
                        'status' => 'cheated',
                        'submitted_at' => $now,
                        ...$this->pendingResultDeliveryState(),
                    ]);

                    $this->calculateScore($attempt);

                    try {
                        $participantData = [
                            'id' => $attempt->id,
                            'user' => ['name' => $attempt->user->name, 'email' => $attempt->user->email],
                            'status' => 'cheated',
                            'score' => $attempt->score,
                            'updated_at' => $now->toISOString()
                        ];
                        broadcast(new \App\Events\ParticipantFinished($participantData));
                    } catch (\Exception $e) {}

                    return 'disqualified';
                }
            }
        } else {
            $updateData['violation_started_at'] = null;
        }

        $attempt->update($updateData);
        return 'alive';
    }

    public function getRemainingSeconds(ExamAttempt $attempt)
    {
        $remaining = now()->diffInSeconds($attempt->ends_at, false);
        return max(0, (int) $remaining);
    }

    /**
     * Force submit an exam attempt.
     */
    public function forceSubmit(ExamAttempt $attempt)
    {
        return DB::transaction(function () use ($attempt) {
            $attempt->update([
                'submitted_at' => now(),
                'status' => 'forced_submitted',
                ...$this->pendingResultDeliveryState(),
            ]);

            $this->calculateScore($attempt);
            $attempt->refresh();

            if (!empty($attempt->user?->email)) {
                SendParticipantNoticeJob::dispatch(
                    $attempt->user->email,
                    ParticipantNoticeBuilder::forcedSubmitted($attempt)
                );
            }

            $participantData = [
                'id' => $attempt->id,
                'user' => ['name' => $attempt->user->name, 'email' => $attempt->user->email],
                'status' => $attempt->status,
                'score' => $attempt->score,
                'updated_at' => $attempt->updated_at->toISOString()
            ];

            try {
                broadcast(new \App\Events\ParticipantFinished($participantData));
            } catch (\Throwable $e) {
                Log::warning('Participant finished broadcast failed during force submit', [
                    'message' => $e->getMessage(),
                    'attempt_id' => $attempt->id,
                ]);
            }

            return $attempt;
        });
    }

    /**
     * Check if the exam is currently active.
     */
    public function isExamActive(): bool
    {
        return (bool) ($this->getExamAccessStatus()['active'] ?? false);
    }

    /**
     * Check if maintenance mode is active.
     */
    public function isMaintenanceMode(): bool
    {
        return (bool) \App\Models\Setting::getValue('is_maintenance_mode', false);
    }
}
