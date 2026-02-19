<?php

namespace App\Observers;

use App\Http\Controllers\Admin\DashboardController;
use Illuminate\Support\Facades\Cache;

class DashboardObserver
{
    private function refreshDashboard()
    {
        Cache::forget('admin_dashboard_stats');
        Cache::forget('admin_dashboard_stats_sa');
        
        (new DashboardController())->broadcastStats();
    }

    public function created(): void { $this->refreshDashboard(); }
    public function updated(): void { $this->refreshDashboard(); }
    public function deleted(): void { $this->refreshDashboard(); }
    public function restored(): void { $this->refreshDashboard(); }
    public function forceDeleted(): void { $this->refreshDashboard(); }
}
