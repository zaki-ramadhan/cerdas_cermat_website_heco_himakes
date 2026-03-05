@extends('emails.layouts.master', ['title' => 'Kode Akses Ujian HECO'])

@section('content')
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <!-- Logo & Header -->
        <tr>
            <td align="center" style="padding-bottom: 25px;">
                <img src="https://img.icons8.com/ios-filled/100/1f2937/brain--v1.png" alt="Logo" width="30" height="30" style="margin-bottom: 10px;">
                <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.15em; color: #9ca3af; text-transform: uppercase;">HIMAKES</p>
            </td>
        </tr>

        <!-- Award Icon -->
        <tr>
            <td align="center" style="padding-bottom: 30px;">
                <img src="https://img.icons8.com/ios-filled/100/1f2937/medal2.png" alt="Award" width="32" height="32">
            </td>
        </tr>

        <!-- Greeting -->
        <tr>
            <td align="center" style="padding-bottom: 25px;">
                <h1 style="margin: 0; font-size: 24px; font-weight: 700; color: #111827; line-height: 1.2;">
                    Halo {{ $user->name }}! 🎓
                </h1>
            </td>
        </tr>

        <!-- Intro Text -->
        <tr>
            <td align="center" style="padding-bottom: 45px;">
                <p style="margin: 0; font-size: 15px; color: #6b7280; line-height: 1.6; max-width: 440px; text-align: center;">
                    Terima kasih telah berpartisipasi dalam kompetisi <strong>HECO by Himakes</strong>. Kami mengapresiasi kerja keras yang Anda tunjukkan selama ujian berlangsung.
                </p>
            </td>
        </tr>

        <!-- Access Code Box (Grey Border, White Background) -->
        <tr>
            <td align="center" style="padding-bottom: 30px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                    <tr>
                        <td align="center" style="border: 1px solid #e5e7eb; border-radius: 8px; padding: 45px 20px;">
                            <p style="margin: 0 0 20px 0; font-size: 11px; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.1em;">KODE AKSES UJIAN ANDA:</p>
                            <div style="font-family: 'Play', sans-serif; font-size: 64px; font-weight: 700; color: #111827; letter-spacing: 0.1em; line-height: 1;">
                                {{ $accessCode->code }}
                            </div>
                            <p style="margin: 20px 0 0 0; font-size: 15px; color: #6b7280; font-weight: 500;">Poin</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>

        <!-- Info Box (Light Blue) -->
        <tr>
            <td align="center" style="padding-bottom: 50px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                    <tr>
                        <td align="center" style="background-color: #eff6ff; border: 1px solid #dbeafe; border-radius: 12px; padding: 25px;">
                            <p style="margin: 0 0 10px 0; font-size: 14px; font-weight: 700; color: #1e40af;">
                                🏆 Prestasi Luar Biasa!
                            </p>
                            <p style="margin: 0; font-size: 13px; color: #3b82f6; line-height: 1.6; max-width: 380px;">
                                Selamat! Anda sedang dalam tahap mengikuti ujian kompetisi ini. Performa luar biasa sangat kami nantikan dari Anda!
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>

        <!-- Divider Line -->
        <tr>
            <td style="border-bottom: 1px solid #f3f4f6;"></td>
        </tr>

        <!-- Attached Files List -->
        <tr>
            <td align="left" style="padding: 45px 0;">
                <p style="margin: 0 0 25px 0; font-size: 13px; font-weight: 700; color: #111827; text-align: center; text-transform: uppercase; letter-spacing: 0.05em;">
                    📂 HASIL RESMI TERLAMPIR:
                </p>
                
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 440px; margin: 0 auto;">
                    <tr>
                        <td width="30" valign="top" style="padding-bottom: 18px; font-size: 15px; color: #2563eb; font-weight: 700;">1.</td>
                        <td style="padding-bottom: 18px; font-size: 15px; color: #4b5563; line-height: 1.5;">
                            <strong style="color: #111827;">Sertifikat Penghargaan:</strong> Bukti partisipasi dan prestasi.
                        </td>
                    </tr>
                    <tr>
                        <td width="30" valign="top" style="padding-bottom: 18px; font-size: 15px; color: #2563eb; font-weight: 700;">2.</td>
                        <td style="padding-bottom: 18px; font-size: 15px; color: #4b5563; line-height: 1.5;">
                            <strong style="color: #111827;">Laporan Hasil Detail:</strong> Rekapitulasi poin dan status verifikasi.
                        </td>
                    </tr>
                    <tr>
                        <td width="30" valign="top" style="padding-bottom: 18px; font-size: 15px; color: #2563eb; font-weight: 700;">3.</td>
                        <td style="padding-bottom: 18px; font-size: 15px; color: #4b5563; line-height: 1.5;">
                            <strong style="color: #111827;">Laporan Transparansi:</strong> Daftar peringkat 10 besar peserta.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>

        <!-- CTA Button -->
        <tr>
            <td align="center" style="padding-top: 10px;">
                <a href="{{ config('app.frontend_url') . '/login' }}" class="btn">
                    Masuk ke Dashboard
                </a>
            </td>
        </tr>
    </table>
@endsection