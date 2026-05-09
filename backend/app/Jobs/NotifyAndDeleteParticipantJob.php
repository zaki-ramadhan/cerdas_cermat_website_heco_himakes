<?php

namespace App\Jobs;

use App\Mail\ParticipantDeletionMail;
use App\Models\ActivityLog;
use Carbon\Carbon;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class NotifyAndDeleteParticipantJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $participantId;
    protected $participantName;
    protected $participantEmail;
    protected $adminId;
    protected $reason;
    protected $deletedAtHuman;
    protected $logEachActivity;
    public $tries = 3;
    public $backoff = [60, 300, 900];

    public function __construct($participantId, $participantName, $participantEmail, $adminId = null, $reason = null, $deletedAtRaw = null, $logEachActivity = true)
    {
        $this->participantId = $participantId;
        $this->participantName = $participantName;
        $this->participantEmail = $participantEmail;
        $this->adminId = $adminId;
        $this->reason = $reason;
        $this->logEachActivity = (bool) $logEachActivity;
        $this->deletedAtHuman = $deletedAtRaw
            ? Carbon::parse($deletedAtRaw)->timezone('Asia/Jakarta')->translatedFormat('d F Y, H:i') . ' WIB'
            : now('Asia/Jakarta')->translatedFormat('d F Y, H:i') . ' WIB';
    }

    public function handle(): void
    {
        if (empty($this->participantEmail)) {
            $this->logActivity(
                'DELETE',
                'Participant',
                "Peserta dipindahkan ke sampah: {$this->participantName} (tanpa email terdaftar). Notifikasi Email: Tidak Dikirim"
            );
            return;
        }

        Mail::to($this->participantEmail)->send(
            new ParticipantDeletionMail($this->participantName, $this->reason, $this->deletedAtHuman)
        );

        $this->logActivity(
            'DELETE',
            'Participant',
            "Peserta dipindahkan ke sampah: {$this->participantName} ({$this->participantEmail}). Notifikasi Email: Sukses"
        );
    }

    protected function logActivity($action, $target, $details = null): void
    {
        if (!$this->adminId || !$this->logEachActivity) return;

        try {
            ActivityLog::create([
                'user_id' => $this->adminId,
                'action' => $action,
                'target' => $target,
                'details' => $details,
                'ip_address' => '127.0.0.1',
            ]);
        } catch (\Exception $e) {
            Log::error("Failed to log activity in Job: " . $e->getMessage());
        }
    }

    public function failed(Throwable $e): void
    {
        Log::error("Participant deletion email notification failed ({$this->participantEmail}): " . $e->getMessage());

        $this->logActivity(
            'DELETE',
            'Participant',
            "Peserta dipindahkan ke sampah: {$this->participantName} ({$this->participantEmail}). Notifikasi Email: Gagal"
        );
    }
}
