<?php

namespace App\Traits;

use App\Models\ActivityLog;
use Illuminate\Support\Facades\Auth;

trait LogsActivity
{
    protected function shouldLogAdminActivity(): bool
    {
        return Auth::check() && in_array(Auth::user()?->role, ['admin', 'super_admin'], true);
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
