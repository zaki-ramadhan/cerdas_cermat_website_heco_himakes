@extends('emails.layouts.master', ['title' => 'Pemberitahuan Pemeliharaan Sistem HECO'])

@section('content')
    <div class="title" style="color: {{ !empty($item['is_maintenance']) ? '#ea580c' : '#059669' }};">
        {{ !empty($item['is_maintenance']) ? 'Pemberitahuan Pemeliharaan Sistem ⚙️' : 'Sistem Kembali Aktif ✅' }}
    </div>

    <p class="text">
        Halo, {{ $item['name'] }}!
        @if(!empty($item['is_maintenance']))
        Kami ingin menginformasikan bahwa <span class="highlight" style="color: #2563eb;">Sistem Ujian HECO by Himakes</span> akan segera memasuki tahap pemeliharaan rutin.
        @else
        Kami ingin menginformasikan bahwa <span class="highlight" style="color: #2563eb;">Sistem Ujian HECO by Himakes</span> telah kembali aktif dan dapat diakses kembali.
        @endif
    </p>

    <div style="background-color: {{ !empty($item['is_maintenance']) ? '#fff7ed' : '#ecfdf5' }}; border: 1px solid {{ !empty($item['is_maintenance']) ? '#ffedd5' : '#d1fae5' }}; border-radius: 12px; padding: 30px; margin-bottom: 30px;">
        <p style="margin: 0; font-size: 15px; color: {{ !empty($item['is_maintenance']) ? '#9a3412' : '#166534' }}; line-height: 1.6;">
            <strong>{{ !empty($item['is_maintenance']) ? 'Jadwal Pemeliharaan' : 'Ringkasan Pemulihan Sistem' }}:</strong><br>
            • Mulai: <span style="font-weight: 600;">{{ $item['start_time'] }}</span><br>
            • Estimasi Selesai: <span style="font-weight: 600;">{{ $item['end_time'] }}</span>
        </p>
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
        <a href="{{ config('app.frontend_url', 'http://localhost:5173') }}" class="btn" style="background-color: {{ !empty($item['is_maintenance']) ? '#f59e0b' : '#059669' }};">
            {{ !empty($item['is_maintenance']) ? 'Cek Status Sistem' : 'Masuk ke Sistem' }}
        </a>
    </div>

    <p class="text" style="text-align: center; margin-top: 40px; font-size: 14px;">
        Terima kasih atas pengertian dan kerjasamanya.<br>
        <span style="font-weight: 600;">Tim IT & Admin HECO by Himakes</span>
    </p>
@endsection
