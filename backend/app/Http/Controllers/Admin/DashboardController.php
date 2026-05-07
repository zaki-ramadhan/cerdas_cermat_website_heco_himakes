<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Question;
use App\Models\ExamAttempt;
use App\Models\ActivityLog;
use App\Models\AccessCode;
use App\Support\ProctoringEventCatalog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use App\Events\DashboardStatsUpdated;

class DashboardController extends Controller
{
    public function getDashboardStats(Request $request)
    {
        $isSuperAdmin = $request->user()->role === 'super_admin';

        if ($request->query('refresh')) {
            $this->clearCache($isSuperAdmin);
        }

        return response()->json($this->calculateStats($isSuperAdmin));
    }

    private function calculateStats($isSuperAdmin = false)
    {
        $cacheKey = $isSuperAdmin ? 'admin_dashboard_stats_sa' : 'admin_dashboard_stats';

        return Cache::remember($cacheKey, 30, function () use ($isSuperAdmin) {
            $stats = DB::table('exam_attempts')
                ->whereNull('deleted_at')
                ->where('is_simulation', false)
                ->selectRaw("
                    COUNT(*) as total_attempts,
                    SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as active_exams,
                    SUM(CASE WHEN status IN ('submitted', 'forced_submitted', 'cheated') THEN 1 ELSE 0 END) as completed_exams,
                    AVG(CASE WHEN status IN ('submitted', 'forced_submitted', 'cheated') THEN score ELSE NULL END) as avg_score
                ")
                ->first();

            $violationCount = ExamAttempt::where('is_simulation', false)->whereHas('proctoringLogs', function ($q) {
                $q->whereNotIn('event_type', ProctoringEventCatalog::excludedFromViolationCount());
            })->count();

            $baseStats = [
                'total_participants' => User::where('role', 'user')->count(),
                'active_exams'       => (int) ($stats->active_exams ?? 0),
                'completed_exams'    => (int) ($stats->completed_exams ?? 0),
                'total_questions'    => Question::count(),
                'total_access_codes' => AccessCode::count(),
                'violation_count'    => (int) $violationCount,
                'average_score'      => round((float) ($stats->avg_score ?? 0), 1),
                'total_logs'         => ActivityLog::adminActors()->count(),
                'recent_logs'        => ActivityLog::adminActors()->with('user:id,name,role,deleted_at')->latest('id')->take(5)->get(),
                'total_admins'       => User::where('role', 'admin')->count(),
                'total_super_admins' => User::where('role', 'super_admin')->count(),
            ];

            return $baseStats;
        });
    }

    public function getQueueStatus()
    {
        $failed = DB::table('failed_jobs')->count();
        $pending = DB::table('jobs')->count();

        return response()->json([
            'active_jobs' => $pending,
            'pending' => $pending,
            'failed' => $failed,
            'status' => $failed > 0 ? 'warning' : ($pending > 0 ? 'processing' : 'idle')
        ]);
    }

    public function getNotifications()
    {
        return response()->json([
            'unread_count' => 0,
            'items' => [],
            'notifications' => []
        ]);
    }

    public function markNotificationsRead()
    {
        return response()->json([
            'message' => 'Tidak ada notifikasi tersimpan untuk ditandai sudah dibaca.',
            'unread_count' => 0,
        ]);
    }

    public function ping()
    {
        return response()->json(['status' => 'pong', 'timestamp' => now()]);
    }

    public function broadcastStats()
    {
        $this->clearCache(true);
        $this->clearCache(false);

        broadcast(new DashboardStatsUpdated($this->calculateStats(true), true));
        broadcast(new DashboardStatsUpdated($this->calculateStats(false), false));
    }

    private function clearCache($isSuperAdmin)
    {
        Cache::forget($isSuperAdmin ? 'admin_dashboard_stats_sa' : 'admin_dashboard_stats');
    }
}
