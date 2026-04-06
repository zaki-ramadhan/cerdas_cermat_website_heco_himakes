@extends('emails.layouts.master', ['title' => 'Kode Akses Ujian HECO by Himakes'])

@section('content')
    <div class="greeting">Halo, {{ $user->name }}!</div>

    <p class="text">
        Kami menerima permintaan untuk masuk ke akun Anda di <span class="app-brand">HECO by Himakes</span>. Untuk melanjutkan pengerjaan ujian, silakan masukkan kode akses di bawah ini:
    </p>

    <div class="code-container">
        <p class="code-value">{{ $accessCode->code }}</p>
    </div>

    <p class="text text-sm">
        Kode ini hanya dapat digunakan oleh akun Anda. Jika Anda tidak merasa meminta kode ini, silakan hubungi panitia melalui grup koordinasi resmi.
    </p>

    <p class="text text-sm">
        Untuk keamanan akun, jangan bagikan kode ini kepada siapa pun. Terima kasih telah menggunakan <span class="app-brand">HECO by Himakes</span>.
    </p>
@endsection