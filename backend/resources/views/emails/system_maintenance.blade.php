@extends('emails.layouts.master', ['title' => 'Pemberitahuan Pemeliharaan Sistem HECO'])

@section('content')
    <div class="title" style="color: #ea580c;">Pemberitahuan Pemeliharaan Sistem ⚙️</div>

    <p class="text">
        Halo, {{ $item['name'] }}! Kami ingin menginformasikan bahwa <span class="highlight" style="color: #2563eb;">Sistem Ujian HECO by Himakes</span> akan segera memasuki tahap pemeliharaan rutin.
    </p>

    <div style="background-color: #fff7ed; border: 1px solid #ffedd5; border-radius: 12px; padding: 30px; margin-bottom: 30px;">
        <p style="margin: 0; font-size: 15px; color: #9a3412; line-height: 1.6;">
            <strong>Jadwal Pemeliharaan:</strong><br>
            • Mulai: <span style="font-weight: 600;">{{ $item['start_time'] }}</span><br>
            • Estimasi Selesai: <span style="font-weight: 600;">{{ $item['end_time'] }}</span>
        </p>
    </div>

    <p class="text">
        Selama periode ini, seluruh akses ke dashboard peserta dan pengerjaan ujian akan dinonaktifkan sementara. Kami menyarankan Anda untuk menyelesaikan sesi ujian atau mengunduh sertifikat sebelum jadwal tersebut dimulai.
    </p>

    <p class="text">
        Mohon maaf atas ketidaknyamanan ini. Upaya ini kami lakukan untuk meningkatkan performa dan keamanan platform demi pengalaman ujian yang lebih baik bagi seluruh peserta.
    </p>

    <div style="text-align: center; margin-top: 32px;">
        <a href="{{ config('app.frontend_url', 'http://localhost:5173') }}" class="btn" style="background-color: #f59e0b;">Cek Status Sistem</a>
    </div>

    <p class="text" style="text-align: center; margin-top: 40px; font-size: 14px;">
        Terima kasih atas pengertian dan kerjasamanya.<br>
        <span style="font-weight: 600;">Tim IT & Admin HECO by Himakes</span>
    </p>
@endsection
