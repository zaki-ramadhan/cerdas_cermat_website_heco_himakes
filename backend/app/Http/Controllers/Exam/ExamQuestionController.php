<?php

namespace App\Http\Controllers\Exam;

use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Models\ExamAnswer;
use App\Models\ProctoringLog;
use App\Services\ExamService;
use App\Support\ExamQuestionOrderBuilder;
use App\Support\ProctoringEventCatalog;
use Illuminate\Http\Request;

class ExamQuestionController extends Controller
{
    protected $examService;

    public function __construct(ExamService $examService)
    {
        $this->examService = $examService;
    }

    public function index(Request $request)
    {
        $attempt = $request->user()->currentExamAttempt;
        if (!$attempt) return response()->json(['message' => 'Sesi tidak ditemukan.'], 403);

        if ($request->header('X-Session-Token') !== $attempt->session_token) {
            return response()->json(['message' => 'Sesi tidak valid.'], 403);
        }

        if (now()->gt($attempt->ends_at)) {
            $this->examService->forceSubmit($attempt);
            return response()->json(['message' => 'Waktu habis.'], 403);
        }

        $questionIds = $attempt->question_order ?? [];
        if (empty($questionIds)) {
            $questionIds = ExamQuestionOrderBuilder::build(60);
            $attempt->update(['question_order' => $questionIds]);
        }

        $answeredData = ExamAnswer::where('exam_attempt_id', $attempt->id)
            ->whereNotNull('option_id')
            ->pluck('option_id', 'question_id');

        $flaggedQuestionIds = ExamAnswer::where('exam_attempt_id', $attempt->id)
            ->where('is_flagged', true)
            ->pluck('question_id')
            ->values();

        $violationCount = ProctoringLog::where('exam_attempt_id', $attempt->id)
            ->whereNotIn('event_type', ProctoringEventCatalog::excludedFromViolationCount())
            ->count();

        return response()->json([
            'question_ids' => $questionIds,
            'answered_data' => $answeredData,
            'flagged_question_ids' => $flaggedQuestionIds,
            'violation_count' => $violationCount,
            'is_simulation' => (bool) $attempt->is_simulation,
            'device_type' => $attempt->device_type ?? 'desktop',
            'absent_seconds' => $attempt->violation_started_at ? now()->diffInSeconds($attempt->violation_started_at) : 0,
            'ends_at' => $attempt->ends_at,
            'remaining_seconds' => $this->examService->getRemainingSeconds($attempt)
        ]);
    }

    public function show(Request $request, $id)
    {
        $attempt = $request->user()->currentExamAttempt;
        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['message' => 'Tidak ada sesi aktif.'], 403);
        }

        if ($request->header('X-Session-Token') !== $attempt->session_token) {
            return response()->json(['message' => 'Sesi tidak valid.'], 403);
        }

        $question = Question::with(['category', 'options' => function ($q) use ($attempt) {
            $q->select('id', 'question_id', 'option_text')->inRandomOrder($attempt->id);
        }])->findOrFail($id);

        return response()->json($question);
    }

    public function submitAnswer(Request $request)
    {
        $request->validate([
            'question_id' => 'required|exists:questions,id',
            'option_id' => 'nullable|exists:options,id',
            'is_flagged' => 'nullable|boolean',
        ]);

        $attempt = $request->user()->currentExamAttempt;
        if (!$attempt || $attempt->status !== 'in_progress') return response()->json(['message' => 'Sesi tidak aktif.'], 403);

        if ($request->header('X-Session-Token') !== $attempt->session_token) {
            return response()->json(['message' => 'Sesi tidak valid.'], 403);
        }

        if (now()->gt($attempt->ends_at)) {
            $this->examService->forceSubmit($attempt);
            return response()->json(['message' => 'Waktu habis.'], 403);
        }

        if ($request->option_id) {
            $isValidOption = \App\Models\Option::where('id', $request->option_id)
                ->where('question_id', $request->question_id)
                ->exists();
            if (!$isValidOption) return response()->json(['message' => 'Pilihan tidak valid.'], 422);
        }

        $update = ['option_id' => $request->option_id];
        if ($request->has('is_flagged')) {
            $update['is_flagged'] = (bool) $request->input('is_flagged');
        }

        ExamAnswer::updateOrCreate(
            ['exam_attempt_id' => $attempt->id, 'question_id' => $request->question_id],
            $update
        );

        return response()->json([
            'message' => 'Jawaban disimpan.',
            'remaining_seconds' => $this->examService->getRemainingSeconds($attempt)
        ]);
    }

    public function toggleFlag(Request $request)
    {
        $request->validate([
            'question_id' => 'required|exists:questions,id',
            'is_flagged' => 'required|boolean',
        ]);

        $attempt = $request->user()->currentExamAttempt;
        if (!$attempt || $attempt->status !== 'in_progress') return response()->json(['message' => 'Sesi tidak aktif.'], 403);

        if ($request->header('X-Session-Token') !== $attempt->session_token) {
            return response()->json(['message' => 'Sesi tidak valid.'], 403);
        }

        if (now()->gt($attempt->ends_at)) {
            $this->examService->forceSubmit($attempt);
            return response()->json(['message' => 'Waktu habis.'], 403);
        }

        ExamAnswer::updateOrCreate(
            ['exam_attempt_id' => $attempt->id, 'question_id' => $request->question_id],
            ['is_flagged' => (bool) $request->input('is_flagged')]
        );

        return response()->json([
            'message' => 'Flag diperbarui.',
            'remaining_seconds' => $this->examService->getRemainingSeconds($attempt)
        ]);
    }
}
