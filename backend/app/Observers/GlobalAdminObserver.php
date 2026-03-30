<?php

namespace App\Observers;

use App\Models\ActivityLog;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Request;

class GlobalAdminObserver
{
    private function log($model, $action)
    {
        $modelName = class_basename($model);
        $tableName = $model->getTable();
        
        // Improve identifier to be more human-readable
        $identifier = $model->name 
            ?? $model->code 
            ?? $model->question_text 
            ?? $model->option_text 
            ?? $model->title 
            ?? $model->email 
            ?? $model->id;

        broadcast(new \App\Events\DatabaseChanged($tableName, $action))->toOthers();

        if ($modelName !== 'ActivityLog' && Auth::check()) {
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

            // Ensure we have a string label, and truncate if it's too long (e.g. question text)
            $label = (string) $identifier;
            if (strlen($label) > 100) {
                $label = substr($label, 0, 97) . '...';
            }

            ActivityLog::create([
                'user_id' => Auth::id(),
                'action' => $action,
                'target' => $modelName,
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
