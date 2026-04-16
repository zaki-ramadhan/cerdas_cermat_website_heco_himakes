<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SystemMaintenanceMail extends Mailable
{
    use Queueable, SerializesModels;

    public $data;
    public $item;

    public function __construct($data)
    {
        $this->data = array_merge([
            'name' => 'Peserta HECO',
            'start_time' => 'Mengikuti pembaruan sistem',
            'end_time' => 'Akan diinformasikan kembali',
            'maintenance_duration' => 'Sesuai pembaruan panitia',
        ], $data);
        $this->item = $this->data;
    }

    public function envelope(): Envelope
    {
        $status = $this->data['is_maintenance'] ? 'PEMBERITAHUAN PEMELIHARAAN' : 'SISTEM KEMBALI AKTIF';
        return new Envelope(
            subject: "[HECO by Himakes] {$status}: Informasi Penting Sesi Ujian",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.system_maintenance',
        );
    }
}
