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

        $accessCode = AccessCode::where('code', $request->code)
            ->where('is_used', false)
            ->where(function ($query) {
                $query->whereNull('expires_at')
                      ->orWhere('expires_at', '>', now());
            })
            ->first();

        if (!$accessCode) {
            return response()->json(['message' => 'Invalid or expired access code'], 422);
        }

        if ($accessCode->user_id && $accessCode->user_id !== $request->user()->id) {
            return response()->json(['message' => 'This code is locked to another user'], 403);
        }

        return response()->json(['message' => 'Code valid', 'code_id' => $accessCode->id]);
    }

    public function startExam(Request $request)
    {
        $request->validate([
            'code' => 'required|string',
            'device_type' => 'required|string', // desktop or mobile
        ]);

        $user = $request->user();

        // Check if user already has an attempt
        if ($user->examAttempt) {
            return response()->json(['message' => 'You have already started or finished your exam'], 403);
        }

        $accessCode = AccessCode::where('code', $request->code)
            ->where('is_used', false)
            ->firstOrFail();

        // Duration should probably be configurable, let's say 60 minutes for now
        $durationMinutes = 60;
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

        // Mark access code as used and lock to user
        $accessCode->update([
            'is_used' => true,
            'user_id' => $user->id
        ]);

        return response()->json([
            'message' => 'Exam started',
            'attempt' => $attempt,
            'ends_at' => $endsAt
        ]);
    }

    public function getQuestions(Request $request)
    {
        $attempt = $request->user()->examAttempt;

        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['message' => 'No active exam attempt found'], 403);
        }

        if (now()->gt($attempt->ends_at)) {
            $this->forceSubmit($attempt);
            return response()->json(['message' => 'Exam time has expired'], 403);
        }

        // Return questions with options (hide is_correct)
        $questions = Question::with(['options' => function ($query) {
            $query->select('id', 'question_id', 'option_text');
        }])->get();

        return response()->json($questions);
    }

    public function submitAnswer(Request $request)
    {
        $request->validate([
            'question_id' => 'required|exists:questions,id',
            'option_id' => 'nullable|exists:options,id',
        ]);

        $attempt = $request->user()->examAttempt;

        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['message' => 'No active exam attempt'], 403);
        }

        if (now()->gt($attempt->ends_at)) {
            $this->forceSubmit($attempt);
            return response()->json(['message' => 'Exam time has expired'], 403);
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

        return response()->json(['message' => 'Answer saved']);
    }

    public function finishExam(Request $request)
    {
        $attempt = $request->user()->examAttempt;

        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['message' => 'No active exam attempt'], 403);
        }

        $attempt->update([
            'submitted_at' => now(),
            'status' => 'submitted'
        ]);

        // Calculate score (optional here or on-demand)
        $this->calculateScore($attempt);

        return response()->json(['message' => 'Exam finished successfully', 'score' => $attempt->score]);
    }

    public function logProctoringEvent(Request $request)
    {
        $request->validate([
            'event_type' => 'required|string',
            'severity' => 'required|string',
            'details' => 'nullable|array',
        ]);

        $attempt = $request->user()->examAttempt;

        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['message' => 'No active exam attempt'], 403);
        }

        ProctoringLog::create([
            'exam_attempt_id' => $attempt->id,
            'event_type' => $request->event_type,
            'severity' => $request->severity,
            'details' => $request->details,
            'timestamp' => now(),
        ]);

        return response()->json(['message' => 'Event logged']);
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
        $answers = ExamAnswer::where('exam_attempt_id', $attempt->id)->get();
        $totalScore = 0;

        foreach ($answers as $answer) {
            $correctOption = \App\Models\Option::where('question_id', $answer->question_id)
                ->where('is_correct', true)
                ->first();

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