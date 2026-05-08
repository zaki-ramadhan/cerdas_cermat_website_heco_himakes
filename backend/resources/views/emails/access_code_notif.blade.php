@extends('emails.layouts.master', ['title' => 'Kode Akses Ujian HECO by Himakes'])

@section('content')
    <p class="eyebrow">Kode Akses Ujian</p>
    <h1 class="title">Halo, {{ $item['name'] }}</h1>

    <p class="text">
        Anda telah resmi terdaftar sebagai peserta dalam kompetisi <span class="highlight">Health Competency Online (HECO) by Himakes</span>.
    </p>

    <p class="text">
        Berikut adalah Kode Akses unik yang wajib Anda gunakan untuk masuk ke ruang ujian:
    </p>

    <div class="code-card">
        <div class="code-value" style="font-family: 'Schibsted Grotesk', 'Inter', Arial, sans-serif !important;">
            {{ $item['code'] }}
        </div>
        <div class="code-label">
            Simpan dan Jangan Bagikan Kode Ini
        </div>
    </div>

    <div class="panel panel-info">
        <p class="panel-title">Rincian Penggunaan</p>
        <ul class="meta-list">
            <li><span class="meta-label">Durasi Ujian:</span> {{ $item['duration_human'] ?? ($item['duration'] . ' menit') }}</li>
            <li><span class="meta-label">Batas Pemakaian:</span> {{ $item['usage_limit_human'] ?? 'Sesuai kebijakan panitia' }}</li>
            @if(!empty($item['start_at_human']))
            <li><span class="meta-label">Mulai Aktif:</span> {{ $item['start_at_human'] }}</li>
            @endif
            @if(!empty($item['expires_at_human']))
            <li><span class="meta-label">Batas Akhir:</span> {{ $item['expires_at_human'] }}</li>
            @endif
            <li><span class="meta-label">Cara Pakai:</span> Gunakan kode ini saat diminta sebelum Anda masuk ke ruang ujian.</li>
            <li><span class="meta-label">Pengguna HP:</span> Jika tautan email terbuka di browser bawaan aplikasi email, salin kode akses lalu buka halaman peserta dari browser utama Anda.</li>
            <li><span class="meta-label">Persiapan:</span> Pastikan koneksi internet stabil sebelum memulai ujian.</li>
            <li><span class="meta-label">Pengawasan:</span> Seluruh aktivitas ujian diawasi oleh sistem anti-kecurangan terintegrasi.</li>
            <li><span class="meta-label">Bantuan:</span> Jika kode tidak dapat digunakan, hubungi <strong>{{ config('mail.from.address') }}</strong>.</li>
        </ul>
    </div>

    <div style="text-align: center;">
        <a href="{{ rtrim(config('app.frontend_url', config('app.url')), '/') . '/login' }}" class="btn">Mulai Persiapan Ujian</a>
    </div>

    <p class="closing">
        Selamat berjuang dan tunjukkan kemampuan terbaik Anda.<br>
        <strong>Tim Panitia HECO by Himakes</strong>
    </p>
@endsection
