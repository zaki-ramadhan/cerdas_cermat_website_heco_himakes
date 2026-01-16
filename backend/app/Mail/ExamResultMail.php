<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Queue\SerializesModels;

class ExamResultMail extends Mailable
{
    use Queueable, SerializesModels;

    public $data;
    public $pdfContent;
    public $csvContent;

    public function __construct($data, $pdfContent, $csvContent = null)
    {
        $this->data = $data;
        $this->pdfContent = $pdfContent;
        $this->csvContent = $csvContent;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Hasil Resmi & Laporan Transparansi HECO 2026 - ' . $this->data['name'],
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.exam_result_notif',
        );
    }

    public function attachments(): array
    {
        $attachments = [];

        if ($this->pdfContent) {
            $attachments[] = Attachment::fromData(fn () => $this->pdfContent, 'Sertifikat_HECO_' . str_replace(' ', '_', $this->data['name']) . '.pdf')
                ->withMime('application/pdf');
        }

        if ($this->csvContent) {
            $attachments[] = Attachment::fromData(fn () => $this->csvContent, 'Laporan_Transparansi_HECO_2026.pdf')
                ->withMime('application/pdf');
        }

        return $attachments;
    }
}
