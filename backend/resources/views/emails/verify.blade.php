@extends('emails.layouts.master', ['title' => 'Aktivasi Akun HECO by Himakes'])

@section('content')
    <div class="title">Selamat Datang di HECO! 👋</div>

    <p class="text">
        Halo, {{ $name }}! Terima kasih telah mendaftar di kompetisi <span class="highlight">Health Competency Online (HECO) by Himakes</span>.
    </p>

    <p class="text">
        Langkah terakhir untuk mengaktifkan akun Anda adalah dengan melakukan verifikasi alamat email melalui tombol di bawah ini:
    </p>

    <div style="text-align: center; margin: 35px 0;">
        <a href="{{ $url }}" class="btn">Aktivasi Akun Saya</a>
    </div>

    <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; border: 1px solid #e2e8f0;">
        <p style="margin: 0; font-size: 14px; color: #64748b; line-height: 1.6;">
            <strong>Catatan:</strong> Tautan verifikasi ini hanya berlaku selama 60 menit. Jika Anda tidak merasa melakukan pendaftaran ini, harap abaikan email ini.
        </p>
    </div>

    <p class="text" style="text-align: center; margin-top: 40px; font-size: 14px;">
        Mari bergabung dan berkompetisi secara sportif!<br>
        <span style="font-weight: 600;">Tim Panitia HECO by Himakes</span>
    </p>
@endsection
