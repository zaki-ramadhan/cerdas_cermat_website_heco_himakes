<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class ExamResultMail extends Mailable
{
    use Queueable, SerializesModels;

    public $data;
    public $item;

    public function __construct($data)
    {
        $this->data = array_merge($data, [
            'violation_media_count' => $data['violation_media_count'] ?? 0,
        ]);
        $this->item = $this->data;
    }

    public function envelope(): Envelope
    {
        $subject = 'HASIL RESMI: Kompetisi HECO by Himakes - ' . $this->data['name'];
        
        if (isset($this->data['status']) && $this->data['status'] === 'cheated') {
            $subject = 'PEMBERITAHUAN DISKUALIFIKASI: HECO by Himakes - ' . $this->data['name'];
        }

        return new Envelope(
            subject: $subject,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.exam_result_notif',
        );
    }
}
