<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Question;
use App\Models\ExamAttempt;
use App\Models\ActivityLog;
use App\Models\AccessCode;
use App\Models\ProctoringLog;
use App\Support\ProctoringEventCatalog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Events\DashboardStatsUpdated;
use Illuminate\Support\Str;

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

    public function getNotifications(Request $request)
    {
        $user = $request->user();
        $readAt = $user?->notifications_read_at;
        $isSuperAdmin = $user?->role === 'super_admin';

        $violationItems = ProctoringLog::query()
            ->with(['attempt.user:id,name'])
            ->whereHas('attempt', fn ($query) => $query->where('is_simulation', false))
            ->whereNotIn('event_type', ProctoringEventCatalog::excludedFromViolationCount())
            ->latest('id')
            ->take(6)
            ->get()
            ->map(function (ProctoringLog $log) use ($readAt) {
                $participantName = $log->attempt?->user?->name ?? 'Peserta';
                $createdAt = $log->created_at ?? now();

                return [
                    'id' => "violation-{$log->id}",
                    'type' => 'violation',
                    'title' => 'Pelanggaran Terdeteksi',
                    'message' => "{$participantName} terdeteksi melakukan {$this->formatViolationLabel($log->event_type)}.",
                    'url' => '/admin/violations',
                    'time' => $createdAt->toISOString(),
                    'sort_at' => $createdAt,
                    'is_read' => false,
                ];
            });

        $activityQuery = ActivityLog::query()
            ->adminActors()
            ->with('user:id,name,role')
            ->latest('id');

        if (!$isSuperAdmin) {
            $activityQuery->where('user_id', $user?->id);
        }

        $activityItems = $activityQuery
            ->take($isSuperAdmin ? 8 : 6)
            ->get()
            ->map(function (ActivityLog $log) {
                $createdAt = $log->created_at ?? now();
                $details = $this->decodeActivityDetails($log->details);

                return [
                    'id' => "activity-{$log->id}",
                    'type' => 'activity',
                    'title' => $this->formatActivityTitle($log, $details),
                    'message' => $this->formatActivityMessage($log, $details),
                    'url' => $this->buildActivityLogUrl($log, $details),
                    'time' => $createdAt->toISOString(),
                    'sort_at' => $createdAt,
                    'is_read' => false,
                ];
            });

        $items = $violationItems
            ->concat($activityItems)
            ->sortByDesc('sort_at')
            ->filter(fn (array $item) => !$readAt || $item['sort_at']->gt($readAt))
            ->take(12)
            ->map(function (array $item) {
                unset($item['sort_at']);
                return $item;
            })
            ->values();

        return response()->json([
            'unread_count' => $items->where('is_read', false)->count(),
            'items' => $items,
            'notifications' => $items,
        ]);
    }

    public function markNotificationsRead(Request $request)
    {
        $request->user()?->forceFill([
            'notifications_read_at' => now(),
        ])->save();

        return response()->json([
            'message' => 'Notifikasi ditandai sudah dibaca.',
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

        try {
            broadcast(new DashboardStatsUpdated($this->calculateStats(true), true));
            broadcast(new DashboardStatsUpdated($this->calculateStats(false), false));
        } catch (\Throwable $e) {
            Log::warning('Dashboard stats broadcast failed', [
                'message' => $e->getMessage(),
            ]);
        }
    }

    private function clearCache($isSuperAdmin)
    {
        Cache::forget($isSuperAdmin ? 'admin_dashboard_stats_sa' : 'admin_dashboard_stats');
    }

    private function formatViolationLabel(?string $eventType): string
    {
        if (!$eventType) {
            return 'aktivitas mencurigakan';
        }

        return ProctoringEventCatalog::friendlyLabels()[$eventType]
            ?? str($eventType)->replace('_', ' ')->lower()->value();
    }

    private function formatActivityTitle(ActivityLog $log, ?array $details = null): string
    {
        $action = strtoupper((string) $log->action);
        $targetLabel = $this->humanizeActivityTarget($log->target);

        return match ($action) {
            'LOGIN' => 'Admin Masuk',
            'LOGOUT' => 'Admin Keluar',
            'SEND' => "Kirim {$targetLabel}",
            'EXPORT' => 'Data Diekspor',
            'CREATED', 'MENAMBAH' => "{$targetLabel} Ditambahkan",
            'UPDATED', 'MENGUBAH' => "{$targetLabel} Diubah",
            'DELETED', 'MENGHAPUS' => "{$targetLabel} Dihapus",
            'RESTORED', 'MEMULIHKAN' => "{$targetLabel} Dipulihkan",
            'FORCE_DELETED', 'MENGHAPUS PERMANEN' => "{$targetLabel} Dihapus Permanen",
            default => "Aktivitas {$targetLabel}",
        };
    }

    private function formatActivityMessage(ActivityLog $log, ?array $details = null): string
    {
        $actor = $log->user?->name ?: 'Admin';
        $target = $log->target ?: 'data';
        $details ??= $this->decodeActivityDetails($log->details);
        $summary = trim((string) ($details['summary'] ?? ''));

        if ($summary !== '') {
            return $summary;
        }

        $label = $details['label']
            ?? $details['name']
            ?? $details['code']
            ?? $details['email']
            ?? ($details['id'] ?? null ? "#{$details['id']}" : null);

        return match (strtoupper((string) $log->action)) {
            'LOGIN' => "{$actor} masuk ke sistem.",
            'LOGOUT' => "{$actor} keluar dari sistem.",
            'SEND' => "{$actor} mengirim {$target}."
                . ($label ? " Target: {$label}." : ''),
            'EXPORT' => "{$actor} mengekspor {$target}.",
            'MENAMBAH' => "{$actor} menambah {$target} baru."
                . ($label ? " Target: {$label}." : ''),
            'MENGUBAH' => "{$actor} memperbarui {$target}."
                . ($label ? " Target: {$label}." : ''),
            'MENGHAPUS' => "{$actor} menghapus {$target}."
                . ($label ? " Target: {$label}." : ''),
            'MEMULIHKAN' => "{$actor} memulihkan {$target}."
                . ($label ? " Target: {$label}." : ''),
            default => "{$actor} melakukan aktivitas pada {$target}."
                . ($label ? " Target: {$label}." : ''),
        };
    }

    private function buildActivityLogUrl(ActivityLog $log, array $details): string
    {
        $searchTerm = $this->buildActivitySearchTerm($log, $details);
        $query = http_build_query(array_filter([
            'search' => $searchTerm,
            'log_id' => $log->id,
        ], fn ($value) => filled($value)));

        return '/admin/audit-logs' . ($query ? "?{$query}" : '');
    }

    private function buildActivitySearchTerm(ActivityLog $log, array $details): string
    {
        $summary = trim((string) ($details['summary'] ?? ''));
        if ($summary !== '') {
            return Str::limit($summary, 120, '');
        }

        foreach (['label', 'name', 'code', 'email'] as $field) {
            $value = trim((string) ($details[$field] ?? ''));
            if ($value !== '') {
                return Str::limit($value, 120, '');
            }
        }

        return trim((string) ($log->user?->name ?? $this->humanizeActivityTarget($log->target) ?? ''));
    }

    private function humanizeActivityTarget(?string $target): string
    {
        return match ((string) $target) {
            'User' => 'Pengguna',
            'Participant' => 'Peserta',
            'Question' => 'Soal',
            'Category' => 'Kategori',
            'AccessCode' => 'Kode Akses',
            'Setting', 'Settings' => 'Pengaturan',
            'Option' => 'Opsi Jawaban',
            'ExamAttempt' => 'Ujian',
            'ExamResults' => 'Hasil Ujian',
            'AuditLog' => 'Log Aktivitas',
            default => $target ?: 'Admin',
        };
    }

    private function decodeActivityDetails($details): array
    {
        if (is_array($details)) {
            return $details;
        }

        if (!is_string($details) || trim($details) === '') {
            return [];
        }

        $decoded = json_decode($details, true);
        return is_array($decoded) ? $decoded : [];
    }
}
