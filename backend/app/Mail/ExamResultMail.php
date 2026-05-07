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
    public $item;
    public $certContent;
    public $personalResultContent;
    public $rankingSpreadsheetContent;
    public $rankingCsvContent;

    public function __construct($data, $certContent, $personalResultContent, $rankingSpreadsheetContent = null, $rankingCsvContent = null)
    {
        $this->data = array_merge($data, [
            'certificate_attached' => (bool) $certContent,
            'personal_result_attached' => (bool) $personalResultContent,
            'ranking_spreadsheet_attached' => (bool) $rankingSpreadsheetContent,
            'ranking_csv_attached' => (bool) $rankingCsvContent,
            'violation_media_count' => $data['violation_media_count'] ?? 0,
        ]);
        $this->item = $this->data;
        $this->certContent = $certContent;
        $this->personalResultContent = $personalResultContent;
        $this->rankingSpreadsheetContent = $rankingSpreadsheetContent;
        $this->rankingCsvContent = $rankingCsvContent;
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

    public function attachments(): array
    {
        $attachments = [];
        $safeName = str_replace(' ', '_', $this->data['name']);

        if ($this->certContent) {
            $attachments[] = Attachment::fromData(fn () => $this->certContent, "Sertifikat_Penghargaan_{$safeName}.pdf")
                ->withMime('application/pdf');
        }

        if ($this->personalResultContent) {
            $attachments[] = Attachment::fromData(fn () => $this->personalResultContent, "Laporan_Hasil_Ujian_{$safeName}.pdf")
                ->withMime('application/pdf');
        }

        if ($this->rankingSpreadsheetContent) {
            $attachments[] = Attachment::fromData(fn () => $this->rankingSpreadsheetContent, "Ringkasan_Peringkat_{$safeName}.xlsx")
                ->withMime('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        }

        if ($this->rankingCsvContent) {
            $attachments[] = Attachment::fromData(fn () => $this->rankingCsvContent, "Ringkasan_Peringkat_{$safeName}.csv")
                ->withMime('text/csv');
        }

        return $attachments;
    }
}
