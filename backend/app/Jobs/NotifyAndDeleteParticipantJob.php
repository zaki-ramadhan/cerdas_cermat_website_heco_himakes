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
    protected $forceDeleteOnEmailFail;

    public function __construct($participantId, $participantName, $participantEmail, $adminId = null, $reason = null, $forceDeleteOnEmailFail = false)
    {
        $this->participantId = $participantId;
        $this->participantName = $participantName;
        $this->participantEmail = $participantEmail;
        $this->adminId = $adminId;
        $this->reason = $reason;
        $this->forceDeleteOnEmailFail = $forceDeleteOnEmailFail;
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
            Log::error("Participant deletion email failed ({$this->participantEmail}): " . $e->getMessage());
            $this->logActivity('EMAIL_FAILED', 'Participant', "Gagal kirim email hapus ke {$this->participantEmail}");

            if (!$this->forceDeleteOnEmailFail) {
                throw $e;
            }
        }

        try {
            $deleted = User::where('id', $this->participantId)
                ->where('role', 'user')
                ->delete();

            if ($deleted) {
                $this->logActivity('DELETE', 'Participant', "Akun dihapus: {$this->participantName} ({$this->participantEmail}). Email: " . ($emailSent ? 'terkirim' : 'tidak terkirim'));
            } else {
                $this->logActivity('DELETE_FAILED', 'Participant', "Akun tidak ditemukan saat hapus: {$this->participantName} ({$this->participantEmail})");
            }
        } catch (\Exception $e) {
            Log::error("Participant deletion failed ({$this->participantId}): " . $e->getMessage());
            $this->logActivity('DELETE_FAILED', 'Participant', "Gagal hapus akun: {$this->participantName} ({$this->participantEmail})");
            throw $e;
        }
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
                'ip_address' => request()->ip(),
            ]);
        } catch (\Exception $e) {
            Log::error("Failed to log activity: " . $e->getMessage());
        }
    }
}
