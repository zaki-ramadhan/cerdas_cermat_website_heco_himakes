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

            // 1. Base Query with optimized select for rank calculation
            // We use a subquery to calculate rank in SQL to avoid N+1 and large memory usage
            $query = ExamAttempt::whereIn('status', ['submitted', 'forced_submitted', 'cheated'])
                ->with(['user:id,name,email'])
                ->select('*')
                ->selectRaw("
                    (SELECT COUNT(*) + 1 
                     FROM exam_attempts ea 
                     WHERE ea.status IN ('submitted', 'forced_submitted', 'cheated') 
                     AND (ea.score > exam_attempts.score 
                          OR (ea.score = exam_attempts.score 
                              AND ea.submitted_at < exam_attempts.submitted_at))
                    ) as calculated_rank
                ")
                ->withCount(['answers as correct_count' => fn($q) => $q->where('is_correct', true)])
                ->withCount(['proctoringLogs as violations_count' => function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                }]);

            // 2. Filters
            if ($search) {
                $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            }

            if ($violationStatus === 'has_violation') {
                $query->whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']));
            } elseif ($violationStatus === 'no_violation') {
                $query->whereDoesntHave('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']));
            }

            // 3. Sorting (Using Scope or manual)
            $query->applySort($sortKey, $sortDir, [
                'name' => fn($q, $dir) => $q->join('users', 'exam_attempts.user_id', '=', 'users.id')->orderBy('users.name', $dir)->select('exam_attempts.*'),
                'duration' => fn($q, $dir) => $q->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ' . $dir),
                'score' => fn($q, $dir) => $q->orderBy('score', $dir)->orderBy('submitted_at', 'asc'),
                'violations' => fn($q, $dir) => $q->orderBy('violations_count', $dir),
            ]);

            $results = $query->paginate($perPage);

            // 4. Transform for Frontend
            $results->getCollection()->transform(function ($item) {
                $item->duration_minutes = $item->started_at && $item->submitted_at ? round($item->started_at->diffInSeconds($item->submitted_at) / 60, 1) : 0;
                $item->rank = $item->calculated_rank;
                $item->total_questions = is_array($item->question_order) ? count($item->question_order) : 60;
                return $item;
            });

            return response()->json($results);
        } catch (\Exception $e) {
            Log::error('Results Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat hasil ujian'], 500);
        }
    }

    public function show($id)
    {
        try {
            return response()->json(ExamAttempt::with(['user:id,name,email', 'proctoringLogs.media'])->findOrFail($id));
        } catch (\Exception $e) {
            Log::error('ExamResult Detail Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat detail hasil'], 500);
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

        (new \App\Http\Controllers\Admin\DashboardController())->broadcastStats();
        return response()->json(['message' => 'Hasil ujian berhasil direset']);
    }

    public function sendBatchResults()
    {
        SendExamResultsJob::dispatch();
        return response()->json(['message' => 'Proses pengiriman hasil ujian dimulai.']);
    }
}
