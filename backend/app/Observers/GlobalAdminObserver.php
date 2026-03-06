<?php

namespace App\Observers;

use App\Models\ActivityLog;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Request;

class GlobalAdminObserver
{
    private function log($model, $action)
    {
        if (Auth::check()) {
            $modelName = class_basename($model);
            $identifier = $model->name ?? $model->code ?? $model->id;
            
            ActivityLog::create([
                'user_id' => Auth::id(),
                'action' => $action,
                'target' => $modelName,
                'details' => json_encode([
                    'id' => $model->id,
                    'label' => $identifier,
                    'attributes' => $action === 'updated' ? $model->getChanges() : null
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
