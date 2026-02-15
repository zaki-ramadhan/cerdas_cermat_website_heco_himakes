<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ProctoringController extends Controller
{
    public function index(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 20);
            $search = $request->query('search');
            $status = $request->query('status', 'all');
            $sortKey = $request->query('sort_key', 'created_at');
            $sortDir = $request->query('sort_dir', 'desc');

            $query = ProctoringLog::with(['attempt.user:id,name,email', 'media']);

            if ($search) {
                $query->whereHas('attempt.user', fn($u) => $u->where('name', 'like', "%{$search}%"));
            }

            if ($status !== 'all') {
                $query->where('event_type', $status);
            }

            if ($sortKey === 'name') {
                $query->join('exam_attempts', 'proctoring_logs.exam_attempt_id', '=', 'exam_attempts.id')
                    ->join('users', 'exam_attempts.user_id', '=', 'users.id')
                    ->orderBy('users.name', $sortDir)
                    ->select('proctoring_logs.*');
            } else {
                $query->orderBy($sortKey, $sortDir);
            }

            return response()->json($query->paginate($perPage));
        } catch (\Exception $e) {
            Log::error('Proctoring Logs Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat log proctoring'], 500);
        }
    }

    public function summary(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 10);
            $search = $request->query('search');
            $sortKey = $request->query('sort_key', 'updated_at');
            $sortDir = $request->query('sort_dir', 'desc');

            $query = ExamAttempt::whereHas(
                'proctoringLogs',
                fn($q) =>
                $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])
            )
                ->with(['user:id,name,email'])
                ->withCount([
                    'proctoringLogs as violations_count' => fn($q) =>
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])
                ]);

            if ($search) {
                $query->whereHas('user', fn($u) => $u->where('name', 'like', "%{$search}%"));
            }

            if ($sortKey === 'name') {
                $query->join('users', 'exam_attempts.user_id', '=', 'users.id')
                    ->orderBy('users.name', $sortDir)
                    ->select('exam_attempts.*');
            } else {
                $query->orderBy($sortKey, $sortDir);
            }

            return response()->json($query->paginate($perPage));
        } catch (\Exception $e) {
            Log::error('Proctoring Summary Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat ringkasan pelanggaran'], 500);
        }
    }

    public function export()
    {
        // Placeholder for export logic
    }
}
