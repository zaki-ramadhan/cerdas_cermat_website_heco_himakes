<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verifikasi Email - Heco by Himakes</title>
    <style>
        body { 
            margin: 0; padding: 0; background-color: #f8fafc; 
            font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; 
        }
        .wrapper { padding: 40px 20px; background-color: #f8fafc; }
        .container { 
            max-width: 500px; margin: 0 auto; background-color: #ffffff; 
            border-radius: 12px; border: 1px solid #e2e8f0; 
            overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
        }
        .header { 
            padding: 30px; text-align: center; background-color: #ffffff;
            border-bottom: 1px solid #f1f5f9;
        }
        .app-name { 
            font-size: 22px; font-weight: 800; color: #1e293b; letter-spacing: -0.02em; 
        }
        .app-name span { color: #2563eb; }
        .content { padding: 40px; color: #334155; line-height: 1.6; }
        h1 { margin: 0 0 16px 0; font-size: 24px; color: #0f172a; font-weight: 700; }
        p { margin: 0 0 20px 0; font-size: 15px; }
        .button-container { text-align: center; padding: 10px 0 20px 0; }
        .button { 
            display: inline-block; padding: 12px 30px; background-color: #2563eb; 
            color: #ffffff !important; text-decoration: none; border-radius: 8px; 
            font-weight: 600; font-size: 15px; 
        }
        .footer { 
            padding: 24px; background-color: #f1f5f9; text-align: center; 
            color: #64748b; font-size: 12px; 
        }
        .expiry { color: #dc2626; font-weight: 700; font-size: 13px; margin-top: 20px; }
        .link-alt { 
            font-size: 12px; color: #94a3b8; margin-top: 30px; 
            padding-top: 20px; border-top: 1px solid #f1f5f9; word-break: break-all;
        }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="container">
            <div class="header">
                <div class="app-name">Heco <span>by Himakes</span></div>
            </div>
            
            <div class="content">
                <h1>Verifikasi Email</h1>
                <p>Halo, <strong>{{ $name }}</strong>!</p>
                <p>Terima kasih telah mendaftar di <strong>Heco by Himakes</strong>. Silakan klik tombol di bawah ini untuk mengaktifkan akun Anda dan memulai ujian:</p>
                
                <div class="button-container">
                    <a href="{{ $url }}" class="button">Verifikasi Akun Sekarang</a>
                </div>

                <p class="expiry">PENTING: Link ini hanya berlaku selama 15 menit.</p>
                
                <div class="link-alt">
                    <p style="margin-bottom: 8px;">Atau salin dan tempel link berikut ke browser Anda:</p>
                    <a href="{{ $url }}" style="color: #2563eb; text-decoration: none;">{{ $url }}</a>
                </div>
            </div>

            <div class="footer">
                &copy; 2026 <strong>Heco by Himakes</strong>. All rights reserved.
            </div>
        </div>
    </div>
</body>
</html>