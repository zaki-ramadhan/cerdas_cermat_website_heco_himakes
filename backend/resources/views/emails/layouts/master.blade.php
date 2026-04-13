<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title ?? 'HECO by Himakes Notification' }}</title>
    <style>
        /* Typography */
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600&display=swap');
        
        body, table, td, p, a {
            font-family: 'Plus Jakarta Sans', 'Segoe UI', Helvetica, Arial, sans-serif !important;
            -webkit-font-smoothing: antialiased;
        }

        /* Responsive */
        @media screen and (max-width: 600px) { 
            .container { width: 100% !important; border-radius: 0 !important; } 
            .content { padding: 30px 20px !important; } 
            .header { padding: 30px 20px !important; }
        }

        /* Custom Classes */
        .btn {
            display: inline-block;
            padding: 14px 28px;
            background-color: #2563eb;
            color: #ffffff !important;
            text-decoration: none;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 600;
            text-align: center;
            transition: background-color 0.2s;
        }
        .btn:hover { background-color: #1d4ed8; }

        .title {
            font-size: 24px;
            font-weight: 600;
            color: #1e293b;
            margin: 0 0 16px 0;
            line-height: 1.3;
        }
        .text {
            font-size: 16px;
            line-height: 1.6;
            color: #475569;
            margin: 0 0 20px 0;
        }
        .highlight {
            color: #059669;
            font-weight: 600;
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9;">
    <center>
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1f5f9;">
            <tr>
                <td align="center" style="padding: 40px 10px;">
                    <!-- Wrapper -->
                    <table class="container" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); overflow: hidden;">
                        
                        <!-- Header Logo (Centered) -->
                        <tr>
                            <td class="header" align="center" style="padding: 40px 40px 20px 40px;">
                                <img src="{{ config('app.url') }}/LOGO%20HIMAKES.PNG" alt="Logo HECO" style="height: 60px; width: auto; display: block;">
                                <div style="margin-top: 15px; font-size: 14px; font-weight: 600; color: #2563eb; letter-spacing: 1px; text-transform: uppercase;">HECO BY HIMAKES</div>
                            </td>
                        </tr>

                        <!-- Main Content -->
                        <tr>
                            <td class="content" style="padding: 20px 50px 40px 50px; text-align: left;">
                                @yield('content')
                            </td>
                        </tr>

                        <!-- Simple Footer -->
                        <tr>
                            <td align="center" style="padding: 30px 50px; background-color: #f8fafc; border-top: 1px solid #f1f5f9;">
                                <p style="font-size: 13px; color: #94a3b8; margin: 0; line-height: 1.8;">
                                    Email ini dikirimkan secara otomatis oleh sistem ujian terintegrasi.<br>
                                    &copy; {{ date('Y') }} <span style="font-weight: 600; color: #2563eb;">HECO by Himakes</span>. All rights reserved.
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