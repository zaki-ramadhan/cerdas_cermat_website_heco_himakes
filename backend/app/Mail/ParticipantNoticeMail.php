<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ParticipantNoticeMail extends Mailable
{
    use Queueable, SerializesModels;

    public array $item;

    public function __construct(array $item)
    {
        $this->item = array_merge([
            'subject' => 'Informasi Peserta HECO by Himakes',
            'title' => 'Informasi Penting',
            'eyebrow' => 'Informasi Peserta',
            'greeting_name' => 'Peserta HECO',
            'intro' => [],
            'details' => [],
            'panel' => null,
            'note' => null,
            'button' => null,
            'closing' => 'Tim Panitia HECO by Himakes',
        ], $item);
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->item['subject'],
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.participant_notice',
        );
    }
}
