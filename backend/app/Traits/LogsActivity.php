<?php

namespace App\Traits;

use App\Models\ActivityLog;
use App\Models\ExamAttempt;
use App\Models\Setting;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

trait LogsActivity
{
    protected static function activityLogSuppressionKey(): string
    {
        return 'activity_logs.suppressed_depth';
    }

    public static function withoutActivityLogs(callable $callback)
    {
        $app = app();
        $key = static::activityLogSuppressionKey();
        $depth = $app->bound($key) ? (int) $app->make($key) : 0;

        $app->instance($key, $depth + 1);

        try {
            return $callback();
        } finally {
            if ($depth > 0) {
                $app->instance($key, $depth);
            } else {
                $app->forgetInstance($key);
            }
        }
    }

    public static function activityLogsSuppressed(): bool
    {
        $app = app();
        $key = static::activityLogSuppressionKey();

        return $app->bound($key) && (int) $app->make($key) > 0;
    }

    public static function bootLogsActivity(): void
    {
        static::created(function (Model $model) {
            $model->writeModelActivity('CREATED');
        });

        static::updated(function (Model $model) {
            $model->writeModelActivity('UPDATED');
        });

        static::deleted(function (Model $model) {
            $model->writeModelActivity('DELETED');
        });

        if (static::usesSoftDeletesForActivityLogs()) {
            static::restored(function (Model $model) {
                $model->writeModelActivity('RESTORED');
            });

            static::forceDeleted(function (Model $model) {
                $model->writeModelActivity('FORCE_DELETED');
            });
        }
    }

    protected static function usesSoftDeletesForActivityLogs(): bool
    {
        return in_array(SoftDeletes::class, class_uses_recursive(static::class), true);
    }

    protected function shouldLogAdminActivity(): bool
    {
        return !static::activityLogsSuppressed()
            && Auth::check()
            && in_array(Auth::user()?->role, ['admin', 'super_admin'], true);
    }

    protected function writeModelActivity(string $action): void
    {
        if (!$this->shouldLogAdminActivity()) {
            return;
        }

        $changedFields = $this->extractChangedFields($action);
        if ($action === 'UPDATED' && empty($changedFields)) {
            return;
        }

        $this->logActivity($action, class_basename($this), [
            'summary' => $this->buildActivitySummary(),
            'fields' => $changedFields,
        ]);
    }

    protected function extractChangedFields(string $action): array
    {
        if ($action === 'UPDATED') {
            return array_values(array_filter(
                array_keys($this->getChanges()),
                fn ($field) => !in_array($field, $this->ignoredActivityFields(), true)
            ));
        }

        return [];
    }

    protected function ignoredActivityFields(): array
    {
        $baseIgnored = [
            'updated_at',
            'last_seen_at',
            'remember_token',
            'email_verified_at',
            'notifications_read_at',
        ];

        if ($this instanceof ExamAttempt) {
            return array_merge($baseIgnored, [
                'session_token',
                'question_order',
                'started_at',
                'ends_at',
                'submitted_at',
                'last_heartbeat_at',
                'violation_started_at',
                'result_delivery_status',
                'result_delivery_error',
                'result_sent_at',
                'raw_score',
                'penalty_points',
                'violation_penalties_snapshot',
                'has_violation',
            ]);
        }

        return $baseIgnored;
    }

    protected function buildActivitySummary(): string
    {
        if ($this instanceof Setting) {
            return $this->buildSettingActivitySummary();
        }

        if ($this instanceof ExamAttempt) {
            return $this->buildExamAttemptActivitySummary();
        }

        $label = $this->activityLogLabelValue();
        $target = class_basename($this);

        return $label
            ? "{$target}: {$label}"
            : "{$target} #{$this->getKey()}";
    }

