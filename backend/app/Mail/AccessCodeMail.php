<?php

namespace App\Mail;

use App\Models\AccessCode;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class AccessCodeMail extends Mailable
{
    use Queueable, SerializesModels;

    public $item;

    public function __construct(User $user, AccessCode $accessCode)
    {
        $this->item = [
            'name' => $user->name,
            'code' => $accessCode->code,
            'duration' => $accessCode->duration,
            'usage_limit' => $accessCode->usage_limit,
            'duration_human' => $accessCode->duration . ' menit',
            'usage_limit_human' => $accessCode->usage_limit > 0
                ? ($accessCode->usage_limit === 1 ? '1 kali penggunaan' : $accessCode->usage_limit . ' kali penggunaan')
                : 'Tidak dibatasi',
            'start_at_human' => $accessCode->start_at
                ? $accessCode->start_at->timezone('Asia/Jakarta')->translatedFormat('d F Y, H:i') . ' WIB'
                : null,
            'expires_at_human' => $accessCode->expires_at
                ? $accessCode->expires_at->timezone('Asia/Jakarta')->translatedFormat('d F Y, H:i') . ' WIB'
                : null,
        ];
    }

    public function build()
    {
        return $this->subject('🔑 Kode Akses Ujian HECO by Himakes')
                    ->view('emails.access_code_notif');
    }
}
