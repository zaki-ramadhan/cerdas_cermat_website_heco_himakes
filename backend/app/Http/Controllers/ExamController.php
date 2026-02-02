<?php

namespace App\Http\Controllers;

use App\Models\AccessCode;
use App\Models\ExamAttempt;
use App\Models\Question;
use App\Models\ExamAnswer;
use App\Models\ProctoringLog;
use Illuminate\Http\Request;
use Carbon\Carbon;

class ExamController extends Controller
{
    public function validateAccessCode(Request $request)
    {
        $request->validate([
            'code' => 'required|string',
        ]);

        $inputCode = strtoupper($request->code);
        $accessCode = AccessCode::where('code', $inputCode)->first();

        if (!$accessCode) {
            return response()->json(['message' => 'Kode akses tidak valid.'], 422);
        }

        // 0. GLOBAL CHECK: Apakah user sudah pernah mengikuti ujian (apapun kodenya)?
        $latestAttempt = ExamAttempt::where('user_id', $request->user()->id)->latest()->first();

        // BYPASS FOR DEMO: Allow Admin/Super Admin to retake exams if previous one is finished
        if ($latestAttempt && 
            in_array($latestAttempt->status, ['submitted', 'forced_submitted', 'cheated']) && 
            in_array($request->user()->role, ['admin', 'super_admin'])) {
            // Logic startExam will handle the deletion, here we just ignore it
            $latestAttempt = null;
        }

        if ($latestAttempt) {
            // Jika status in_progress tapi waktu sudah habis, force submit dulu
            if ($latestAttempt->status === 'in_progress' && now()->gt($latestAttempt->ends_at)) {
                $this->forceSubmit($latestAttempt);
                $latestAttempt->refresh();
            }

            // Jika sudah selesai (submitted/forced_submitted), blokir total
            if (in_array($latestAttempt->status, ['submitted', 'forced_submitted'])) {
                return response()->json(['message' => 'Anda sudah pernah mengikuti ujian sebelumnya. Kesempatan hanya satu kali.'], 403);
            }

            // Jika masih in_progress (dan belum expired), pastikan kodenya sama untuk resume
            if ($latestAttempt->access_code_id !== $accessCode->id) {
                return response()->json(['message' => 'Anda sedang memiliki sesi ujian aktif dengan kode lain. Silakan lanjutkan sesi tersebut.'], 403);
            }
        }

        // 1. Check if user already has an attempt with this specific code (Resume Scenario)
        $existingAttempt = ($latestAttempt && $latestAttempt->access_code_id === $accessCode->id) 
            ? $latestAttempt 
            : null;

        // Hitung jumlah soal real yang akan disajikan (Max 60)
        $realCount = Question::count();
        $questionsCount = min($realCount, 60);
        
        $duration = $accessCode->duration ?? 60;

        if ($existingAttempt) {
            if ($existingAttempt->status === 'in_progress') {
                return response()->json([
                    'message' => 'Melanjutkan sesi ujian...', 
                    'code_id' => $accessCode->id, 
                    'is_resume' => true,
                    'attempt' => $existingAttempt,
                    'duration' => $duration,
                    'questions_count' => $questionsCount
                ]);
            } else {
                return response()->json(['message' => 'Anda sudah menyelesaikan ujian ini.'], 403);
            }
        }

        // 2. New Entry Checks
        if ($accessCode->start_at && Carbon::parse($accessCode->start_at)->isFuture()) {
            return response()->json(['message' => 'Ujian belum dimulai.'], 422);
        }

        if ($accessCode->expires_at && Carbon::parse($accessCode->expires_at)->isPast()) {
            return response()->json(['message' => 'Masa berlaku kode akses telah berakhir.'], 422);
        }

        $isAdmin = in_array($request->user()->role, ['admin', 'super_admin']);

        if (!$isAdmin && $accessCode->usage_limit > 0 && $accessCode->usage_count >= $accessCode->usage_limit) {
            return response()->json(['message' => 'Kuota peserta untuk kode ini sudah penuh.'], 422);
        }

        // Hitung jumlah soal real yang akan disajikan (Max 60)
        $realCount = Question::count();
        $questionsCount = min($realCount, 60);
        $duration = $accessCode->duration ?? 60;

        return response()->json([
            'message' => 'Kode valid', 
            'code_id' => $accessCode->id,
            'duration' => $duration,
            'questions_count' => $questionsCount
        ]);
    }

