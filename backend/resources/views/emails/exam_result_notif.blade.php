@extends('emails.layouts.master', ['title' => 'Hasil Resmi Ujian HECO'])

@section('content')
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <!-- Logo & Header -->
        <tr>
            <td align="center" style="padding-bottom: 25px;">
                <img src="https://img.icons8.com/ios-filled/100/1f2937/brain--v1.png" alt="Logo" width="36" height="36" style="margin-bottom: 8px;">
                <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.15em; color: #6b7280; text-transform: uppercase;">HIMAKES</p>
            </td>
        </tr>

        <!-- Award Icon -->
        <tr>
            <td align="center" style="padding-bottom: 30px;">
                <img src="https://img.icons8.com/ios-filled/100/1f2937/medal2.png" alt="Award" width="36" height="36">
            </td>
        </tr>

        <!-- Greeting -->
        <tr>
            <td align="center" style="padding-bottom: 20px;">
                <h1 style="margin: 0; font-size: 22px; font-weight: 700; color: #111827; line-height: 1.3;">
                    Halo {{ $item['name'] }}! 🎓
                </h1>
            </td>
        </tr>

        <!-- Intro Text -->
        <tr>
            <td align="center" style="padding-bottom: 40px;">
                <p style="margin: 0; font-size: 14px; color: #4b5563; line-height: 1.6; max-width: 440px;">
                    Terima kasih telah berpartisipasi dalam kompetisi **HECO by Himakes**. Kami mengapresiasi kerja keras yang Anda tunjukkan selama ujian berlangsung.
                </p>
            </td>
        </tr>

        <!-- Score Box (Gray) -->
        <tr>
            <td align="center" style="padding-bottom: 25px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                    <tr>
                        <td align="center" style="background-color: #f9fafb; border: 1px solid #f3f4f6; border-radius: 12px; padding: 40px 20px;">
                            <p style="margin: 0 0 15px 0; font-size: 11px; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.1em;">SKOR AKHIR UJIAN ANDA:</p>
                            <div style="font-family: 'Play', sans-serif; font-size: 72px; font-weight: 700; color: #111827; letter-spacing: -0.02em; line-height: 1;">
                                {{ $item['score'] }}
                            </div>
                            <p style="margin: 15px 0 0 0; font-size: 14px; color: #6b7280; font-weight: 500;">Poin</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>

        <!-- Achievement Box (Light Blue) -->
        @if($item['status'] !== 'cheated')
        <tr>
            <td align="center" style="padding-bottom: 45px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                    <tr>
                        <td align="center" style="background-color: #eff6ff; border: 1px solid #dbeafe; border-radius: 12px; padding: 25px;">
                            <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #1e40af;">
                                🏆 Prestasi Luar Biasa!
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #3b82f6; line-height: 1.5; max-width: 380px;">
                                Selamat! Anda telah menyelesaikan kompetisi ini dengan baik. Performa Anda mencerminkan dedikasi yang tinggi.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
        @else
        <tr>
            <td align="center" style="padding-bottom: 45px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                    <tr>
                        <td align="center" style="background-color: #fef2f2; border: 1px solid #fee2e2; border-radius: 12px; padding: 25px;">
                            <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #b91c1c;">
                                ⚠️ Status Verifikasi: Diskualifikasi
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #ef4444; line-height: 1.5;">
                                Mohon maaf, sistem mendeteksi adanya pelanggaran selama ujian berlangsung.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
        @endif

        <!-- Divider Line -->
        <tr>
            <td style="border-bottom: 1px solid #f3f4f6; padding-bottom: 10px;"></td>
        </tr>

        <!-- Attached Files List -->
        <tr>
            <td align="left" style="padding: 40px 0;">
                <p style="margin: 0 0 25px 0; font-size: 13px; font-weight: 700; color: #111827; text-align: center; text-transform: uppercase; letter-spacing: 0.05em;">
                    📂 HASIL RESMI TERLAMPIR:
                </p>
                
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 460px; margin: 0 auto;">
                    @if($item['status'] !== 'cheated')
                    <tr>
                        <td width="30" valign="top" style="padding-bottom: 18px; font-size: 14px; color: #2563eb; font-weight: 700;">1.</td>
                        <td style="padding-bottom: 18px; font-size: 14px; color: #4b5563; line-height: 1.5;">
                            <strong style="color: #374151;">Sertifikat Penghargaan:</strong> Bukti partisipasi dan prestasi.
                        </td>
                    </tr>
                    <tr>
                        <td width="30" valign="top" style="padding-bottom: 18px; font-size: 14px; color: #2563eb; font-weight: 700;">2.</td>
                        <td style="padding-bottom: 18px; font-size: 14px; color: #4b5563; line-height: 1.5;">
                            <strong style="color: #374151;">Laporan Hasil Detail:</strong> Rekapitulasi poin dan status verifikasi.
                        </td>
                    </tr>
                    @endif
                    <tr>
                        <td width="30" valign="top" style="padding-bottom: 18px; font-size: 14px; color: #2563eb; font-weight: 700;">{{ $item['status'] !== 'cheated' ? '3.' : '1.' }}</td>
                        <td style="padding-bottom: 18px; font-size: 14px; color: #4b5563; line-height: 1.5;">
                            <strong style="color: #374151;">Laporan Transparansi:</strong> Daftar peringkat 10 besar peserta.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>

        <!-- CTA Button -->
        <tr>
            <td align="center" style="padding-bottom: 20px;">
                <a href="{{ config('app.frontend_url') . '/login' }}" class="btn" style="min-width: 220px;">
                    Masuk ke Dashboard
                </a>
            </td>
        </tr>
    </table>
@endsection