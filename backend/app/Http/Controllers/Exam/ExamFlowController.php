<?php

namespace App\Http\Controllers\Exam;

use App\Http\Controllers\Controller;
use App\Models\AccessCode;
use App\Models\ExamAttempt;
use App\Services\ExamService;
use App\Support\ExamQuestionOrderBuilder;
use App\Support\ProctoringEventCatalog;
use App\Support\ViolationPenaltySettings;
use App\Models\Question;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Models\User;

class ExamFlowController extends Controller
{
    protected $examService;

    public function __construct(ExamService $examService)
    {
        $this->examService = $examService;
    }

    public function validateAccessCode(Request $request)
    {
        try {
            $user = $request->user();
            $isAdmin = in_array($user->role, ['admin', 'super_admin']);
            $isBypass = $isAdmin && $request->input('is_bypass') === true;

            $latestAttempt = $this->resolveLatestAttempt($user, $isAdmin);
            if ($resumeResponse = $this->resumeValidationResponse($latestAttempt)) {
                return $resumeResponse;
            }

            if (!$isAdmin) {
                $accessStatus = $this->examService->getExamAccessStatus();
                if (!$accessStatus['active']) {
                    return $this->error($accessStatus['message'] ?? 'Akses pengerjaan ujian sedang ditutup sementara oleh panitia.', 403);
                }
            }

            if ($isBypass) {
                $accessCode = AccessCode::where('is_active', true)->first();
                if (!$accessCode) {
                    return $this->error('Tidak ada kode akses aktif untuk bypass.', 422);
                }
            } else {
                $request->validate(['code' => 'required|string']);
                $inputCode = strtoupper(str_replace([' ', '-'], '', $request->code));
                
                $accessCode = AccessCode::whereRaw("UPPER(REPLACE(REPLACE(code, ' ', ''), '-', '')) = ?", [$inputCode])
                    ->where('is_active', true)
                    ->first();

                if (!$accessCode) {
                    return $this->error('Kode akses tidak ditemukan atau sudah tidak aktif.', 422);
                }
            }

            if ($latestAttempt) {
                if ($latestAttempt->status === 'cheated' && !$isAdmin) {
                    $dqAt = $latestAttempt->submitted_at ?? $latestAttempt->updated_at ?? now();
                    $dqAtWib = $dqAt->copy()->timezone('Asia/Jakarta')->format('d/m/Y H:i:s') . ' WIB';

                    return response()->json([
                        'message' => 'Anda tidak dapat masuk karena telah didiskualifikasi karena kecurangan.',
                        'status' => 'disqualified',
                        'last_disqualified_at' => $dqAt->toISOString(),
                        'last_disqualified_at_wib' => $dqAtWib,
                    ], 403);
                }

                if (in_array($latestAttempt->status, ['submitted', 'forced_submitted', 'cheated'])) {
                    if (!$isAdmin) {
                        return $this->error('Anda tidak dapat masuk karena telah menyelesaikan ujian sebelumnya.', 403);
                    }
                    $latestAttempt = null;
                } elseif ($latestAttempt->access_code_id !== $accessCode->id) {
                    return $this->error('Sesi aktif ditemukan pada kode akses lain.', 403);
                }
            }

            $realCount = Question::whereHas('category')->count();
            $questionsCount = min($realCount, 60);
            $duration = $this->examService->resolveEffectiveDurationMinutes($accessCode);

            if ($latestAttempt && $latestAttempt->status === 'in_progress') {
                $remainingMinutes = max(1, (int) ceil(max(0, now()->diffInSeconds($latestAttempt->ends_at, false)) / 60));

                return $this->success([
                    'code' => $accessCode->code,
                    'code_id' => $accessCode->id,
                    'is_resume' => true,
                    'attempt' => $latestAttempt,
                    'duration' => $remainingMinutes,
                    'questions_count' => $questionsCount
                ], 'Melanjutkan sesi...');
            }

            if (!$isAdmin && !$accessCode->isUsable()) {
                $reason = $accessCode->getStatusLabelAttribute() === 'expired' ? 'masa berlaku sudah habis' : 'kuota penggunaan sudah penuh';
                return $this->error("Kode tidak dapat digunakan karena {$reason}.", 422);
            }

            if (!$isAdmin && $accessCode->start_at && $accessCode->start_at->isFuture()) {
                return $this->error('Ujian belum dimulai.', 422);
            }

            return $this->success([
                'code' => $accessCode->code,
                'code_id' => $accessCode->id,
                'duration' => $duration,
                'questions_count' => $questionsCount
            ], 'Kode valid');
        } catch (\Exception $e) {
            return $this->error('Terjadi kesalahan saat validasi kode.', 500, $e);
        }
    }

