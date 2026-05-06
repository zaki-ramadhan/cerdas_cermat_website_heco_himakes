<?php

namespace App\Traits;

use App\Models\ActivityLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

trait LogsActivity
{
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
        return Auth::check() && in_array(Auth::user()?->role, ['admin', 'super_admin'], true);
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
        return [
            'updated_at',
            'last_seen_at',
            'remember_token',
            'email_verified_at',
        ];
    }

    protected function buildActivitySummary(): string
    {
        $label = $this->activityLogLabelValue();
        $target = class_basename($this);

        return $label
            ? "{$target}: {$label}"
            : "{$target} #{$this->getKey()}";
    }

    protected function activityLogLabelValue(): ?string
    {
        foreach (['name', 'code', 'email', 'key', 'question_text', 'title'] as $field) {
            $value = $this->getAttribute($field);
            if (filled($value)) {
                return Str::limit((string) $value, 120);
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