    protected function buildSettingActivitySummary(): string
    {
        $key = (string) $this->getAttribute('key');
        $value = $this->decodeSettingValue(
            $this->getAttribute('value'),
            (string) $this->getAttribute('type')
        );
        $valueText = $this->stringifySettingValue($value);

        return match ($key) {
            'is_exam_active' => filter_var($value, FILTER_VALIDATE_BOOLEAN)
                ? 'Membuka akses pengerjaan ujian.'
                : 'Menutup akses pengerjaan ujian.',
            'is_maintenance_mode' => filter_var($value, FILTER_VALIDATE_BOOLEAN)
                ? 'Mengaktifkan mode pemeliharaan sistem.'
                : 'Menonaktifkan mode pemeliharaan sistem.',
            'maintenance_duration' => "Mengubah estimasi durasi pemeliharaan menjadi {$valueText}.",
            'maintenance_countdown' => "Mengubah hitung mundur pemeliharaan menjadi {$valueText} detik.",
            'maintenance_started_at' => filled($value)
                ? 'Menjadwalkan waktu mulai pemeliharaan sistem.'
                : 'Menghapus jadwal waktu mulai pemeliharaan sistem.',
            'exam_time_windows' => 'Memperbarui jadwal sesi ujian.',
            'violation_penalties' => 'Memperbarui aturan penalti pelanggaran.',
            default => "Memperbarui pengaturan {$key}" . ($valueText !== '-' ? " menjadi {$valueText}." : '.'),
        };
    }

    protected function buildExamAttemptActivitySummary(): string
    {
        $label = "ExamAttempt #{$this->getKey()}";
        $status = $this->getAttribute('status');
        $score = $this->getAttribute('score');

        if ($this->wasChanged('status')) {
            return match ($status) {
                'submitted' => "Menyelesaikan ujian peserta ({$label}).",
                'forced_submitted' => "Menyelesaikan ujian peserta secara otomatis ({$label}).",
                'cheated' => "Menandai ujian peserta sebagai diskualifikasi ({$label}).",
                default => "Memperbarui status ujian peserta ({$label}).",
            };
        }

        if ($this->wasChanged('score') && $score !== null) {
            return "Memperbarui skor akhir ujian peserta ({$label}) menjadi {$score}.";
        }

        if ($this->wasChanged('device_type')) {
            $deviceType = strtolower((string) $this->getAttribute('device_type'));
            $modeLabel = $deviceType === 'mobile' ? 'mobile dengan pengawasan terbatas' : 'desktop/laptop dengan pengawasan penuh';
            return "Memperbarui mode perangkat ujian peserta ({$label}) menjadi {$modeLabel}.";
        }

        return "Memperbarui data ujian peserta ({$label}).";
    }

    protected function decodeSettingValue($value, string $type)
    {
        return match ($type) {
            'boolean' => filter_var($value, FILTER_VALIDATE_BOOLEAN),
            'integer' => is_numeric($value) ? (int) $value : $value,
            'json' => is_string($value) ? (json_decode($value, true) ?? $value) : $value,
            default => $value,
        };
    }

    protected function stringifySettingValue($value): string
    {
        if (is_bool($value)) {
            return $value ? 'aktif' : 'nonaktif';
        }

        if (is_array($value)) {
            return 'data baru';
        }

        if ($value === null || $value === '') {
            return '-';
        }

        return Str::limit((string) $value, 80);
    }

    protected function sanitizeActivityText(?string $value, int $limit = 120): ?string
    {
        if (!filled($value)) {
            return null;
        }

        $plainText = html_entity_decode((string) $value, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $plainText = strip_tags($plainText);
        $plainText = preg_replace('/\s+/u', ' ', str_replace("\xc2\xa0", ' ', $plainText));
        $plainText = trim((string) $plainText);

        if ($plainText === '') {
            return null;
        }

        return Str::limit($plainText, $limit);
    }

    protected function activityLogLabelValue(): ?string
    {
        if ($this instanceof Setting) {
            return (string) $this->getAttribute('key');
        }

        if ($this instanceof ExamAttempt) {
            return "ExamAttempt #{$this->getKey()}";
        }

        foreach (['name', 'code', 'email', 'key', 'question_text', 'title'] as $field) {
            $value = $this->getAttribute($field);
            if (filled($value)) {
                return $this->sanitizeActivityText((string) $value, 120);
            }
        }

        return null;
    }

    public function logActivity($action, $target, $details = null)
    {
        if ($this->shouldLogAdminActivity()) {
            ActivityLog::create([
                'user_id' => Auth::id(),
                'action' => $action,
                'target' => $target,
                'details' => is_array($details) ? json_encode($details) : $details,
                'ip_address' => request()->ip(),
            ]);
        }
    }
}
