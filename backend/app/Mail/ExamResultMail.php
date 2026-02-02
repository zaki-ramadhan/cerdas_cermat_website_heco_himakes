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
    public $certContent;
    public $personalResultContent;
    public $pdfReportContent;
    public $excelReportContent;

    public function __construct($data, $certContent, $personalResultContent, $pdfReportContent, $excelReportContent = null)
    {
        $this->data = $data;
        $this->certContent = $certContent;
        $this->personalResultContent = $personalResultContent;
        $this->pdfReportContent = $pdfReportContent;
        $this->excelReportContent = $excelReportContent;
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

        // 1. Sertifikat Penghargaan
        if ($this->certContent) {
            $attachments[] = Attachment::fromData(fn () => $this->certContent, "Sertifikat_Penghargaan_{$safeName}.pdf")
                ->withMime('application/pdf');
        }

        // 2. Laporan Hasil Detail (Personal)
        if ($this->personalResultContent) {
            $attachments[] = Attachment::fromData(fn () => $this->personalResultContent, "Laporan_Hasil_Ujian_{$safeName}.pdf")
                ->withMime('application/pdf');
        }

        // 3. Laporan Transparansi PDF
        if ($this->pdfReportContent) {
            $attachments[] = Attachment::fromData(fn () => $this->pdfReportContent, 'Laporan_Transparansi_Publik_HECO.pdf')
                ->withMime('application/pdf');
        }

        // 4. Rekapitulasi Nilai Excel
        if ($this->excelReportContent) {
            $attachments[] = Attachment::fromData(fn () => $this->excelReportContent, 'Rekapitulasi_Nilai_Peserta_HECO.xlsx')
                ->withMime('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        }

        return $attachments;
    }
}
