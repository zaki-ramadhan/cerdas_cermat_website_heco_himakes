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
        try {
            $isAdmin = in_array($request->user()->role, ['admin', 'super_admin']);
            $isBypass = $isAdmin && $request->input('is_bypass') === true;

            if ($isBypass) {
                $accessCode = AccessCode::where('is_active', true)->first();
                if (!$accessCode) {
                    return $this->error('Tidak ada kode akses aktif untuk bypass.', 422);
                }
            } else {
                $request->validate(['code' => 'required|string']);
                $inputCode = strtoupper($request->code);
                $accessCode = AccessCode::where('code', $inputCode)->first();

                if (!$accessCode) {
                    return $this->error('Kode akses tidak ditemukan.', 422);
                }
            }

            $latestAttempt = ExamAttempt::where('user_id', $request->user()->id)->latest()->first();

            if ($latestAttempt && in_array($latestAttempt->status, ['submitted', 'forced_submitted', 'cheated']) && $isAdmin) {
                $latestAttempt = null;
            }

            if ($latestAttempt) {
                if ($latestAttempt->status === 'in_progress' && now()->gt($latestAttempt->ends_at)) {
                    $this->examService->forceSubmit($latestAttempt);
                    $latestAttempt->refresh();
                }

                if (in_array($latestAttempt->status, ['submitted', 'forced_submitted'])) {
                    return $this->error('Anda sudah pernah mengikuti ujian sebelumnya.', 403);
                }

                if ($latestAttempt->access_code_id !== $accessCode->id) {
                    return $this->error('Sesi aktif di kode lain.', 403);
                }
            }

            $realCount = Question::whereHas('category')->count();
            $questionsCount = min($realCount, 60);
            $duration = $accessCode->duration ?? 60;

            if ($latestAttempt && $latestAttempt->status === 'in_progress') {
                return $this->success([
                    'code' => $accessCode->code,
                    'code_id' => $accessCode->id,
                    'is_resume' => true,
                    'attempt' => $latestAttempt,
                    'duration' => $duration,
                    'questions_count' => $questionsCount
                ], 'Melanjutkan sesi...');
            }

            if (!$isAdmin && !$accessCode->isValid()) {
                $reason = $accessCode->status_label === 'expired' ? 'masa berlaku sudah habis' : 'kuota penggunaan sudah penuh';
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
        $isAdmin = in_array($request->user()->role, ['admin', 'super_admin']);

        if (!$this->examService->isExamActive() && !$isAdmin) {
            return response()->json([
                'message' => 'Akses pengerjaan ujian sedang ditutup sementara oleh panitia.',
                'code' => 'EXAM_INACTIVE'
            ], 403);
        }

        $isBypass = $isAdmin && $request->input('is_bypass') === true;
        
        if (!$isBypass) {
            $request->validate([
                'code' => 'required|string',
                'device_type' => 'required|string',
            ]);
        }

        return DB::transaction(function () use ($request, $isAdmin, $isBypass) {
            $user = $request->user();
            
            if ($isBypass) {
                $accessCode = AccessCode::where('is_active', true)->lockForUpdate()->first();
            } else {
                $accessCode = AccessCode::where('code', strtoupper($request->code))->lockForUpdate()->first();
            }

            if (!$accessCode) return response()->json(['message' => 'Kode tidak ditemukan.'], 404);

            $latestAttempt = ExamAttempt::where('user_id', $user->id)->latest()->first();

            if (
                $latestAttempt && $isAdmin &&
                in_array($latestAttempt->status, ['submitted', 'forced_submitted', 'cheated'])
            ) {
                // Gunakan soft delete agar data lama tetap tersimpan di trash dan tidak mengacaukan ranking id
                $latestAttempt->delete();
                $latestAttempt = null;
            }

            $sessionToken = (string) \Illuminate\Support\Str::uuid();

            if ($latestAttempt && $latestAttempt->status === 'in_progress') {
                if (now()->gt($latestAttempt->ends_at)) {
                    $this->examService->forceSubmit($latestAttempt);
                    return response()->json(['message' => 'Waktu habis.'], 403);
                }

                $latestAttempt->update(['session_token' => $sessionToken]);
                return response()->json([
                    'message' => 'Sesi dilanjutkan.',
                    'attempt' => $latestAttempt,
                    'session_token' => $sessionToken
                ]);
            }

            if (!$isAdmin && $accessCode->usage_limit > 0 && $accessCode->usage_count >= $accessCode->usage_limit) {
                return response()->json(['message' => 'Kuota penuh.'], 422);
            }

            $questionOrder = \App\Models\Question::whereHas('category')
                ->pluck('id')
                ->shuffle()
                ->take(60)
                ->toArray();

            $attempt = ExamAttempt::create([
                'user_id' => $user->id,
                'access_code_id' => $accessCode->id,
                'session_token' => $sessionToken,
                'question_order' => $questionOrder,
                'started_at' => now(),
                'ends_at' => now()->addMinutes($accessCode->duration ?? 60),
                'status' => 'in_progress',
                'is_simulation' => (bool) $request->input('is_simulation', false),
                'device_type' => $request->device_type ?? 'desktop',
                'last_heartbeat_at' => now(),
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

        return response()->json([
            'status' => $status,
            'ends_at' => $attempt->ends_at,
            'remaining_seconds' => $this->examService->getRemainingSeconds($attempt),
            'absent_seconds' => $attempt->violation_started_at ? now()->diffInSeconds($attempt->violation_started_at) : 0
        ], $status === 'alive' ? 200 : 403);
    }

    public function finishExam(Request $request)
    {
        $attempt = $request->user()->currentExamAttempt;
        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['message' => 'Sesi tidak aktif.'], 403);
        }

        if ($request->header('X-Session-Token') !== $attempt->session_token) {
            return response()->json(['message' => 'Sesi tidak valid.'], 403);
        }

        try {
            DB::transaction(function() use ($request, $attempt) {
                if ($request->input('status') === 'cheated') {
                    $attempt->update(['status' => 'cheated', 'submitted_at' => now()]);
                } else {
                    $attempt->update(['status' => 'submitted', 'submitted_at' => now()]);
                }
                $this->examService->calculateScore($attempt);
            });

            $attempt->refresh();

            try {
                $participantData = [
                    'id' => $attempt->id,
                    'user' => ['name' => $attempt->user->name, 'email' => $attempt->user->email],
                    'status' => $attempt->status,
                    'score' => $attempt->score,
                    'updated_at' => $attempt->updated_at->toISOString()
                ];
                broadcast(new \App\Events\ParticipantFinished($participantData));
            } catch (\Exception $e) {
            }

            return response()->json(['message' => 'Ujian selesai.', 'score' => $attempt->score]);
        } catch (\Exception $e) {
            return $this->error('Gagal menyelesaikan ujian.', 500, $e);
        }
    }
}
