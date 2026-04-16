<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title ?? 'HECO by Himakes Notification' }}</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Schibsted+Grotesk:wght@600;700&display=swap');

        body, table, td, p, a {
            font-family: 'Inter', 'Segoe UI', Helvetica, Arial, sans-serif !important;
            -webkit-font-smoothing: antialiased;
        }

        .display-font,
        .metric-value,
        .code-value {
            font-family: 'Schibsted Grotesk', 'Inter', 'Segoe UI', Helvetica, Arial, sans-serif !important;
        }

        @media screen and (max-width: 600px) {
            .container { width: 100% !important; border-radius: 0 !important; }
            .header { padding: 28px 20px 20px 20px !important; }
            .content { padding: 24px 20px 32px 20px !important; }
            .footer { padding: 22px 20px !important; }
            .title { font-size: 22px !important; }
            .hero-card, .panel, .metric-card, .code-card, .note-card { padding: 18px !important; border-radius: 10px !important; }
            .btn { display: block !important; width: 100% !important; box-sizing: border-box !important; }
            .metric-value { font-size: 34px !important; }
            .code-value { font-size: 26px !important; letter-spacing: 0.08em !important; }
            .metric-label, .code-label { font-size: 10px !important; }
            .brand-title { font-size: 12px !important; }
        }

        .page-bg { background-color: #f8fafc; }
        .container {
            width: 640px;
            background-color: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 14px;
            overflow: hidden;
            box-shadow: 0 18px 40px rgba(15, 23, 42, 0.07);
        }
        .top-accent {
            height: 4px;
            background: linear-gradient(90deg, #2563eb 0%, #1d4ed8 55%, #0f172a 100%);
        }
        .header {
            padding: 32px 40px 20px 40px;
            text-align: center;
            background-color: #ffffff;
        }
        .brand-pill {
            display: inline-block;
            padding: 7px 12px;
            border: 1px solid #dbeafe;
            border-radius: 10px;
            background-color: #f8fbff;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #2563eb;
        }
        .content {
            padding: 18px 40px 36px 40px;
            text-align: left;
        }
        .eyebrow {
            margin: 0 0 12px 0;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #64748b;
        }
        .title {
            margin: 0 0 16px 0;
            font-size: 24px;
            font-weight: 700;
            line-height: 1.2;
            color: #0f172a;
        }
        .text {
            margin: 0 0 18px 0;
            font-size: 15px;
            line-height: 1.7;
            color: #475569;
        }
        .highlight {
            color: #1d4ed8;
            font-weight: 600;
        }
        .hero-card,
        .panel,
        .metric-card,
        .code-card,
        .note-card {
            margin: 0 0 24px 0;
            border-radius: 12px;
            padding: 20px;
        }
        .hero-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
        }
        .panel {
            border: 1px solid #e2e8f0;
            background-color: #ffffff;
        }
        .panel-info {
            background-color: #eff6ff;
            border-color: #bfdbfe;
        }
        .panel-success {
            background-color: #f0fdf4;
            border-color: #bbf7d0;
        }
        .panel-warning {
            background-color: #fffbeb;
            border-color: #fde68a;
        }
        .panel-danger {
            background-color: #fef2f2;
            border-color: #fecaca;
        }
        .panel-title {
            margin: 0 0 8px 0;
            font-size: 14px;
            font-weight: 700;
            color: #0f172a;
        }
        .panel-text {
            margin: 0;
            font-size: 14px;
            line-height: 1.65;
            color: #475569;
        }
        .metric-card {
            text-align: center;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
        }
        .metric-value {
            font-size: 38px;
            line-height: 1;
            font-weight: 800;
            color: #0f172a;
        }
        .metric-label {
            margin-top: 10px;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            color: rgba(100, 116, 139, 0.74);
        }
        .code-card {
            text-align: center;
            background: #f8fafc;
            border: 1px solid #cbd5e1;
        }
        .code-value {
            font-size: 30px;
            line-height: 1.15;
            letter-spacing: 0.1em;
            font-weight: 800;
            color: #0f172a;
        }
        .code-label {
            margin-top: 12px;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            color: rgba(100, 116, 139, 0.72);
        }
        .meta-list {
            margin: 0;
            padding: 0;
            list-style: none;
        }
        .meta-list li {
            margin: 0;
            padding: 10px 0;
            border-bottom: 1px solid rgba(148, 163, 184, 0.18);
            font-size: 14px;
            line-height: 1.6;
            color: #475569;
        }
        .meta-list li:last-child {
            border-bottom: 0;
            padding-bottom: 0;
        }
        .meta-label {
            font-weight: 700;
            color: #0f172a;
        }
        .list {
            margin: 0 0 22px 0;
            padding: 0 0 0 20px;
        }
        .list li {
            margin: 0 0 10px 0;
            font-size: 14px;
            line-height: 1.7;
            color: #475569;
        }
        .btn {
            display: inline-block;
            padding: 13px 22px;
            background-color: #2563eb;
            color: #ffffff !important;
            text-decoration: none;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            text-align: center;
            box-shadow: 0 8px 18px rgba(37, 99, 235, 0.14);
        }
        .btn-secondary {
            background-color: #475569;
            box-shadow: 0 10px 20px rgba(71, 85, 105, 0.16);
        }
        .note-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
        }
        .note {
            margin: 0;
            font-size: 13px;
            line-height: 1.65;
            color: #64748b;
        }
        .closing {
            margin: 28px 0 0 0;
            font-size: 14px;
            line-height: 1.75;
            color: #475569;
            text-align: center;
        }
        .closing strong {
            font-weight: 600;
            color: #0f172a;
        }
        .footer {
            padding: 24px 40px 30px 40px;
            background-color: #f8fafc;
            border-top: 1px solid #e2e8f0;
            text-align: center;
        }
        .footer-copy {
            margin: 0;
            font-size: 11px;
            line-height: 1.75;
            color: #94a3b8;
        }
    </style>
