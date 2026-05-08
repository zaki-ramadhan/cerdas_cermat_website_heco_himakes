<?php

namespace App\Jobs;

use App\Mail\ParticipantNoticeMail;
use App\Support\ParticipantEmailEligibility;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class SendParticipantNoticeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected string $email;
    protected array $payload;

    public $tries = 3;
    public $backoff = [60, 300, 900];

    public function __construct(string $email, array $payload)
    {
        $this->email = $email;
        $this->payload = $payload;
    }

    public function handle(): void
    {
        $assessment = ParticipantEmailEligibility::assess($this->email, true);
        if (!$assessment['deliverable']) {
            Log::warning('Skipping participant notice email because recipient is not deliverable.', [
                'email' => $this->email,
                'reason' => $assessment['reason'],
            ]);
            return;
        }

        Mail::to($this->email)->send(new ParticipantNoticeMail($this->payload));
    }

    public function failed(Throwable $e): void
    {
        Log::error("Failed to send participant notice email to {$this->email}: " . $e->getMessage());
    }
}
