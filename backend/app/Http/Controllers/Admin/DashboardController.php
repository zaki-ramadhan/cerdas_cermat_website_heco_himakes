<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ExamAttempt;
use App\Models\Question;
use App\Models\ProctoringLog;
use App\Models\ActivityLog;
use App\Events\DashboardStatsUpdated;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function getDashboardStats(Request $request)
    {
        try {
            $isSuperAdmin = $request->user()->role === 'super_admin';
            return response()->json($this->calculateStats($isSuperAdmin));
        } catch (\Exception $e) {
            Log::error('DashboardStats Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal'], 500);
        }
    }

    /**
     * Menyiarkan statistik terbaru ke seluruh Admin secara real-time.
     */
    public function broadcastStats()
    {
        try {
            // Kita siarkan versi Super Admin karena mencakup semua data
            $stats = $this->calculateStats(true);
            broadcast(new DashboardStatsUpdated($stats));
        } catch (\Exception $e) {
            Log::error('BroadcastStats Error: ' . $e->getMessage());
        }
    }

    /**
     * Logika inti perhitungan statistik dashboard.
     */
    private function calculateStats($isSuperAdmin = false)
    {
        $cacheKey = $isSuperAdmin ? 'admin_dashboard_stats_sa' : 'admin_dashboard_stats';

        return Cache::remember($cacheKey, 10, function () use ($isSuperAdmin) {
            $baseStats = [
                'total_participants' => User::where('role', 'user')->count(),
                'active_exams'       => ExamAttempt::where('status', 'in_progress')->count(),
                'completed_exams'    => ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->count(),
                'total_questions'    => Question::count(),
                'violation_count'    => ExamAttempt::where('has_violation', true)->count(),
                'average_score'      => round(ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->avg('score') ?? 0, 1),
            ];

            if ($isSuperAdmin) {
                $baseStats['total_admins'] = User::where('role', 'admin')->count();
                $baseStats['total_logs']   = ActivityLog::count();
                $baseStats['recent_logs']  = ActivityLog::with('user:id,name')->latest()->take(5)->get();
            }

            return $baseStats;
        });
    }

    public function getNotifications(Request $request)
    {
        $cacheKey = 'admin_' . $request->user()->id . '_last_read_log_id';
        $lastReadLogId = Cache::get($cacheKey, 0);

        // Fetch from cache or DB to reduce load from 30s polling
        $logs = Cache::remember('admin_recent_violations', 15, function() {
            return ProctoringLog::with('attempt.user:id,name')
                ->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])
                ->where('created_at', '>=', now()->subHours(24))
                ->latest('id')
                ->take(10)
                ->get();
        });

        $notifications = $logs->map(function ($log) use ($lastReadLogId) {
            $user = $log->attempt->user->name ?? 'Peserta';
            $title = "Pelanggaran Peserta";
            $msg = match ($log->event_type) {
                'tab_switch' => "$user meninggalkan halaman ujian.",
                'window_blur' => "$user membuka aplikasi lain.",
                'multiple_faces' => "Terdeteksi lebih dari satu orang di kamera $user.",
                'no_face' => "Wajah $user hilang dari kamera.",
                'fullscreen_exit' => "$user keluar dari mode layar penuh.",
                default => "Aktivitas mencurigakan terdeteksi dari $user."
            };

            return [
                'id' => $log->id,
                'title' => $title,
                'message' => $msg,
                'time' => $log->created_at->toISOString(),
                'isNew' => $log->id > $lastReadLogId,
                'is_read' => $log->id <= $lastReadLogId,
                'type' => 'violation',
                'url' => '/admin/violations'
            ];
        });

        return response()->json([
            'items' => $notifications,
            'unread_count' => $notifications->where('isNew', true)->count()
        ]);
    }

    public function markNotificationsRead(Request $request)
    {
        $cacheKey = 'admin_' . $request->user()->id . '_last_read_log_id';
        $latestLogId = ProctoringLog::whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])
            ->max('id') ?? 0;

        Cache::put($cacheKey, $latestLogId, now()->addDays(30));
        return response()->json(['message' => 'Ok']);
    }

    public function getQueueStatus()
    {
        return response()->json(['active_jobs' => DB::table('jobs')->count()]);
    }

    public function ping()
    {
        return response()->json(['message' => 'Ok']);
    }
}