</head>
<body style="margin: 0; padding: 0;" class="page-bg">
    @php
        $logoPath = public_path('LOGO HIMAKES.PNG');
        $embeddedLogo = null;
        $logoDataUri = null;

        if (is_file($logoPath)) {
            if (isset($message) && method_exists($message, 'embed')) {
                $embeddedLogo = $message->embed($logoPath);
            }

            $logoDataUri = 'data:image/png;base64,' . base64_encode(file_get_contents($logoPath));
        }

        $logoSrc = $embeddedLogo ?: $logoDataUri ?: url('/LOGO%20HIMAKES.PNG');
    @endphp
    <center>
        <table border="0" cellpadding="0" cellspacing="0" width="100%" class="page-bg">
            <tr>
                <td align="center" style="padding: 40px 10px;">
                    <table class="container" border="0" cellpadding="0" cellspacing="0" width="640">
                        <tr>
                            <td class="top-accent"></td>
                        </tr>
                        <tr>
                            <td class="header" align="center">
                                <div class="brand-pill">Sistem Ujian Terintegrasi</div>
                                <div style="margin-top: 16px;">
                                    <img src="{{ $logoSrc }}" alt="Logo HECO" style="height: 56px; width: auto; display: block; margin: 0 auto;">
                                </div>
                                <div class="brand-title" style="margin-top: 12px; font-size: 13px; font-weight: 700; color: #2563eb; letter-spacing: 0.12em; text-transform: uppercase;">HECO by Himakes</div>
                            </td>
                        </tr>
                        <tr>
                            <td class="content">
                                @yield('content')
                            </td>
                        </tr>
                        <tr>
                            <td class="footer">
                                <p class="footer-copy">
                                    Email ini dikirimkan secara otomatis oleh sistem ujian terintegrasi.<br>
                                    &copy; {{ date('Y') }} <span style="font-weight: 700; color: #2563eb;">HECO by Himakes</span>. All rights reserved.
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </center>
</body>
</html>