    public function startExam(Request $request)
    {
        // GLOBAL CHECK: Is Exam Active?
        $isActive = \App\Models\Setting::getValue('is_exam_active', true);
        if (!$isActive && !in_array($request->user()->role, ['admin', 'super_admin'])) {
            return response()->json(['message' => 'Sistem sedang dalam pemeliharaan. Ujian tidak dapat dimulai.'], 403);
        }

        $request->validate([
            'code' => 'required|string',
            'device_type' => 'required|string', // desktop or mobile
        ]);

        // USE TRANSACTION & LOCKING FOR CONCURRENCY SAFETY
        return \Illuminate\Support\Facades\DB::transaction(function () use ($request) {
            $user = $request->user();
            $inputCode = strtoupper($request->code);

            // PESSIMISTIC LOCKING: Wait until other transactions finish with this row
            $accessCode = AccessCode::where('code', $inputCode)->lockForUpdate()->first();

            if (!$accessCode) {
                return response()->json(['message' => 'Kode akses tidak ditemukan.'], 404);
            }

            // 0. GLOBAL CHECK: Prevent multiple exams with different codes
            $latestAttempt = ExamAttempt::where('user_id', $user->id)->latest()->first();

            // BYPASS FOR DEMO: Allow Admin/Super Admin to retake exams if previous one is finished
            if ($latestAttempt && 
                in_array($latestAttempt->status, ['submitted', 'forced_submitted', 'cheated']) && 
                in_array($user->role, ['admin', 'super_admin'])) {
                
                // Delete ALL previous attempts by this admin to prevent clutter
                ExamAttempt::where('user_id', $user->id)->delete();
                $latestAttempt = null;
            }

            if ($latestAttempt) {
                // Jika status in_progress tapi waktu sudah habis, force submit dulu
                if ($latestAttempt->status === 'in_progress' && now()->gt($latestAttempt->ends_at)) {
                    $this->forceSubmit($latestAttempt);
                    $latestAttempt->refresh();
                }

                // Jika sudah selesai (submitted/forced_submitted), blokir total
                if (in_array($latestAttempt->status, ['submitted', 'forced_submitted'])) {
                    return response()->json(['message' => 'Anda sudah menyelesaikan ujian. Tidak dapat memulai sesi baru.'], 403);
                }

                // Jika masih in_progress (dan belum expired), pastikan kodenya sama untuk resume
                if ($latestAttempt->access_code_id !== $accessCode->id) {
                    return response()->json(['message' => 'Anda memiliki sesi ujian aktif dengan kode lain. Silakan lanjutkan sesi tersebut.'], 403);
                }
            }

            // 1. Check for existing attempt (Resume Logic)
            $existingAttempt = ($latestAttempt && $latestAttempt->access_code_id === $accessCode->id) 
                ? $latestAttempt 
                : null;

            if ($existingAttempt) {
                if ($existingAttempt->status === 'in_progress') {
                    // Check if time expired while they were gone
                    if (now()->gt($existingAttempt->ends_at)) {
                        $this->forceSubmit($existingAttempt);
                        return response()->json(['message' => 'Waktu ujian Anda telah habis.'], 403);
                    } else {
                        return response()->json([
                            'message' => 'Sesi ujian dilanjutkan.',
                            'attempt' => $existingAttempt,
                            'ends_at' => $existingAttempt->ends_at
                        ]);
                    }
                } else {
                    return response()->json(['message' => 'Anda sudah menyelesaikan ujian ini.'], 403);
                }
            }

            // 2. New Attempt Validation (INSIDE LOCK)
            if ($accessCode->start_at && Carbon::parse($accessCode->start_at)->isFuture()) {
                return response()->json(['message' => 'Ujian belum dimulai.'], 422);
            }

            if ($accessCode->expires_at && Carbon::parse($accessCode->expires_at)->isPast()) {
                return response()->json(['message' => 'Masa pendaftaran ujian telah berakhir.'], 422);
            }

            // CRITICAL CHECK: Usage Limit under lock
            if ($accessCode->usage_limit > 0 && $accessCode->usage_count >= $accessCode->usage_limit) {
                return response()->json(['message' => 'Kuota ujian sudah penuh.'], 422);
            }

            // 3. Create New Attempt
            $durationMinutes = $accessCode->duration ?? 60;
            $now = now();
            $endsAt = $now->copy()->addMinutes($durationMinutes);

                    $attempt = ExamAttempt::create([
                        'user_id' => $user->id,
                        'access_code_id' => $accessCode->id,
                        'started_at' => $now,
                        'ends_at' => $endsAt,
                        'status' => 'in_progress',
                        'device_type' => $request->device_type,
                        'last_heartbeat_at' => $now,
                    ]);
            
            // Increment usage count ONLY if NOT admin (safe because of lock)
            if (!in_array($user->role, ['admin', 'super_admin'])) {
                $accessCode->increment('usage_count');
            }

            return response()->json([
                'message' => 'Ujian dimulai.',
                'attempt' => $attempt,
                'ends_at' => $endsAt
            ]);
        });
    }

