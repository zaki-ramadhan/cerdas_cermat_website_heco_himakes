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
    public $pdfReportContent;
    public $excelReportContent;

    public function __construct($data, $certContent, $pdfReportContent, $excelReportContent = null)
    {
        $this->data = $data;
        $this->certContent = $certContent;
        $this->pdfReportContent = $pdfReportContent;
        $this->excelReportContent = $excelReportContent;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Hasil Resmi & Laporan Akhir Nilai Ujian HECO by Himakes - ' . $this->data['name'],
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

        // 1. Sertifikat Pribadi
        if ($this->certContent) {
            $attachments[] = Attachment::fromData(fn () => $this->certContent, 'Sertifikat_HECO_' . str_replace(' ', '_', $this->data['name']) . '.pdf')
                ->withMime('application/pdf');
        }

        // 2. Laporan Akhir Nilai Ujian PDF
        if ($this->pdfReportContent) {
            $attachments[] = Attachment::fromData(fn () => $this->pdfReportContent, 'Laporan_Akhir_Nilai_Ujian_HECO_by_Himakes.pdf')
                ->withMime('application/pdf');
        }

        // 3. Laporan Akhir Nilai Ujian Excel (Format Baru)
        if ($this->excelReportContent) {
            $attachments[] = Attachment::fromData(fn () => $this->excelReportContent, 'Laporan_Akhir_Nilai_Ujian_HECO_by_Himakes.xlsx')
                ->withMime('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        }

        return $attachments;
    }
}
