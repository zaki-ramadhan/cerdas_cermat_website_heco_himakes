<?php

namespace App\Http\Controllers\Exam;

use App\Http\Controllers\Controller;
use App\Models\AccessCode;
use App\Models\ExamAttempt;
use App\Services\ExamService;
use App\Models\Question;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ExamFlowController extends Controller
{
    protected $examService;

    public function __construct(ExamService $examService)
    {
        $this->examService = $examService;
    }

    public function validateAccessCode(Request $request)
    {
        $request->validate(['code' => 'required|string']);
        $inputCode = strtoupper($request->code);
        $accessCode = AccessCode::where('code', $inputCode)->first();

        if (!$accessCode) {
            return response()->json(['message' => 'Kode akses tidak valid.'], 422);
        }

        $latestAttempt = ExamAttempt::where('user_id', $request->user()->id)->latest()->first();

        if (
            $latestAttempt &&
            in_array($latestAttempt->status, ['submitted', 'forced_submitted', 'cheated']) &&
            in_array($request->user()->role, ['admin', 'super_admin'])
        ) {
            $latestAttempt = null;
        }

        if ($latestAttempt) {
            if ($latestAttempt->status === 'in_progress' && now()->gt($latestAttempt->ends_at)) {
                $this->examService->forceSubmit($latestAttempt);
                $latestAttempt->refresh();
            }

            if (in_array($latestAttempt->status, ['submitted', 'forced_submitted'])) {
                return response()->json(['message' => 'Anda sudah pernah mengikuti ujian sebelumnya.'], 403);
            }

            if ($latestAttempt->access_code_id !== $accessCode->id) {
                return response()->json(['message' => 'Sesi aktif di kode lain.'], 403);
            }
        }

        $realCount = Question::count();
        $questionsCount = min($realCount, 60);
        $duration = $accessCode->duration ?? 60;

        if ($latestAttempt && $latestAttempt->status === 'in_progress') {
            return response()->json([
                'message' => 'Melanjutkan sesi...',
                'code_id' => $accessCode->id,
                'is_resume' => true,
                'attempt' => $latestAttempt,
                'duration' => $duration,
                'questions_count' => $questionsCount
            ]);
        }

        if ($accessCode->start_at && Carbon::parse($accessCode->start_at)->isFuture()) {
            return response()->json(['message' => 'Ujian belum dimulai.'], 422);
        }

        if ($accessCode->expires_at && Carbon::parse($accessCode->expires_at)->isPast()) {
            return response()->json(['message' => 'Masa berlaku kode berakhir.'], 422);
        }

        if (
            !in_array($request->user()->role, ['admin', 'super_admin']) &&
            $accessCode->usage_limit > 0 && $accessCode->usage_count >= $accessCode->usage_limit
        ) {
            return response()->json(['message' => 'Kuota penuh.'], 422);
        }

        return response()->json([
            'message' => 'Kode valid',
            'code_id' => $accessCode->id,
            'duration' => $duration,
            'questions_count' => $questionsCount
        ]);
    }

    public function startExam(Request $request)
    {
        if (
            !\App\Models\Setting::getValue('is_exam_active', true) &&
            !in_array($request->user()->role, ['admin', 'super_admin'])
        ) {
            return response()->json(['message' => 'Sistem pemeliharaan.'], 403);
        }

        $request->validate([
            'code' => 'required|string',
            'device_type' => 'required|string',
        ]);

        return DB::transaction(function () use ($request) {
            $user = $request->user();
            $accessCode = AccessCode::where('code', strtoupper($request->code))->lockForUpdate()->first();

            if (!$accessCode) return response()->json(['message' => 'Kode tidak ditemukan.'], 404);

            $latestAttempt = ExamAttempt::where('user_id', $user->id)->latest()->first();

            if (
                $latestAttempt && in_array($user->role, ['admin', 'super_admin']) &&
                in_array($latestAttempt->status, ['submitted', 'forced_submitted', 'cheated'])
            ) {
                ExamAttempt::where('user_id', $user->id)->delete();
                $latestAttempt = null;
            }

            if ($latestAttempt) {
                if ($latestAttempt->status === 'in_progress' && now()->gt($latestAttempt->ends_at)) {
                    $this->examService->forceSubmit($latestAttempt);
                    $latestAttempt->refresh();
                }

                if (in_array($latestAttempt->status, ['submitted', 'forced_submitted'])) {
                    return response()->json(['message' => 'Ujian sudah selesai.'], 403);
                }

                if ($latestAttempt->access_code_id !== $accessCode->id) {
                    return response()->json(['message' => 'Sesi aktif di kode lain.'], 403);
                }
            }

            if ($latestAttempt && $latestAttempt->status === 'in_progress') {
                if (now()->gt($latestAttempt->ends_at)) {
                    $this->examService->forceSubmit($latestAttempt);
                    return response()->json(['message' => 'Waktu habis.'], 403);
                }
                return response()->json(['message' => 'Sesi dilanjutkan.', 'attempt' => $latestAttempt]);
            }

            if ($accessCode->usage_limit > 0 && $accessCode->usage_count >= $accessCode->usage_limit) {
                return response()->json(['message' => 'Kuota penuh.'], 422);
            }

            $attempt = ExamAttempt::create([
                'user_id' => $user->id,
                'access_code_id' => $accessCode->id,
                'started_at' => now(),
                'ends_at' => now()->addMinutes($accessCode->duration ?? 60),
                'status' => 'in_progress',
                'device_type' => $request->device_type,
                'last_heartbeat_at' => now(),
            ]);

            if (!in_array($user->role, ['admin', 'super_admin'])) {
                $accessCode->increment('usage_count');
            }

            return response()->json(['message' => 'Ujian dimulai.', 'attempt' => $attempt, 'ends_at' => $attempt->ends_at]);
        });
    }

    public function ping(Request $request)
    {
        $attempt = $request->user()->currentExamAttempt;
        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['status' => 'no_session'], 404);
        }

        $status = $this->examService->updateHeartbeat($attempt, (bool) $request->input('is_violating'));

        return response()->json([
            'status' => $status,
            'ends_at' => $attempt->ends_at,
            'absent_seconds' => $attempt->violation_started_at ? now()->diffInSeconds($attempt->violation_started_at) : 0
        ], $status === 'alive' ? 200 : 403);
    }

    public function finishExam(Request $request)
    {
        $attempt = $request->user()->currentExamAttempt;
        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['message' => 'Sesi tidak aktif.'], 403);
        }

        return DB::transaction(function () use ($attempt, $request) {
            $attempt->update([
                'submitted_at' => now(),
                'status' => $request->input('status', 'submitted')
            ]);
            
            $this->examService->calculateScore($attempt);
            $attempt->refresh();

            $participantData = [
                'id' => $attempt->id,
                'user' => ['name' => $attempt->user->name, 'email' => $attempt->user->email],
                'status' => $attempt->status,
                'score' => $attempt->score,
                'updated_at' => $attempt->updated_at->toISOString()
            ];
            
            broadcast(new \App\Events\ParticipantFinished($participantData));

            return response()->json(['message' => 'Ujian selesai.', 'score' => $attempt->score]);
        });
    }
}