    public function startExam(Request $request)
    {
        $user = $request->user();
        $isAdmin = in_array($user->role, ['admin', 'super_admin']);
        $latestAttempt = $this->resolveLatestAttempt($user, $isAdmin);
        $canResume = $this->canResumeAttempt($latestAttempt);

        if (!$isAdmin && !$canResume) {
            $accessStatus = $this->examService->getExamAccessStatus();
            if (!$accessStatus['active']) {
            return response()->json([
                    'message' => $accessStatus['message'] ?? 'Akses pengerjaan ujian sedang ditutup sementara oleh panitia.',
                    'code' => 'EXAM_INACTIVE',
                    'reason' => $accessStatus['reason'] ?? null,
                ], 403);
            }
        }

        $isBypass = $isAdmin && $request->input('is_bypass') === true;
        
        if (!$isBypass) {
            $rules = [
                'device_type' => 'required|string|in:desktop,mobile',
            ];

            if (!$canResume) {
                $rules['code'] = 'required|string';
            }

            $request->validate([
                ...$rules,
            ]);
        }

        return DB::transaction(function () use ($request, $user, $isAdmin, $isBypass) {
            $latestAttempt = $this->resolveLatestAttempt($user, $isAdmin);
            $deviceType = strtolower((string) ($request->input('device_type') ?? 'desktop'));

            if ($this->canResumeAttempt($latestAttempt)) {
                $sessionToken = (string) \Illuminate\Support\Str::uuid();
                $latestAttempt->update([
                    'session_token' => $sessionToken,
                    'device_type' => $deviceType,
                ]);

                return response()->json([
                    'message' => 'Sesi dilanjutkan.',
                    'attempt' => $latestAttempt,
                    'session_token' => $sessionToken
                ]);
            }

            if ($isBypass) {
                $accessCode = AccessCode::where('is_active', true)->lockForUpdate()->first();
            } else {
                $inputCode = strtoupper(str_replace([' ', '-'], '', $request->code));
                $accessCode = AccessCode::whereRaw("UPPER(REPLACE(REPLACE(code, ' ', ''), '-', '')) = ?", [$inputCode])
                    ->where('is_active', true)
                    ->lockForUpdate()
                    ->first();
            }

            if (!$accessCode) return response()->json(['message' => 'Kode tidak ditemukan atau sudah tidak aktif.'], 404);

            if ($latestAttempt && in_array($latestAttempt->status, ['submitted', 'forced_submitted', 'cheated'])) {
                if ($isAdmin) {
                    $latestAttempt->delete();
                    $latestAttempt = null;
                } else {
                    $reason = $latestAttempt->status === 'cheated' ? 'didiskualifikasi' : 'menyelesaikan ujian';
                    return response()->json(['message' => "Anda telah {$reason}."], 403);
                }
            }

            $sessionToken = (string) \Illuminate\Support\Str::uuid();

            if (!$isAdmin && $accessCode->start_at && $accessCode->start_at->isFuture()) {
                return response()->json(['message' => 'Ujian belum dimulai untuk sesi ini.'], 422);
            }

            if (!$isAdmin && !$accessCode->isUsable()) {
                return response()->json(['message' => 'Kuota penggunaan kode telah penuh.'], 422);
            }

            $questionOrder = ExamQuestionOrderBuilder::build(60);

            $startedAt = now();
            $endsAt = $this->examService->resolveAttemptEndsAt($accessCode, $startedAt);
            if ($endsAt->lte($startedAt)) {
                return response()->json(['message' => 'Sesi ujian ini sudah berakhir. Silakan gunakan sesi yang masih aktif.'], 422);
            }

            $attempt = ExamAttempt::create([
                'user_id' => $user->id,
                'access_code_id' => $accessCode->id,
                'session_token' => $sessionToken,
                'question_order' => $questionOrder,
                'started_at' => $startedAt,
                'ends_at' => $endsAt,
                'status' => 'in_progress',
                'is_simulation' => (bool) $request->input('is_simulation', false),
                'device_type' => $deviceType,
                'last_heartbeat_at' => now(),
                'violation_penalties_snapshot' => ViolationPenaltySettings::stored(),
            ]);

            if (!$isAdmin) {
                $accessCode->increment('usage_count');
            }

            return response()->json([
                'message' => 'Ujian dimulai.',
                'attempt' => $attempt,
                'ends_at' => $attempt->ends_at,
                'session_token' => $sessionToken
            ]);
        });
    }

