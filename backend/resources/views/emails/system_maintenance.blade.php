@extends('emails.layouts.master', ['title' => 'Pemberitahuan Sistem HECO by Himakes'])

@section('content')
    <div class="greeting">
        @if($data['is_maintenance'])
            Pemeliharaan Sistem Sedang Berlangsung 🛠️
        @else
            Sistem Kembali Beroperasi! ✅
        @endif
    </div>

    @if($data['is_maintenance'])
        <p class="text">
            Sistem <span class="app-brand">HECO by Himakes</span> saat ini sedang memasuki mode pemeliharaan rutin untuk meningkatkan performa dan stabilitas aplikasi.
        </p>

        <div class="code-container">
            <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.1em;">ESTIMASI DURASI</p>
            <p class="code-value" style="letter-spacing: normal;">{{ $data['duration'] ?? '15-20 Menit' }}</p>
        </div>

        <p class="text text-sm">
            Jangan khawatir, seluruh progres jawaban Anda telah <strong class="font-semibold">tersimpan otomatis</strong> secara aman di basis data kami. Anda dapat melanjutkan pengerjaan ujian segera setelah pemeliharaan selesai.
        </p>
    @else
        <p class="text">
            Kabar baik! Pemeliharaan sistem <span class="app-brand">HECO by Himakes</span> telah selesai dilakukan. Anda sekarang dapat melanjutkan pengerjaan ujian dari titik terakhir Anda berhenti dengan aman.
        </p>

        <div class="text-center" style="margin: 32px 0;">
            <a href="{{ config('app.frontend_url', 'http://localhost:5173') . '/login' }}" class="btn">Lanjutkan Ujian Sekarang</a>
        </div>
    @endif

    <p class="text text-sm text-center" style="margin-top: 32px;">
        Terima kasih atas kesabaran Anda bersama <span class="app-brand">HECO by Himakes</span>.
    </p>
@endsection