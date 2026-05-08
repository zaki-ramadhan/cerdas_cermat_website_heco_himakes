@extends('emails.layouts.master', ['title' => 'Pemberitahuan Pemeliharaan Sistem HECO'])

@section('content')
    <p class="eyebrow">{{ !empty($item['is_maintenance']) ? 'Pemeliharaan Sistem' : 'Pemulihan Sistem' }}</p>
    <h1 class="title" style="color: {{ !empty($item['is_maintenance']) ? '#c2410c' : '#047857' }};">
        {{ !empty($item['is_maintenance']) ? 'Pemberitahuan Pemeliharaan Sistem' : 'Sistem Kembali Aktif' }}
    </h1>

    <p class="text">
        Halo, {{ $item['name'] ?? 'Peserta HECO' }}!
        @if(!empty($item['is_maintenance']))
        Kami ingin menginformasikan bahwa <span class="highlight" style="color: #2563eb;">Sistem Ujian HECO by Himakes</span> akan segera memasuki tahap pemeliharaan rutin.
        @else
        Kami ingin menginformasikan bahwa <span class="highlight" style="color: #2563eb;">Sistem Ujian HECO by Himakes</span> telah kembali aktif dan dapat diakses kembali.
        @endif
    </p>

    <div class="panel {{ !empty($item['is_maintenance']) ? 'panel-warning' : 'panel-success' }}">
        <p class="panel-title">{{ !empty($item['is_maintenance']) ? 'Jadwal Pemeliharaan' : 'Ringkasan Pemulihan Sistem' }}</p>
        <ul class="meta-list">
            <li><span class="meta-label">Mulai:</span> {{ $item['start_time'] ?? 'Mengikuti pembaruan sistem' }}</li>
            <li><span class="meta-label">Estimasi Selesai:</span> {{ $item['end_time'] ?? 'Akan diinformasikan kembali' }}</li>
            <li><span class="meta-label">Estimasi Durasi:</span> {{ $item['maintenance_duration'] ?? 'Sesuai pembaruan panitia' }}</li>
        </ul>
    </div>

    <p class="text">
        @if(!empty($item['is_maintenance']))
        Selama periode ini, seluruh akses ke dashboard peserta dan pengerjaan ujian akan dinonaktifkan sementara. Kami menyarankan Anda untuk menyelesaikan sesi ujian atau mengunduh dokumen pribadi sebelum jadwal tersebut dimulai.
        @else
        Anda sudah dapat kembali masuk ke dashboard untuk melanjutkan aktivitas yang tersedia. Jika sebelumnya ada gangguan akses, silakan muat ulang halaman atau masuk kembali ke akun Anda.
        @endif
    </p>

    <p class="text">
        @if(!empty($item['is_maintenance']))
        Mohon maaf atas ketidaknyamanan ini. Upaya ini kami lakukan untuk meningkatkan performa dan keamanan platform demi pengalaman ujian yang lebih baik bagi seluruh peserta.
        @else
        Terima kasih atas kesabaran Anda selama proses pemeliharaan berlangsung. Pembaruan ini dilakukan untuk menjaga performa dan keamanan platform.
        @endif
    </p>

    <div style="text-align: center; margin-top: 32px;">
        <a href="{{ rtrim(config('app.frontend_url', config('app.url')), '/') }}" class="btn" style="{{ !empty($item['is_maintenance']) ? 'background-color: #ea580c; box-shadow: 0 10px 20px rgba(234, 88, 12, 0.18);' : 'background-color: #059669; box-shadow: 0 10px 20px rgba(5, 150, 105, 0.18);' }}">
            {{ !empty($item['is_maintenance']) ? 'Cek Status Sistem' : 'Masuk ke Sistem' }}
        </a>
    </div>

    <p class="closing">
        Terima kasih atas pengertian dan kerja samanya.<br>
        <strong>Tim Admin Sistem HECO by Himakes</strong>
    </p>
@endsection
