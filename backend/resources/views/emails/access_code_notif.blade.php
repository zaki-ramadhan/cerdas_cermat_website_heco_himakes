@extends('emails.layouts.master', ['title' => 'Kode Akses Ujian HECO by Himakes'])

@section('content')
    <div class="title">Halo, {{ $item['name'] }}!</div>

    <p class="text">
        Anda telah resmi terdaftar sebagai peserta dalam kompetisi <span class="highlight">Health Competency Online (HECO) by Himakes</span>.
    </p>

    <p class="text">
        Berikut adalah Kode Akses unik yang wajib Anda gunakan untuk masuk ke ruang ujian:
    </p>

    <!-- Access Code Box -->
    <div style="background-color: #f1f5f9; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 40px; text-align: center; margin: 30px 0;">
        <div style="font-size: 56px; font-family: 'Courier New', Courier, monospace; font-weight: 600; color: #1e293b; letter-spacing: 12px; line-height: 1;">
            {{ $item['code'] }}
        </div>
        <div style="font-size: 13px; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; margin-top: 20px;">
            Simpan dan Jangan Bagikan Kode Ini
        </div>
    </div>

    <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin-bottom: 30px; border-left: 4px solid #2563eb;">
        <p style="margin: 0; font-size: 15px; color: #475569; line-height: 1.6;">
            <strong>Petunjuk Penting:</strong><br>
            • Kode ini hanya berlaku untuk satu kali pengerjaan.<br>
            @if(!empty($item['start_at_human']))
            • Kode mulai dapat digunakan pada <strong>{{ $item['start_at_human'] }}</strong>.<br>
            @endif
            @if(!empty($item['expires_at_human']))
            • Kode ini aktif sampai <strong>{{ $item['expires_at_human'] }}</strong>.<br>
            @endif
            • Pastikan koneksi internet Anda stabil sebelum memulai.<br>
            • Seluruh aktivitas ujian diawasi oleh sistem anti-kecurangan terintegrasi.<br>
            • Jika kode tidak dapat digunakan, balas email ini atau hubungi <strong>{{ config('mail.from.address') }}</strong>.
        </p>
    </div>

    <div style="text-align: center;">
        <a href="{{ config('app.frontend_url', 'http://localhost:5173') . '/login' }}" class="btn">Mulai Persiapan Ujian</a>
    </div>

    <p class="text" style="text-align: center; margin-top: 40px; font-size: 14px;">
        Selamat berjuang dan tunjukkan kemampuan terbaik Anda!<br>
        <span style="font-weight: 600;">Tim Panitia HECO by Himakes</span>
    </p>
@endsection
