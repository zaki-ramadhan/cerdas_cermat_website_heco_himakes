<?php

namespace App\Jobs;

use App\Mail\AccessCodeMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use App\Support\ParticipantEmailEligibility;
use Throwable;

class SendIndividualAccessCodeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $user;
    protected $accessCode;
    protected $progressKey;
    protected $total;
    public $tries = 3;
    public $backoff = [60, 300, 900];

    public function __construct($user, $accessCode, $progressKey, $total)
    {
        $this->user = $user;
        $this->accessCode = $accessCode;
        $this->progressKey = $progressKey;
        $this->total = $total;
    }

    public function handle(): void
    {
        $freshUser = $this->user->fresh();
        $freshCode = $this->accessCode->fresh();

        if (!$freshUser || !$freshCode || empty($freshUser->email) || !$freshCode->isValid()) {
            Log::warning("Skipping access code email because recipient/code is no longer valid.", [
                'user_id' => $this->user->id ?? null,
                'access_code_id' => $this->accessCode->id ?? null,
            ]);
            $this->updateProgress();
            return;
        }

        $assessment = ParticipantEmailEligibility::assess($freshUser->email, true);
        if (!$assessment['deliverable']) {
            Log::warning('Skipping access code email because participant email is not deliverable.', [
                'user_id' => $freshUser->id,
                'email' => $freshUser->email,
                'reason' => $assessment['reason'],
            ]);
            $this->updateProgress();
            return;
        }

        Mail::to($freshUser->email)->send(new AccessCodeMail($freshUser, $freshCode));
        $this->updateProgress();
    }

    private function updateProgress(): void
    {
        $current = Cache::increment($this->progressKey);

        try {
            broadcast(new \App\Events\EmailProgressUpdated([
                'total'   => $this->total,
                'current' => $current,
                'message' => "Mengirim kode akses... ($current/{$this->total})",
                'type'    => 'access_code'
            ]));
        } catch (\Throwable $e) {
            Log::warning('Individual access code progress broadcast failed', [
                'message' => $e->getMessage(),
                'user_id' => $this->user->id ?? null,
                'access_code_id' => $this->accessCode->id ?? null,
            ]);
        }

        if ($current >= $this->total) {
            Cache::forget($this->progressKey);
        }
    }

    public function failed(Throwable $e): void
    {
        Log::error("Failed to send access code email to {$this->user->email}: " . $e->getMessage());
        $this->updateProgress();
    }
}
