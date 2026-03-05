<?php

namespace App\Jobs;

use App\Mail\AccessCodeMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;

class SendIndividualAccessCodeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $user;
    protected $accessCode;
    protected $progressKey;
    protected $total;

    public function __construct($user, $accessCode, $progressKey, $total)
    {
        $this->user = $user;
        $this->accessCode = $accessCode;
        $this->progressKey = $progressKey;
        $this->total = $total;
    }

    public function handle(): void
    {
        Mail::to($this->user->email)->send(new AccessCodeMail($this->user, $this->accessCode));

        // Update Progress
        $current = Cache::increment($this->progressKey);
        
        broadcast(new \App\Events\EmailProgressUpdated([
            'total'   => $this->total,
            'current' => $current,
            'message' => "Mengirim kode akses... ($current/{$this->total})",
            'type'    => 'access_code'
        ]));

        if ($current >= $this->total) {
            Cache::forget($this->progressKey);
        }
    }
}
