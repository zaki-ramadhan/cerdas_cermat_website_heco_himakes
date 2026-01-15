<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verifikasi Email - Cerdas Cermat</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background-color: #f8fafc;
            margin: 0;
            padding: 0;
            color: #334155;
        }
        .container {
            max-width: 600px;
            margin: 40px auto;
            padding: 20px;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .logo {
            width: 64px;
            height: 64px;
            margin-bottom: 10px;
        }
        .brand-name {
            font-size: 24px;
            font-weight: 700;
            color: #18181b;
            letter-spacing: -0.025em;
        }
        .brand-accent {
            color: #2563eb;
        }
        
        /* Main Card */
        .main-card {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 16px;
            padding: 40px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
            text-align: center;
        }
        .welcome-badge {
            display: inline-block;
            background: #eff6ff;
            color: #2563eb;
            padding: 6px 16px;
            border-radius: 99px;
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            margin-bottom: 20px;
        }
        h1 {
            font-size: 24px;
            font-weight: 700;
            color: #18181b;
            margin: 0 0 16px 0;
            letter-spacing: -0.01em;
        }
        .greeting {
            font-size: 18px;
            font-weight: 400; /* Normal font, bukan grotesk/bold berlebih */
            color: #18181b;
            margin-bottom: 10px;
            display: block;
        }
        p {
            font-size: 15px;
            line-height: 1.6;
            color: #64748b;
            margin-bottom: 30px;
        }
        
        /* Button */
        .btn {
            display: inline-block;
            background-color: #18181b;
            color: #ffffff !important;
            padding: 14px 32px;
            border-radius: 10px;
            text-decoration: none;
            font-weight: 600;
            font-size: 14px; /* Diperkecil sedikit */
            transition: background 0.2s;
        }
        
        /* Grid Cards */
        .grid {
            display: table;
            width: 100%;
            border-spacing: 12px 0;
            margin-top: 24px;
        }
        .grid-col {
            display: table-cell;
            width: 50%;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 20px;
            vertical-align: top;
        }
        .grid-title {
            font-size: 14px; /* Diperbesar agar seimbang */
            font-weight: 700;
            color: #18181b;
            margin-bottom: 8px;
            display: block;
        }
        .grid-text {
            font-size: 14px; /* Disamakan dengan deskripsi utama */
            color: #64748b;
            line-height: 1.5;
            margin: 0;
        }
        
        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e2e8f0;
        }
        .footer-text {
            font-size: 12px;
            color: #94a3b8;
        }
        .link-alt {
            word-break: break-all;
            font-size: 11px;
            color: #3b82f6;
            margin-top: 20px;
            display: block;
            text-decoration: none;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <img src="{{ $message->embed(public_path('LOGO HIMAKES.PNG')) }}" alt="Logo" class="logo">
            <div class="brand-name">Heco <span class="brand-accent">by Himakes</span></div>
        </div>

        <div class="main-card">
            <div class="welcome-badge">Verifikasi Akun</div>
            <h1>Aktivasi Akun Anda</h1>
            <span class="greeting">Halo, {{ $name }}!</span>
            <p>Terima kasih telah bergabung. Satu langkah lagi sebelum Anda dapat mengikuti ujian, silakan konfirmasi email Anda dengan menekan tombol di bawah ini.</p>
            
            <a href="{{ $url }}" class="btn">Konfirmasi Email Saya</a>

            <div class="grid">
                <div class="grid-col">
                    <span class="grid-title">Akses Ujian</span>
                    <p class="grid-text">Setelah verifikasi, Anda dapat langsung memasukkan kode akses ujian.</p>
                </div>
                <div class="grid-col">
                    <span class="grid-title">Keamanan</span>
                    <p class="grid-text">Link ini hanya berlaku selama 60 menit demi keamanan akun Anda.</p>
                </div>
            </div>
        </div>

        <div class="footer">
            <p class="footer-text">
                Jika tombol di atas tidak berfungsi, salin dan tempel link berikut ke browser Anda:
            </p>
            <a href="{{ $url }}" class="link-alt">{{ $url }}</a>
            <p class="footer-text" style="margin-top: 30px;">
                &copy; {{ date('Y') }} Cerdas Cermat - Himakes. All rights reserved.
            </p>
        </div>
    </div>
</body>
</html>
