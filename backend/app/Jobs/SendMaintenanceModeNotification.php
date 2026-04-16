<?php

namespace App\Jobs;

use App\Models\User;
use App\Events\EmailProgressUpdated;
use App\Jobs\SendIndividualMaintenanceJob;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;

class SendMaintenanceModeNotification implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $data;

    public function __construct(array $data)
    {
        $this->data = $data;
    }

    public function handle(): void
    {
        $users = User::where('role', 'user')
            ->whereNotNull('email')
            ->select('id', 'name', 'email')
            ->get();
        if ($users->isEmpty()) return;

        $total = $users->count();
        $progressKey = 'maintenance_progress_' . time();
        Cache::put($progressKey, 0, now()->addHours(1));

        broadcast(new EmailProgressUpdated([
            'total'   => $total,
            'current' => 0,
            'message' => "Menyiapkan notifikasi pemeliharaan...",
            'type'    => 'maintenance'
        ]));

        foreach ($users as $user) {
            SendIndividualMaintenanceJob::dispatch($user, $this->data, $progressKey, $total);
        }
    }
}
