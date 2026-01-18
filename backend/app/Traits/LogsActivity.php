<?php

namespace App\Traits;

use App\Models\ActivityLog;
use Illuminate\Support\Facades\Auth;

trait LogsActivity
{
    public function logActivity($action, $target, $details = null)
    {
        if (Auth::check()) {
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
