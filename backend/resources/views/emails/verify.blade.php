@extends('emails.layouts.master', ['title' => 'Aktivasi Akun HECO by Himakes'])

@section('content')
    <div class="greeting">Halo, {{ $name }}! 👋</div>

    <p class="text">
        Terima kasih telah bergabung di <span class="app-brand">HECO by Himakes</span>. Satu langkah terakhir sebelum Anda dapat memulai ujian, silakan konfirmasi email Anda dengan menekan tombol di bawah ini:
    </p>

    <div class="text-center" style="margin: 32px 0;">
        <a href="{{ $url }}" class="btn">Konfirmasi Alamat Email</a>
    </div>

    <p class="text text-sm">
        Link verifikasi ini hanya berlaku selama <strong class="font-semibold">60 menit</strong> demi keamanan data Anda. Jika Anda merasa tidak pernah mendaftar di sistem kami, silakan abaikan email ini.
    </p>

    <p class="text text-sm" style="margin-top: 10px;">
        Untuk keamanan akun, mohon jangan bagikan link ini kepada siapa pun. Selamat berkompetisi bersama <span class="app-brand">HECO by Himakes</span>!
    </p>
@endsection