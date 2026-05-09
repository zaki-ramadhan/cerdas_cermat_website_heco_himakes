<?php

namespace App\Jobs;

use App\Models\User;
use App\Models\AccessCode;
use App\Mail\AccessCodeMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use App\Events\EmailProgressUpdated;
use App\Support\ParticipantEmailEligibility;

class SendAccessCodeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $accessCode;
    protected $userIds;
    protected $lockKey;

    /**
     * @param AccessCode $accessCode
     * @param array $userIds Optional user IDs to filter
     */
    public function __construct(AccessCode $accessCode, array $userIds = [], ?string $lockKey = null)
    {
        $this->accessCode = $accessCode;
        $this->userIds = $userIds;
        $this->lockKey = $lockKey;
    }

    public function handle()
    {
        try {
            $accessCode = AccessCode::find($this->accessCode->id);

            if (!$accessCode || !$accessCode->isValid()) {
                Log::warning("Access code batch skipped because code {$this->accessCode->id} is no longer valid.");
                return;
            }

            $query = User::where('role', 'user')->whereNotNull('email');

            if (!empty($this->userIds)) {
                $query->whereIn('id', $this->userIds);
            }

            $users = $query->get()->filter(function ($user) {
                $assessment = ParticipantEmailEligibility::assess($user->email, true);
                if ($assessment['deliverable']) {
                    return true;
                }

                Log::warning('Skipping participant from access code batch due to undeliverable email.', [
                    'user_id' => $user->id,
                    'email' => $user->email,
                    'reason' => $assessment['reason'],
                ]);

                return false;
            })->values();

            if ($users->isEmpty()) {
                try {
                    broadcast(new EmailProgressUpdated([
                        'total' => 0,
                        'current' => 0,
                        'processed' => 0,
                        'sent' => 0,
                        'failed' => 0,
                        'is_finished' => true,
                        'stage' => 'finished',
                        'message' => 'Tidak ada email kode akses yang dapat diproses.',
                        'type' => 'access_code',
                    ]));
                } catch (\Throwable $e) {
                    Log::warning('Empty access code batch progress broadcast failed', [
                        'message' => $e->getMessage(),
                        'access_code_id' => $accessCode?->id,
                    ]);
                }
                return;
            }

            $total = $users->count();
            $batchId = 'access_' . time();
            $progressKey = 'access_code_progress_' . $batchId;
            Cache::put("{$progressKey}:processed", 0, now()->addHours(2));
            Cache::put("{$progressKey}:sent", 0, now()->addHours(2));
            Cache::put("{$progressKey}:failed", 0, now()->addHours(2));

            try {
                broadcast(new EmailProgressUpdated([
                    'total' => $total,
                    'current' => 0,
                    'processed' => 0,
                    'sent' => 0,
                    'failed' => 0,
                    'is_finished' => false,
                    'stage' => 'processing',
                    'message' => "Memulai pengiriman email kode akses untuk {$total} peserta...",
                    'type' => 'access_code',
                ]));
            } catch (\Throwable $e) {
                Log::warning('Access code progress broadcast failed', [
                    'message' => $e->getMessage(),
                    'access_code_id' => $accessCode->id,
                ]);
            }

            foreach ($users as $user) {
                SendIndividualAccessCodeJob::dispatch($user, $accessCode, $progressKey, $total);
            }
        } finally {
            if ($this->lockKey) {
                Cache::forget($this->lockKey);
            }
        }
    }
}
