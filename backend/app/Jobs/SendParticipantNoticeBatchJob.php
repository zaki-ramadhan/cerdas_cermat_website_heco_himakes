<?php

namespace App\Jobs;

use App\Models\User;
use App\Support\ParticipantEmailEligibility;
use App\Support\ProctoringEventCatalog;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SendParticipantNoticeBatchJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected array $payload;

    public function __construct(array $payload)
    {
        $this->payload = $payload;
    }

    public function handle(): void
    {
        User::where('role', 'user')
            ->whereNotNull('email')
            ->whereNotNull('email_verified_at')
            ->whereDoesntHave('examAttempts', function ($query) {
                $query->whereIn('status', array_values(array_unique(array_merge(
                    ProctoringEventCatalog::completedAttemptStatuses(),
                    ['disqualified']
                ))));
            })
            ->select('id', 'name', 'email')
            ->chunkById(100, function ($users) {
                foreach ($users as $user) {
                    $assessment = ParticipantEmailEligibility::assess($user->email, true);
                    if (!$assessment['deliverable']) {
                        continue;
                    }

                    SendParticipantNoticeJob::dispatch($user->email, array_merge($this->payload, [
                        'greeting_name' => $user->name,
                    ]));
                }
            });
    }
}
