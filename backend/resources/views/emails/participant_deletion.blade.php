<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pemberitahuan Penghapusan Akun</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:24px 0;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                    <tr>
                        <td style="padding:24px 28px;border-bottom:1px solid #e2e8f0;">
                            <h1 style="margin:0;font-size:18px;line-height:1.4;color:#0f172a;">Pemberitahuan Penghapusan Akun</h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:24px 28px;">
                            <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#334155;">
                                Halo {{ $name ?? 'Peserta' }},
                            </p>
                            <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#334155;">
                                Kami informasikan bahwa akun peserta Anda akan dihapus dari sistem HECO by Himakes.
                                Penghapusan ini bersifat permanen dan mencakup riwayat ujian Anda.
                            </p>
                            @if (!empty($reason))
                                <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#334155;">
                                    Alasan: {{ $reason }}
                                </p>
                            @endif
                            <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#334155;">
                                Jika Anda membutuhkan klarifikasi lebih lanjut, silakan hubungi panitia melalui kontak resmi yang tersedia.
                            </p>
                            <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">
                                Terima kasih atas partisipasi Anda.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 28px;border-top:1px solid #e2e8f0;background:#f8fafc;">
                            <p style="margin:0;font-size:12px;color:#64748b;">
                                HECO by Himakes
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
