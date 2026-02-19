<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Jobs\SendExamResultsJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ExamResultController extends Controller
{
    public function index(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 10);
            $search  = $request->query('search');
            $sortKey = $request->query('sort_key', 'score');
            $sortDir = $request->query('sort_dir', 'desc');
            $status  = $request->query('status', 'all');
            $violationStatus = $request->query('violation_status', 'all');
            $categoryId = $request->query('category_id', 'all');

            $query = ExamAttempt::whereIn('status', ['submitted', 'forced_submitted', 'cheated'])
                ->with(['user:id,name,email'])
                ->withCount(['answers as correct_count' => fn($q) => $q->where('is_correct', true)])
                ->withCount(['proctoringLogs as violations_count' => function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                }]);

            if ($search) {
                $query->where(function($q) use ($search) {
                    $q->whereHas('user', fn($sq) => $sq->where('name', 'like', "%{$search}%"))
                      ->orWhereHas('user', fn($sq) => $sq->where('email', 'like', "%{$search}%"));
                });
            }

            if ($categoryId && $categoryId !== 'all') {
                $query->whereHas('answers.question', function($q) use ($categoryId) {
                    $q->where('category_id', $categoryId);
                });
            }

            if ($violationStatus === 'has_violation') {
                $query->whereHas('proctoringLogs', function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                });
            } elseif ($violationStatus === 'no_violation') {
                $query->whereDoesntHave('proctoringLogs', function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                });
            }

            if ($sortKey === 'score_desc') { $sortKey = 'score'; $sortDir = 'desc'; }
            if ($sortKey === 'score_asc') { $sortKey = 'score'; $sortDir = 'asc'; }
            if ($sortKey === 'duration_desc') { $sortKey = 'duration'; $sortDir = 'desc'; }
            if ($sortKey === 'duration_asc') { $sortKey = 'duration'; $sortDir = 'asc'; }
            if ($sortKey === 'violation_desc') { $sortKey = 'violations_count'; $sortDir = 'desc'; }
            if ($sortKey === 'violation_asc') { $sortKey = 'violations_count'; $sortDir = 'asc'; }
            if ($sortKey === 'name_desc') { $sortKey = 'name'; $sortDir = 'desc'; }
            if ($sortKey === 'name_asc') { $sortKey = 'name'; $sortDir = 'asc'; }

            $query->applySort($sortKey, $sortDir, [
                'name' => fn($q, $dir) => $q->join('users', 'exam_attempts.user_id', '=', 'users.id')->orderBy('users.name', $dir)->select('exam_attempts.*'),
                'duration' => fn($q, $dir) => $q->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ' . $dir),
                'score' => fn($q, $dir) => $q->orderBy('score', $dir)->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ASC'),
                'violations_count' => fn($q, $dir) => $q->orderBy('violations_count', $dir),
                'submitted_at' => 'submitted_at',
                'newest' => 'submitted_at',
                'oldest' => fn($q, $dir) => $q->orderBy('submitted_at', 'asc'),
            ]);

            $query->orderBy('exam_attempts.id', 'asc');

            $dbQuestionCount = \App\Models\Question::count();
            $intendedTotalQuestions = min($dbQuestionCount, 60);

            $results = $query->paginate($perPage);
            $results->getCollection()->transform(function ($item) use ($intendedTotalQuestions) {
                $item->duration_minutes = $item->started_at && $item->submitted_at ? round($item->started_at->diffInSeconds($item->submitted_at) / 60, 1) : 0;
                
                $item->total_questions = $intendedTotalQuestions;
                if (isset($item->rank_position)) {
                    $item->rank = $item->rank_position;
                }
                return $item;
            });

            return response()->json($results);
        } catch (\Exception $e) {
            Log::error('Results Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal'], 500);
        }
    }

    public function show($id)
    {
        try {
            $result = ExamAttempt::with([
                'user:id,name,email',
                'proctoringLogs.media'
            ])->findOrFail($id);

            return response()->json($result);
        } catch (\Exception $e) {
            Log::error('ExamResult Detail Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat detail hasil ujian'], 500);
        }
    }

    public function reset($id)
    {
        DB::transaction(function () use ($id) {
            $at = ExamAttempt::findOrFail($id);
            $at->answers()->delete();
            $at->proctoringLogs()->delete();
            $at->delete();
        });

        // Refresh global dashboard stats
        (new \App\Http\Controllers\Admin\DashboardController())->broadcastStats();

        return response()->json(['message' => 'Hasil ujian berhasil direset']);
    }

    public function sendBatchResults()
    {
        SendExamResultsJob::dispatch();
        return response()->json(['message' => 'Proses pengiriman hasil ujian dimulai.']);
    }

    public function export()
    {
        // Placeholder for export logic
    }
}
