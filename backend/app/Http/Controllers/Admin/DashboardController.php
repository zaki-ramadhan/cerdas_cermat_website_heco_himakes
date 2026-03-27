<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Question;
use App\Models\ExamAttempt;
use App\Models\ActivityLog;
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
            // Gunakan Query Builder untuk performa optimal pada statistik utama
            $stats = DB::table('exam_attempts')
                ->whereNull('deleted_at')
                ->selectRaw("
                    COUNT(*) as total_attempts,
                    SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as active_exams,
                    SUM(CASE WHEN status IN ('submitted', 'forced_submitted', 'cheated') THEN 1 ELSE 0 END) as completed_exams,
                    AVG(CASE WHEN status IN ('submitted', 'forced_submitted', 'cheated') THEN score ELSE NULL END) as avg_score
                ")
                ->first();

            // Sinkronisasi Perhitungan Pelanggaran dengan Halaman Ringkasan Pelanggaran (Proctoring Summary)
            // Menghitung berapa banyak peserta/upaya yang memiliki log pelanggaran valid (bukan snapshot rutin)
            $violationCount = ExamAttempt::whereHas('proctoringLogs', function ($q) {
                $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
            })->count();

            $baseStats = [
                'total_participants' => User::where('role', 'user')->count(),
                'active_exams'       => (int) ($stats->active_exams ?? 0),
                'completed_exams'    => (int) ($stats->completed_exams ?? 0),
                'total_questions'    => Question::count(),
                'violation_count'    => (int) $violationCount,
                'average_score'      => round((float) ($stats->avg_score ?? 0), 1),
            ];

            if ($isSuperAdmin) {
                $baseStats['total_admins'] = User::where('role', 'admin')->count();
                $baseStats['total_logs']   = DB::table('activity_logs')->count();
                $baseStats['recent_logs']  = ActivityLog::with('user:id,name')->latest('id')->take(5)->get();
            }

            return $baseStats;
        });
    }

    public function getQueueStatus()
    {
        $failed = DB::table('failed_jobs')->count();
        $pending = DB::table('jobs')->count();

        return response()->json([
            'pending' => $pending,
            'failed' => $failed,
            'status' => $failed > 0 ? 'warning' : ($pending > 0 ? 'processing' : 'idle')
        ]);
    }

    public function getNotifications()
    {
        $user = auth()->user();
        return response()->json([
            'unread_count' => 0,
            'notifications' => []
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
