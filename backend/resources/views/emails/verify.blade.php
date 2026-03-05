@extends('emails.layouts.master', ['title' => 'Aktivasi Akun HECO'])

@section('content')
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <!-- Logo & Header -->
        <tr>
            <td align="center" style="padding-bottom: 25px;">
                <img src="https://img.icons8.com/ios-filled/100/1f2937/brain--v1.png" alt="Logo" width="36" height="36" style="margin-bottom: 8px;">
                <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.15em; color: #6b7280; text-transform: uppercase;">HIMAKES</p>
            </td>
        </tr>

        <!-- Verification Icon -->
        <tr>
            <td align="center" style="padding-bottom: 30px;">
                <img src="https://img.icons8.com/ios-filled/100/1f2937/sent.png" alt="Verification" width="36" height="36">
            </td>
        </tr>

        <!-- Greeting -->
        <tr>
            <td align="center" style="padding-bottom: 20px;">
                <h1 style="margin: 0; font-size: 22px; font-weight: 700; color: #111827; line-height: 1.3;">
                    Konfirmasi Email Anda! 🖖
                </h1>
            </td>
        </tr>

        <!-- Intro Text -->
        <tr>
            <td align="center" style="padding-bottom: 40px;">
                <p style="margin: 0; font-size: 14px; color: #4b5563; line-height: 1.6; max-width: 440px;">
                    Halo <strong>{{ $name }}</strong>, terima kasih telah bergabung dalam kompetisi **HECO by Himakes**. Satu langkah terakhir sebelum Anda dapat memulai ujian, silakan konfirmasi email Anda.
                </p>
            </td>
        </tr>

        <!-- CTA Button -->
        <tr>
            <td align="center" style="padding-bottom: 45px;">
                <a href="{{ $url }}" class="btn" style="min-width: 220px;">
                    Aktivasi Akun Saya
                </a>
            </td>
        </tr>

        <!-- Info Box (Light Blue) -->
        <tr>
            <td align="center" style="padding-bottom: 40px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                    <tr>
                        <td align="center" style="background-color: #eff6ff; border: 1px solid #dbeafe; border-radius: 12px; padding: 25px;">
                            <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #1e40af;">
                                🔐 Keamanan & Privasi
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #3b82f6; line-height: 1.5; max-width: 380px;">
                                Link verifikasi ini hanya berlaku selama 60 menit demi keamanan data Anda.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>

        <!-- Divider Line -->
        <tr>
            <td style="border-bottom: 1px solid #f3f4f6; padding-bottom: 10px;"></td>
        </tr>

        <!-- Instruction List -->
        <tr>
            <td align="left" style="padding: 40px 0;">
                <p style="margin: 0 0 25px 0; font-size: 13px; font-weight: 700; color: #111827; text-align: center; text-transform: uppercase; letter-spacing: 0.05em;">
                    📂 INFORMASI TAMBAHAN:
                </p>
                
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 460px; margin: 0 auto;">
                    <tr>
                        <td width="30" valign="top" style="padding-bottom: 18px; font-size: 14px; color: #2563eb; font-weight: 700;">1.</td>
                        <td style="padding-bottom: 18px; font-size: 14px; color: #4b5563; line-height: 1.5;">
                            <strong style="color: #374151;">Aktivasi Instan:</strong> Setelah verifikasi, Anda dapat langsung login dan memasukkan Kode Akses.
                        </td>
                    </tr>
                    <tr>
                        <td width="30" valign="top" style="padding-bottom: 18px; font-size: 14px; color: #2563eb; font-weight: 700;">2.</td>
                        <td style="padding-bottom: 18px; font-size: 14px; color: #4b5563; line-height: 1.5;">
                            <strong style="color: #374151;">Kesalahan Pendaftaran:</strong> Jika Anda tidak mendaftar di sistem kami, silakan abaikan email ini.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>

        <!-- Manual Link Box (Gray) -->
        <tr>
            <td align="center">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                    <tr>
                        <td align="center" style="background-color: #f9fafb; border: 1px solid #f3f4f6; border-radius: 12px; padding: 20px;">
                            <p style="margin: 0 0 10px 0; font-size: 11px; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.1em;">Atau salin link berikut:</p>
                            <p style="margin: 0; font-size: 11px; color: #3b82f6; word-break: break-all; font-family: 'Inter', sans-serif;">
                                {{ $url }}
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
@endsection