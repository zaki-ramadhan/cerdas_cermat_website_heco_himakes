@extends('emails.layouts.master', ['title' => 'Pemberitahuan Pemeliharaan Sistem HECO'])

@section('content')
    <!-- Hero Header -->
    <div style="text-align: center; margin-bottom: 35px;">
        <img src="https://lucide.dev/api/icons/settings?stroke=%232563eb&stroke-width=1.5&size=48" alt="Settings" width="48" height="48" style="display: block; margin: 0 auto 25px auto;">
        
        @if($data['is_maintenance'])
        <h1 class="hero-title" style="margin: 0; font-size: 26px; font-weight: 600; color: #1e293b; letter-spacing: -0.01em; line-height: 1.3; text-align: center;">
            Pemeliharaan Sistem Sedang Berlangsung 🛠️
        </h1>
        <p style="margin: 20px 0 0 0; font-size: 15px; color: #64748b; line-height: 1.6; text-align: center; max-width: 440px; margin: 20px auto 0 auto;">
            Halo Peserta HECO, kami memohon maaf atas ketidaknyamanan Anda. Saat ini, sistem **HECO by Himakes** sedang memasuki mode pemeliharaan rutin.
        </p>
        @else
        <h1 class="hero-title" style="margin: 0; font-size: 26px; font-weight: 600; color: #1e293b; letter-spacing: -0.01em; line-height: 1.3; text-align: center;">
            Sistem Kembali Aktif! ✅
        </h1>
        <p style="margin: 20px 0 0 0; font-size: 15px; color: #64748b; line-height: 1.6; text-align: center; max-width: 440px; margin: 20px auto 0 auto;">
            Kabar baik! Pemeliharaan sistem telah selesai. Anda dapat segera menyegarkan halaman untuk melanjutkan pengerjaan ujian.
        </p>
        @endif
    </div>

    <!-- Status Panel (Center-aligned) -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 35px;">
        <tr>
            <td align="center" style="background-color: #f8fafc; border-radius: 12px; padding: 25px; border: 1px dashed #cbd5e1; text-align: center;">
                @if($data['is_maintenance'])
                <p style="margin: 0 0 10px 0; font-size: 12px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.15em;">📊 Status Progres Ujian Anda:</p>
                <div style="font-family: 'IBM Plex Sans', sans-serif; font-size: 20px; font-weight: 600; color: #2563eb; letter-spacing: 0.1em; line-height: 1.4; text-align: center;">
                    TERSIMPAN OTOMATIS
                </div>
                <p style="margin: 10px 0 0 0; font-size: 14px; font-weight: 500; color: #64748b; text-align: center;">Seluruh progres jawaban Anda aman di database kami.</p>
                @else
                <p style="margin: 0 0 10px 0; font-size: 12px; font-weight: 600; color: #059669; text-transform: uppercase; letter-spacing: 0.15em;">Status Sistem:</p>
                <div style="font-family: 'IBM Plex Sans', sans-serif; font-size: 20px; font-weight: 600; color: #059669; letter-spacing: 0.1em; line-height: 1.4; text-align: center;">
                    OPERASIONAL NORMAL
                </div>
                <p style="margin: 10px 0 0 0; font-size: 14px; font-weight: 500; color: #64748b; text-align: center;">Silakan klik tombol di bawah untuk melanjutkan.</p>
                @endif
            </td>
        </tr>
    </table>

    <!-- Info Sections (Center-aligned list) -->
    <div style="border-top: 1px solid #f1f5f9; padding-top: 35px; text-align: center;">
        <h3 style="margin: 0 0 20px 0; font-size: 15px; font-weight: 600; color: #1e293b; text-align: center; text-transform: uppercase; letter-spacing: 1px;">📌 Detail & Estimasi:</h3>
        
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 30px; max-width: 420px; margin: 0 auto;">
            <tr>
                <td width="30" valign="top" style="font-size: 15px; color: #2563eb; font-weight: 600; padding-bottom: 12px;">1.</td>
                <td style="font-size: 15px; color: #475569; line-height: 1.5; text-align: left; padding-bottom: 12px;"><strong>Estimasi Durasi:</strong> {{ $data['duration'] ?? '15-20 Menit' }}. Sesi ujian dijeda sementara.</td>
            </tr>
            <tr>
                <td width="30" valign="top" style="font-size: 15px; color: #2563eb; font-weight: 600;">2.</td>
                <td style="font-size: 15px; color: #475569; line-height: 1.5; text-align: left;"><strong>Integritas Data:</strong> Kami menjamin seluruh progres Anda tidak hilang.</td>
            </tr>
        </table>
    </div>

    <!-- CTA Button -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top: 40px;">
        <tr>
            <td align="center" style="text-align: center;">
                @if(!$data['is_maintenance'])
                <a href="{{ config('app.frontend_url') . '/login' }}" style="display: inline-block; background-color: #2563eb; color: #ffffff !important; padding: 13px 34px; border-radius: 8px; font-weight: 600; font-size: 15px; text-decoration: none; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);">
                    Lanjutkan Ujian Sekarang &rarr;
                </a>
                @endif
            </td>
        </tr>
    </table>
@endsection