    public function getQuestions(Request $request)
    {
        $attempt = $request->user()->currentExamAttempt;

        if (!$attempt) {
            return response()->json(['message' => 'Sesi ujian tidak ditemukan.'], 403);
        }

        if (now()->gt($attempt->ends_at)) {
            $this->forceSubmit($attempt);
            return response()->json(['message' => 'Waktu ujian telah habis.'], 403);
        }

        // Gunakan ID attempt sebagai seed agar urutan acak tetap konsisten bagi user tersebut
        $seed = $attempt->id;

        // Ambil semua soal beserta kategori dan opsi (tanpa is_correct)
        $questions = Question::with(['category', 'options' => function($q) use ($seed) {
                // Pastikan is_correct TIDAK diambil untuk keamanan
                $q->select('id', 'question_id', 'option_text')->inRandomOrder($seed);
            }])
            ->inRandomOrder($seed)
            ->take(60) // BATASI HANYA 60 SOAL
            ->get(); 

        // Get already answered question IDs
        $answeredIds = ExamAnswer::where('exam_attempt_id', $attempt->id)
            ->whereNotNull('option_id')
            ->pluck('option_id', 'question_id'); // Ambil option_id nya juga agar frontend bisa sync

        // Count existing violations
        $violationCount = ProctoringLog::where('exam_attempt_id', $attempt->id)
            ->where('event_type', '!=', 'periodic_snapshot')
            ->count();

        // Calculate current absent duration if any (Poin 1: Integritas)
        $absentSeconds = $attempt->violation_started_at ? now()->diffInSeconds($attempt->violation_started_at) : 0;

        return response()->json([
            'questions' => $questions,
            'answered_data' => $answeredIds,
            'violation_count' => $violationCount,
            'absent_seconds' => $absentSeconds,
            'ends_at' => $attempt->ends_at
        ]);
    }

