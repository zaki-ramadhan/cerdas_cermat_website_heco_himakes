@extends('emails.layouts.master', ['title' => 'Aktivasi Akun HECO by Himakes'])

@section('content')
    <p class="eyebrow">Aktivasi Akun</p>
    <h1 class="title">Selamat Datang di HECO</h1>

    <p class="text">
        Halo, {{ $name }}! Terima kasih telah mendaftar di kompetisi <span class="highlight">Health Competency Online (HECO) by Himakes</span>.
    </p>

    <p class="text">
        Langkah terakhir untuk mengaktifkan akun Anda adalah memverifikasi alamat email melalui tombol di bawah ini.
    </p>

    <div class="hero-card">
        <p class="panel-title">Selesaikan Aktivasi Akun</p>
        <p class="panel-text">
            Setelah email diverifikasi, Anda dapat masuk ke akun, membuka dashboard, dan melanjutkan persiapan ujian seperti biasa.
        </p>
    </div>

    <div style="text-align: center; margin: 30px 0 28px 0;">
        <a href="{{ $url }}" class="btn">Aktivasi Akun Saya</a>
    </div>

    <div class="panel panel-info">
        <p class="panel-title">Jika Tombol Tidak Berfungsi</p>
        <p class="panel-text">
            Salin dan buka tautan berikut di browser Anda:
            <br>
            <span style="word-break: break-all; color: #1d4ed8;">{{ $url }}</span>
        </p>
    </div>

    <div class="note-card">
        <p class="note">
            <strong>Catatan:</strong> Tautan verifikasi ini hanya berlaku selama 60 menit. Setelah akun aktif, Anda dapat masuk ke dashboard, memeriksa status ujian, dan melanjutkan persiapan sesuai arahan panitia. Jika Anda tidak merasa melakukan pendaftaran ini, Anda dapat mengabaikan email ini.
        </p>
    </div>

    <p class="closing">
        Mari bergabung dan berkompetisi secara sportif.<br>
        <strong>Tim Panitia HECO by Himakes</strong>
    </p>
@endsection
