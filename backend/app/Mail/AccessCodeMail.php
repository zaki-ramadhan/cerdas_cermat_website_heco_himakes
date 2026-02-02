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

    public $user;
    public $accessCode;

    public function __construct(User $user, AccessCode $accessCode)
    {
        $this->user = $user;
        $this->accessCode = $accessCode;
    }

    public function build()
    {
        return $this->subject('🔑 Kode Akses Ujian HECO by Himakes')
                    ->markdown('emails.access_code_notif');
    }
}
