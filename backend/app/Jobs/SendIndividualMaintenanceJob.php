<?php

namespace App\Jobs;

use App\Mail\SystemMaintenanceMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class SendIndividualMaintenanceJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $user;
    protected $data;
    protected $progressKey;
    protected $total;
    public $tries = 3;
    public $backoff = [60, 300, 900];

    public function __construct($user, $data, $progressKey, $total)
    {
        $this->user = $user;
        $this->data = $data;
        $this->progressKey = $progressKey;
        $this->total = $total;
    }

    public function handle(): void
    {
        $payload = array_merge($this->data, [
            'name' => $this->data['name'] ?? $this->user->name,
        ]);

        Mail::to($this->user->email)->send(new SystemMaintenanceMail($payload));
        $this->updateProgress();
    }

    private function updateProgress(): void
    {
        $current = Cache::increment($this->progressKey);

        try {
            broadcast(new \App\Events\EmailProgressUpdated([
                'total'   => $this->total,
                'current' => $current,
                'message' => "Mengirim email pemeliharaan... ($current/{$this->total})",
                'type'    => 'maintenance'
            ]));
        } catch (\Throwable $e) {
            Log::warning('Individual maintenance progress broadcast failed', [
                'message' => $e->getMessage(),
                'user_id' => $this->user->id ?? null,
            ]);
        }

        if ($current >= $this->total) {
            Cache::forget($this->progressKey);
        }
    }

    public function failed(Throwable $e): void
    {
        Log::error("Failed to send maintenance email to {$this->user->email}: " . $e->getMessage());
        $this->updateProgress();
    }
}
