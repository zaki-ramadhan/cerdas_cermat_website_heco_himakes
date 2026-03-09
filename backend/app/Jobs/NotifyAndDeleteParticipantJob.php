<?php

namespace App\Jobs;

use App\Mail\ParticipantDeletionMail;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class NotifyAndDeleteParticipantJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $participantId;
    protected $participantName;
    protected $participantEmail;
    protected $adminId;
    protected $reason;

    public function __construct($participantId, $participantName, $participantEmail, $adminId = null, $reason = null)
    {
        $this->participantId = $participantId;
        $this->participantName = $participantName;
        $this->participantEmail = $participantEmail;
        $this->adminId = $adminId;
        $this->reason = $reason;
    }

    public function handle(): void
    {
        $emailSent = false;

        try {
            if (!empty($this->participantEmail)) {
                Mail::to($this->participantEmail)->send(
                    new ParticipantDeletionMail($this->participantName, $this->reason)
                );
                $emailSent = true;
            }
        } catch (\Exception $e) {
            Log::error("Participant deletion email notification failed ({$this->participantEmail}): " . $e->getMessage());
        }

        $this->logActivity(
            'DELETE',
            'Participant',
            "Peserta dipindahkan ke sampah: {$this->participantName} ({$this->participantEmail}). Notifikasi Email: " . ($emailSent ? 'Sukses' : 'Gagal')
        );
    }

    protected function logActivity($action, $target, $details = null): void
    {
        if (!$this->adminId) return;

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
}
