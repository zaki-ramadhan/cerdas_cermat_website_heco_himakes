<?php

namespace App\Jobs;

use App\Mail\SystemMaintenanceMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;

class SendIndividualMaintenanceJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $user;
    protected $data;
    protected $progressKey;
    protected $total;

    public function __construct($user, $data, $progressKey, $total)
    {
        $this->user = $user;
        $this->data = $data;
        $this->progressKey = $progressKey;
        $this->total = $total;
    }

    public function handle(): void
    {
        try {
            Mail::to($this->user->email)->send(new SystemMaintenanceMail($this->data));
        } catch (\Exception $e) {
            Log::error("Failed to send maintenance email to {$this->user->email}: " . $e->getMessage());
        }

        // Update Progress
        $current = Cache::increment($this->progressKey);
        
        broadcast(new \App\Events\EmailProgressUpdated([
            'total'   => $this->total,
            'current' => $current,
            'message' => "Mengirim email pemeliharaan... ($current/{$this->total})",
            'type'    => 'maintenance'
        ]));

        if ($current >= $this->total) {
            Cache::forget($this->progressKey);
        }
    }
}
