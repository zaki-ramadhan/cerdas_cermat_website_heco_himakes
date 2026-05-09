<?php

namespace App\Observers;

use App\Models\ActivityLog;
use App\Traits\LogsActivity;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Request;

class GlobalAdminObserver
{
    private function shouldLogAdminActivity(): bool
    {
        return Auth::check() && in_array(Auth::user()?->role, ['admin', 'super_admin'], true);
    }

    private function log($model, $action)
    {
        if (method_exists(\App\Models\User::class, 'activityLogsSuppressed') && \App\Models\User::activityLogsSuppressed()) {
            return;
        }

        $modelName = class_basename($model);
        $tableName = $model->getTable();

        $usesStructuredActivityLogs = in_array(LogsActivity::class, class_uses_recursive($model), true);

        try {
            broadcast(new \App\Events\DatabaseChanged($tableName, $action))->toOthers();
        } catch (\Throwable $e) {
            Log::warning('Admin database change broadcast failed', [
                'table' => $tableName,
                'action' => $action,
                'message' => $e->getMessage(),
            ]);
        }

        if ($usesStructuredActivityLogs) {
            return;
        }

        $identifier = $model->name
            ?? $model->code
            ?? $model->question_text
            ?? $model->option_text
            ?? $model->title
            ?? $model->email
            ?? $model->id;

        if ($modelName !== 'ActivityLog' && $this->shouldLogAdminActivity()) {
            $actionTranslations = [
                'created' => 'Menambah',
                'updated' => 'Mengubah',
                'deleted' => 'Menghapus',
                'restored' => 'Memulihkan',
                'forceDeleted' => 'Menghapus Permanen',
            ];

            $targetTranslations = [
                'User' => 'Pengguna/Peserta',
                'Question' => 'Soal',
                'Category' => 'Kategori',
                'AccessCode' => 'Kode Akses',
                'Setting' => 'Pengaturan',
                'ExamAttempt' => 'Sesi Ujian',
                'Option' => 'Opsi Jawaban',
            ];

            $translatedAction = $actionTranslations[$action] ?? $action;
            $translatedTarget = $targetTranslations[$modelName] ?? $modelName;

            $changes = $action === 'updated' ? $model->getChanges() : null;
            if ($changes) {
                $unimportant = [
                    'last_seen_at',
                    'notifications_read_at',
                    'updated_at',
                    'created_at',
                    'password',
                    'remember_token',
                    'two_factor_recovery_codes',
                    'two_factor_secret',
                    'google_id'
                ];

                foreach ($unimportant as $field) {
                    if (isset($changes[$field])) unset($changes[$field]);
                }

                if (empty($changes)) {
                    return;
                }
            }

            $label = (string) $identifier;
            if (strlen($label) > 100) {
                $label = substr($label, 0, 97) . '...';
            }

            ActivityLog::create([
                'user_id' => Auth::id(),
                'action' => $translatedAction,
                'target' => $translatedTarget,
                'details' => json_encode([
                    'id' => $model->id,
                    'label' => $label,
                    'attributes' => !empty($changes) ? $changes : null
                ]),
                'ip_address' => Request::ip(),
            ]);
        }
    }

    public function created($model) { $this->log($model, 'created'); }
    public function updated($model) { $this->log($model, 'updated'); }
    public function deleted($model) { $this->log($model, 'deleted'); }
    public function restored($model) { $this->log($model, 'restored'); }
    public function forceDeleted($model) { $this->log($model, 'forceDeleted'); }
}
