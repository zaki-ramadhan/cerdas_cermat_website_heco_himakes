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
            $categoryId = $request->query('category_id', 'all');

            $query = ExamAttempt::whereIn('status', ['submitted', 'forced_submitted', 'cheated'])
                ->with(['user:id,name,email'])
                ->withCount(['answers as correct_count' => fn($q) => $q->where('is_correct', true)])
                ->withCount(['proctoringLogs as violations_count' => function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                }]);

            if ($search) $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%"));

            if ($categoryId && $categoryId !== 'all') {
                $query->whereHas('answers.question', function($q) use ($categoryId) {
                    $q->where('category_id', $categoryId);
                });
            }

            if ($status === 'clean') {
                $query->whereDoesntHave('proctoringLogs', function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                });
            } elseif ($status === 'violation') {
                $query->whereHas('proctoringLogs', function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                });
            }

            // Normalisasi Sort Key dari Frontend
            if ($sortKey === 'score_desc') { $sortKey = 'score'; $sortDir = 'desc'; }
            if ($sortKey === 'score_asc') { $sortKey = 'score'; $sortDir = 'asc'; }
            if ($sortKey === 'duration_desc') { $sortKey = 'duration'; $sortDir = 'desc'; }
            if ($sortKey === 'duration_asc') { $sortKey = 'duration'; $sortDir = 'asc'; }
            if ($sortKey === 'violation_desc') { $sortKey = 'violations_count'; $sortDir = 'desc'; }
            if ($sortKey === 'violation_asc') { $sortKey = 'violations_count'; $sortDir = 'asc'; }
            if ($sortKey === 'name_desc') { $sortKey = 'name'; $sortDir = 'desc'; }
            if ($sortKey === 'name_asc') { $sortKey = 'name'; $sortDir = 'asc'; }

            $rankSub = ExamAttempt::query()
                ->from('exam_attempts as ea2')
                ->selectRaw('COUNT(*) + 1')
                ->whereIn('ea2.status', ['submitted', 'forced_submitted', 'cheated'])
                ->where(function ($q) {
                    $q->whereColumn('ea2.score', '>', 'exam_attempts.score')
                        ->orWhere(function ($q2) {
                            $q2->whereColumn('ea2.score', '=', 'exam_attempts.score')
                                ->whereRaw('TIMESTAMPDIFF(SECOND, ea2.started_at, ea2.submitted_at) < TIMESTAMPDIFF(SECOND, exam_attempts.started_at, exam_attempts.submitted_at)');
                        })
                        ->orWhere(function ($q3) {
                            $q3->whereColumn('ea2.score', '=', 'exam_attempts.score')
                                ->whereRaw('TIMESTAMPDIFF(SECOND, ea2.started_at, ea2.submitted_at) = TIMESTAMPDIFF(SECOND, exam_attempts.started_at, exam_attempts.submitted_at)')
                                ->whereColumn('ea2.submitted_at', '<', 'exam_attempts.submitted_at');
                        });
                });

            if ($search) {
                $rankSub->join('users as u2', 'ea2.user_id', '=', 'u2.id')
                    ->where('u2.name', 'like', "%{$search}%");
            }

            $query->selectSub($rankSub, 'rank_position');

            if ($sortKey === 'name') {
                $query->join('users', 'exam_attempts.user_id', '=', 'users.id')
                    ->orderBy('users.name', $sortDir)
                    ->orderBy('exam_attempts.score', 'desc')
                    ->orderBy('exam_attempts.id', 'asc')
                    ->select('exam_attempts.*');
            } elseif ($sortKey === 'duration') {
                $query->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ' . $sortDir)
                    ->orderBy('score', 'desc')
                    ->orderBy('exam_attempts.id', 'asc');
            } elseif ($sortKey === 'score') {
                $query->orderBy('score', $sortDir)
                    ->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ASC')
                    ->orderBy('submitted_at', 'ASC')
                    ->orderBy('exam_attempts.id', 'asc');
            } elseif ($sortKey === 'violations_count') {
                $query->orderBy('violations_count', $sortDir)
                    ->orderBy('score', 'desc')
                    ->orderBy('exam_attempts.id', 'asc');
            } else {
                $column = match ($sortKey) {
                    'newest', 'latest', 'submitted_at' => 'submitted_at',
                    'oldest' => 'submitted_at',
                    default => 'submitted_at'
                };
                $query->orderBy($column, $sortKey === 'oldest' ? 'asc' : $sortDir)
                      ->orderBy('exam_attempts.id', 'asc');
            }

            // Hitung total soal di bank soal (maksimal 60 sesuai logika ExamQuestionController)
            $dbQuestionCount = \App\Models\Question::count();
            $intendedTotalQuestions = min($dbQuestionCount, 60);

            $results = $query->paginate($perPage);
            $results->getCollection()->transform(function ($item) use ($intendedTotalQuestions) {
                // Simpan nilai durasi menit untuk tampilan tabel
                $item->duration_minutes = $item->started_at && $item->submitted_at ? round($item->started_at->diffInSeconds($item->submitted_at) / 60, 1) : 0;
                
                // Pastikan total_questions terisi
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