    public function ping(Request $request)
    {
        $attempt = $request->user()->currentExamAttempt;
        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['status' => 'no_session'], 404);
        }

        if ($request->header('X-Session-Token') !== $attempt->session_token) {
            return response()->json(['status' => 'session_expired', 'message' => 'Sesi di perangkat lain terdeteksi.'], 403);
        }

        $status = $this->examService->updateHeartbeat($attempt, (bool) $request->input('is_violating'));
        $attempt->refresh();

        $response = [
            'status' => $status,
            'ends_at' => $attempt->ends_at,
            'remaining_seconds' => $this->examService->getRemainingSeconds($attempt),
            'absent_seconds' => $attempt->violation_started_at ? now()->diffInSeconds($attempt->violation_started_at) : 0
        ];

        if ($status === 'expired') {
            $response['final_status'] = $attempt->status;
            $response['score'] = $attempt->score;
            $response['raw_score'] = $attempt->raw_score;
            $response['penalty_points'] = $attempt->penalty_points;
            $response['violations_count'] = $attempt->proctoringLogs()
                ->whereNotIn('event_type', ProctoringEventCatalog::excludedFromViolationCount())
                ->count();
        }

        return response()->json($response, $status === 'alive' ? 200 : 403);
    }

    public function finishExam(Request $request)
    {
        $user = $request->user();
        $attempt = ExamAttempt::where('user_id', $user->id)->whereIn('status', ['in_progress', 'cheated'])->latest()->first();

        if (!$attempt || ($attempt->status !== 'in_progress' && $attempt->status !== 'cheated')) {
            return response()->json(['message' => 'Sesi tidak aktif.'], 403);
        }

        if ($request->header('X-Session-Token') !== $attempt->session_token) {
            return response()->json(['message' => 'Sesi tidak valid.'], 403);
        }

        try {
            DB::transaction(function() use ($request, $attempt) {
                $requestedStatus = $request->input('status');
                $resultDeliveryState = $this->examService->pendingResultDeliveryState();

                if ($requestedStatus === 'cheated' || $attempt->status === 'cheated') {
                    $attempt->update([
                        'status' => 'cheated',
                        'submitted_at' => now(),
                        ...$resultDeliveryState,
                    ]);
                } elseif ($requestedStatus === 'forced_submitted') {
                    $attempt->update([
                        'status' => 'forced_submitted',
                        'submitted_at' => now(),
                        ...$resultDeliveryState,
                    ]);
                } else {
                    $attempt->update([
                        'status' => 'submitted',
                        'submitted_at' => now(),
                        ...$resultDeliveryState,
                    ]);
                }
                $this->examService->calculateScore($attempt);
            });

            $attempt->refresh();

            $violationsCount = $attempt->proctoringLogs()
                ->whereNotIn('event_type', ProctoringEventCatalog::excludedFromViolationCount())
                ->count();

            try {
                $participantData = [
                    'id' => $attempt->id,
                    'user' => ['name' => $attempt->user->name, 'email' => $attempt->user->email],
                    'status' => $attempt->status,
                    'score' => $attempt->score,
                    'updated_at' => $attempt->updated_at->toISOString()
                ];
                broadcast(new \App\Events\ParticipantFinished($participantData));
            } catch (\Exception $e) {}

            return response()->json([
                'message' => 'Ujian selesai.', 
                'status' => $attempt->status,
                'score' => $attempt->score,
                'raw_score' => $attempt->raw_score,
                'penalty_points' => $attempt->penalty_points,
                'violations_count' => $violationsCount
            ]);
        } catch (\Exception $e) {
            return $this->error('Gagal menyelesaikan ujian.', 500, $e);
        }
    }

    private function resolveLatestAttempt(User $user, bool $isAdmin): ?ExamAttempt
    {
        $latestAttempt = ExamAttempt::where('user_id', $user->id)->latest()->first();

        if (!$latestAttempt) {
            return null;
        }

        if ($latestAttempt->status === 'in_progress' && now()->gt($latestAttempt->ends_at)) {
            $this->examService->forceSubmit($latestAttempt);
            $latestAttempt->refresh();
        }

        if ($isAdmin && in_array($latestAttempt->status, ['submitted', 'forced_submitted', 'cheated'])) {
            return null;
        }

        return $latestAttempt;
    }

    private function canResumeAttempt(?ExamAttempt $attempt): bool
    {
        return $attempt && $attempt->status === 'in_progress' && now()->lte($attempt->ends_at);
    }

    private function resumeValidationResponse(?ExamAttempt $attempt)
    {
        if (!$this->canResumeAttempt($attempt)) {
            return null;
        }

        $duration = $attempt->accessCode?->duration;
        if (!$duration && $attempt->started_at && $attempt->ends_at) {
            $duration = max(1, (int) round($attempt->started_at->diffInMinutes($attempt->ends_at)));
        }

        $realCount = Question::whereHas('category')->count();

        return $this->success([
            'code' => $attempt->accessCode?->code,
            'code_id' => $attempt->access_code_id,
            'is_resume' => true,
            'attempt' => $attempt,
            'duration' => $duration ?? 60,
            'questions_count' => min($realCount, 60)
        ], 'Melanjutkan sesi...');
    }
}
