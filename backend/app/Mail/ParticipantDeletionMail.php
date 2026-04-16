<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class ParticipantDeletionMail extends Mailable
{
    use Queueable, SerializesModels;

    public $item;

    public function __construct($name, $reason = null, $deletedAtHuman = null)
    {
        $this->item = [
            'name' => $name,
            'reason' => $reason,
            'deleted_at_human' => $deletedAtHuman,
        ];
    }

    public function build()
    {
        return $this->subject('Pemberitahuan Penghapusan Akun Peserta - HECO by Himakes')
                    ->view('emails.participant_deletion');
    }
}
