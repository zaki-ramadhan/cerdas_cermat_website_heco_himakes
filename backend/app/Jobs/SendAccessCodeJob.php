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

class SendAccessCodeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $accessCode;
    protected $userIds;

    /**
     * @param AccessCode $accessCode
     * @param array $userIds Optional user IDs to filter
     */
    public function __construct(AccessCode $accessCode, array $userIds = [])
    {
        $this->accessCode = $accessCode;
        $this->userIds = $userIds;
    }

    public function handle()
    {
        $query = User::where('role', 'user');

        if (!empty($this->userIds)) {
            $query->whereIn('id', $this->userIds);
        }

        $users = $query->get();
        if ($users->isEmpty()) return;

        $total = $users->count();
        $batchId = 'access_' . time();
        $progressKey = 'access_code_progress_' . $batchId;
        Cache::put($progressKey, 0, now()->addHours(2));

        // Initial Broadcast to trigger loading UI
        broadcast(new EmailProgressUpdated([
            'total'   => $total,
            'current' => 1,
            'message' => "Menyiapkan pengiriman kode akses ke $total peserta...",
            'type'    => 'access_code'
        ]));

        foreach ($users as $user) {
            SendIndividualAccessCodeJob::dispatch($user, $this->accessCode, $progressKey, $total);
        }
    }
}
