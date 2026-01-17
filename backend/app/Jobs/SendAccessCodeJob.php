<?php

namespace App\Jobs;

use App\Models\AccessCode;
use App\Models\User;
use App\Mail\AccessCodeMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;

class SendAccessCodeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $accessCode;
    protected $userIds;

    public function __construct(AccessCode $accessCode, array $userIds = [])
    {
        $this->accessCode = $accessCode;
        $this->userIds = $userIds;
    }

    public function handle()
    {
        // Jika userIds kosong, kirim ke semua user dengan role 'user' yang sudah verifikasi
        $query = User::where('role', 'user')->whereNotNull('email_verified_at');
        
        if (!empty($this->userIds)) {
            $query->whereIn('id', $this->userIds);
        }

        $users = $query->get();

        foreach ($users as $user) {
            Mail::to($user->email)->send(new AccessCodeMail($user, $this->accessCode));
        }
    }
}
