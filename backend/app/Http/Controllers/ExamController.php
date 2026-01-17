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

        // 1. Check if user already has an attempt with this code (Resume Scenario)
        $existingAttempt = ExamAttempt::where('user_id', $request->user()->id)
            ->where('access_code_id', $accessCode->id)
            ->latest() // Get the most recent attempt
            ->first();

        $questionsCount = Question::count();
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

        if ($accessCode->usage_limit > 0 && $accessCode->usage_count >= $accessCode->usage_limit) {
            return response()->json(['message' => 'Kuota peserta untuk kode ini sudah penuh.'], 422);
        }

        $questionsCount = Question::count();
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
        $request->validate([
            'code' => 'required|string',
            'device_type' => 'required|string', // desktop or mobile
        ]);

        $user = $request->user();
        $inputCode = strtoupper($request->code);
        $accessCode = AccessCode::where('code', $inputCode)->first();

        if (!$accessCode) {
            return response()->json(['message' => 'Kode akses tidak ditemukan.'], 404);
        }

        // 1. Check for existing attempt (Resume Logic)
        $existingAttempt = ExamAttempt::where('user_id', $user->id)
            ->where('access_code_id', $accessCode->id)
            ->latest() // Get the most recent attempt
            ->first();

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

        // 2. New Attempt Validation
        if ($accessCode->start_at && Carbon::parse($accessCode->start_at)->isFuture()) {
            return response()->json(['message' => 'Ujian belum dimulai.'], 422);
        }

        if ($accessCode->expires_at && Carbon::parse($accessCode->expires_at)->isPast()) {
            return response()->json(['message' => 'Masa pendaftaran ujian telah berakhir.'], 422);
        }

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
        ]);

        // Increment usage count
        $accessCode->increment('usage_count');

        return response()->json([
            'message' => 'Ujian dimulai.',
            'attempt' => $attempt,
            'ends_at' => $endsAt
        ]);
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
                $q->select('id', 'question_id', 'option_text', 'image_url')->inRandomOrder($seed);
            }])
            ->inRandomOrder($seed)
            ->get(); 

        // Get already answered question IDs
        $answeredIds = ExamAnswer::where('exam_attempt_id', $attempt->id)
            ->whereNotNull('option_id')
            ->pluck('option_id', 'question_id'); // Ambil option_id nya juga agar frontend bisa sync

        return response()->json([
            'questions' => $questions,
            'answered_data' => $answeredIds,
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
            $q->select('id', 'question_id', 'option_text', 'image_url')->inRandomOrder();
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
            $attempt->update(['last_heartbeat_at' => now()]);
            return response()->json(['status' => 'alive', 'ends_at' => $attempt->ends_at]);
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

        return response()->json(['message' => 'Jawaban berhasil disimpan.']);
    }

    public function finishExam(Request $request)
    {
        $attempt = $request->user()->currentExamAttempt;

        if (!$attempt) {
            return response()->json(['message' => 'Sesi ujian tidak ditemukan.'], 403);
        }

        $attempt->update([
            'submitted_at' => now(),
            'status' => 'submitted'
        ]);

        // Calculate score (optional here or on-demand)
        $this->calculateScore($attempt);

        return response()->json(['message' => 'Ujian berhasil diselesaikan.', 'score' => $attempt->score]);
    }

    public function logProctoringEvent(Request $request)
    {
        $request->validate([
            'event_type' => 'required|string',
            'severity' => 'required|string',
            'details' => 'nullable|string',
            'media' => 'nullable|file|mimes:jpeg,jpg,png,webm,mp4|max:10240', // Max 10MB
            'media_type' => 'nullable|string',
        ]);

        $attempt = $request->user()->currentExamAttempt;

        if (!$attempt) {
            return response()->json(['message' => 'Sesi ujian tidak aktif.'], 403);
        }

        $mediaPath = null;
        if ($request->hasFile('media')) {
            $folder = $request->media_type === 'video' ? 'proctoring/videos' : 'proctoring/snapshots';
            $mediaPath = $request->file('media')->store($folder, 'public');
        }

        ProctoringLog::create([
            'exam_attempt_id' => $attempt->id,
            'event_type' => $request->event_type,
            'severity' => $request->severity,
            'details' => json_decode($request->details, true) ?? $request->details,
            'media_path' => $mediaPath,
            'media_type' => $request->media_type,
            'timestamp' => now(),
        ]);

        return response()->json(['message' => 'Aktivitas terekam.']);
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
        $answers = ExamAnswer::where('exam_attempt_id', $attempt->id)
            ->with(['question.options' => function($q) {
                $q->where('is_correct', true);
            }])
            ->get();

        $totalScore = 0;

        foreach ($answers as $answer) {
            $correctOption = $answer->question->options->first();

            if ($correctOption && $answer->option_id == $correctOption->id) {
                $totalScore += $answer->question->points ?? 1;
                $answer->update(['is_correct' => true]);
            } else {
                $answer->update(['is_correct' => false]);
            }
        }

        $attempt->update(['score' => $totalScore]);
    }
}