    public function getQuestionDetail(Request $request, $id)
    {
        $attempt = $request->user()->currentExamAttempt;

        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['message' => 'Tidak ada sesi ujian aktif.'], 403);
        }

        if (now()->gt($attempt->ends_at)) {
            $this->forceSubmit($attempt);
            return response()->json(['message' => 'Waktu ujian habis.'], 403);
        }

        $question = Question::with(['category', 'options' => function($q) {
            $q->select('id', 'question_id', 'option_text')->inRandomOrder();
        }])->findOrFail($id);

        // Update heartbeat
        $attempt->update(['last_heartbeat_at' => now()]);

        return response()->json($question);
    }

    public function ping(Request $request)
    {
        $attempt = $request->user()->currentExamAttempt;
        if ($attempt && $attempt->status === 'in_progress') {
            if (now()->gt($attempt->ends_at)) {
                $this->forceSubmit($attempt);
                return response()->json(['status' => 'expired'], 403);
            }

            $updateData = ['last_heartbeat_at' => now()];
            
            // Check if client is currently in violation mode (leaving tab/window)
            if ($request->input('is_violating')) {
                if (!$attempt->violation_started_at) {
                    $updateData['violation_started_at'] = now();
                } else {
                    // Check if violation has lasted too long
                    $duration = now()->diffInSeconds($attempt->violation_started_at);
                    if ($duration >= 12) {
                        $attempt->update([
                            'status' => 'cheated',
                            'submitted_at' => now()
                        ]);
                        return response()->json(['status' => 'disqualified', 'message' => 'Batas waktu absen terlampaui.'], 403);
                    }
                }
            } else {
                // If not violating, reset the start timestamp
                $updateData['violation_started_at'] = null;
            }

            $attempt->update($updateData);
            
            return response()->json([
                'status' => 'alive', 
                'ends_at' => $attempt->ends_at,
                'absent_seconds' => $attempt->violation_started_at ? now()->diffInSeconds($attempt->violation_started_at) : 0
            ]);
        }
        return response()->json(['status' => 'no_session'], 404);
    }

    public function submitAnswer(Request $request)
    {
        $request->validate([
            'question_id' => 'required|exists:questions,id',
            'option_id' => 'nullable|exists:options,id',
        ]);

        $attempt = $request->user()->currentExamAttempt;

        if (!$attempt) {
            return response()->json(['message' => 'Sesi ujian tidak aktif.'], 403);
        }

        if (now()->gt($attempt->ends_at)) {
            $this->forceSubmit($attempt);
            return response()->json(['message' => 'Waktu ujian telah habis.'], 403);
        }

        $answer = ExamAnswer::updateOrCreate(
            [
                'exam_attempt_id' => $attempt->id,
                'question_id' => $request->question_id,
            ],
            [
                'option_id' => $request->option_id,
            ]
        );

        $attempt->update(['last_heartbeat_at' => now()]);

        return response()->json(['message' => 'Jawaban berhasil disimpan.']);
    }

    public function finishExam(Request $request)
    {
        $attempt = $request->user()->currentExamAttempt;

        if (!$attempt) {
            return response()->json(['message' => 'Sesi ujian tidak ditemukan.'], 403);
        }

        if ($attempt->status !== 'in_progress') {
            return response()->json(['message' => 'Ujian sudah diselesaikan sebelumnya.'], 422);
        }

        return \Illuminate\Support\Facades\DB::transaction(function () use ($attempt, $request) {
            $status = $request->input('status', 'submitted');

            $attempt->update([
                'submitted_at' => now(),
                'status' => $status
            ]);

            // Calculate score inside the same transaction
            $this->calculateScore($attempt);

            return response()->json(['message' => 'Ujian berhasil diselesaikan.', 'score' => $attempt->score]);
        });
    }

    public function logProctoringEvent(Request $request)
    {
        $request->validate([
            'event_type' => 'required|string',
            'severity' => 'required|string',
            'details' => 'nullable|string',
            'duration' => 'nullable|integer',
            'media' => 'nullable|file|mimes:jpeg,jpg,png,webm,mp4|max:10240', // Max 10MB
            'media_type' => 'nullable|string|in:image,video',
        ]);

        $attempt = $request->user()->currentExamAttempt;

        if (!$attempt) {
            return response()->json(['message' => 'Sesi ujian tidak aktif.'], 403);
        }

        // --- SECURITY PATCH: RATE LIMITING ---
        if ($request->hasFile('media')) {
            if ($this->checkUploadRateLimit($attempt->id)) {
                return response()->json(['message' => 'Terlalu banyak permintaan.'], 429);
            }
        }
        // -------------------------------------

        $mediaPath = null;
        if ($request->hasFile('media')) {
            $folder = $request->media_type === 'video' ? 'proctoring/videos' : 'proctoring/snapshots';
            // Use hashName for secure random filename to prevent overwrites and directory traversal
            $mediaPath = $request->file('media')->store($folder, 'public');
        }

        $log = ProctoringLog::create([
            'exam_attempt_id' => $attempt->id,
            'event_type' => $request->event_type,
            'severity' => $request->severity,
            'details' => json_decode($request->details, true) ?? $request->details,
            'duration' => $request->duration ?? 0,
            'media_path' => $mediaPath,
            'media_type' => $request->media_type,
            'timestamp' => now(),
        ]);

        if ($mediaPath) {
            \App\Models\ProctoringMedia::create([
                'proctoring_log_id' => $log->id,
                'media_url' => $mediaPath,
                'media_type' => $request->media_type ?? 'image',
            ]);
        }

        // CHECK VIOLATION LIMIT
        if ($request->event_type !== 'periodic_snapshot') {
            $violationCount = ProctoringLog::where('exam_attempt_id', $attempt->id)
                ->where('event_type', '!=', 'periodic_snapshot')
                ->count();

            if ($violationCount >= 3) {
                $attempt->update([
                    'status' => 'cheated',
                    'submitted_at' => now()
                ]);
                return response()->json(['message' => 'Batas pelanggaran tercapai. Ujian dihentikan.', 'disqualified' => true], 403);
            }
        }

        return response()->json(['message' => 'Aktivitas terekam.']);
    }

    public function uploadRecording(Request $request)
    {
        $request->validate([
            'video' => 'required|file|mimes:webm,mp4|max:51200', // Max 50MB (karena kompresi tinggi)
        ]);

        $attempt = $request->user()->currentExamAttempt;

        if (!$attempt) {
            return response()->json(['message' => 'Sesi ujian tidak aktif.'], 403);
        }

        // Store video
        $path = $request->file('video')->store('proctoring/recordings', 'public');

        // Log as special evidence
        $log = ProctoringLog::create([
            'exam_attempt_id' => $attempt->id,
            'event_type' => 'full_recording_evidence',
            'severity' => 'high',
            'details' => ['message' => 'Bukti rekaman video webcam karena terdeteksi pelanggaran.'],
            'media_path' => $path,
            'media_type' => 'video',
            'timestamp' => now(),
        ]);

        \App\Models\ProctoringMedia::create([
            'proctoring_log_id' => $log->id,
            'media_url' => $path,
            'media_type' => 'video',
        ]);

        return response()->json(['message' => 'Bukti rekaman berhasil diunggah.']);
    }

    private function forceSubmit($attempt)
    {
        $attempt->update([
            'submitted_at' => now(),
            'status' => 'forced_submitted'
        ]);
        $this->calculateScore($attempt);
    }

    private function calculateScore($attempt)
    {
        \DB::transaction(function () use ($attempt) {
            $answers = ExamAnswer::where('exam_attempt_id', $attempt->id)
                ->with(['question.options' => function($q) {
                    $q->where('is_correct', true);
                }])
                ->get();

            $totalScore = 0;

            foreach ($answers as $answer) {
                $correctOption = $answer->question->options->first();
                
                // Determine correctness
                $isCorrect = $correctOption && $answer->option_id == $correctOption->id;
                
                // Only update if the status changed to avoid redundant writes
                if ($answer->is_correct !== $isCorrect) {
                    $answer->update(['is_correct' => $isCorrect]);
                }

                if ($isCorrect) {
                    $totalScore += $answer->question->points ?? 1;
                }
            }

            $attempt->update(['score' => $totalScore]);
        });
    }

    private function checkUploadRateLimit($attemptId)
    {
        $cacheKey = 'log_upload_' . $attemptId;
        
        if (\Illuminate\Support\Facades\Cache::has($cacheKey)) {
            return true;
        }

        // Lock upload for 10 seconds
        \Illuminate\Support\Facades\Cache::put($cacheKey, true, 10);
        
        return false;
    }
}