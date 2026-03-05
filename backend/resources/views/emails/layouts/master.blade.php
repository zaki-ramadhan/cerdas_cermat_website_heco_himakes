<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title ?? 'HECO Notification' }}</title>
    <!-- Google Fonts Inter & Play -->
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Play:wght@400;700&display=swap" rel="stylesheet">
    <style>
        body { 
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
            background-color: #f3f4f6; 
            margin: 0; 
            padding: 0; 
            color: #4b5563; 
            -webkit-font-smoothing: antialiased; 
        }
        .wrapper { 
            width: 100%; 
            table-layout: fixed; 
            background-color: #f3f4f6; 
            padding: 60px 0; 
        }
        .main { 
            background-color: #ffffff; 
            margin: 0 auto; 
            width: 100%; 
            max-width: 600px; 
            border-collapse: collapse; 
            border-radius: 8px; 
            overflow: hidden; 
        }
        .content { 
            padding: 60px 50px; 
        }
        .footer { 
            text-align: center; 
            padding: 40px 0 60px 0; 
        }
        .footer p { 
            color: #9ca3af; 
            font-size: 11px; 
            line-height: 1.8; 
            margin: 0;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        .btn { 
            display: inline-block; 
            padding: 14px 40px; 
            background-color: #1a202c; 
            color: #ffffff !important; 
            border-radius: 6px; 
            text-decoration: none; 
            font-weight: 700; 
            font-size: 15px; 
            text-align: center;
        }
        @media screen and (max-width: 600px) { 
            .main { border-radius: 0 !important; width: 100% !important; } 
            .content { padding: 40px 20px !important; } 
            .wrapper { padding: 0 !important; }
        }
    </style>
</head>
<body>
    <center class="wrapper">
        <table class="main" role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
                <td class="content" align="center">
                    @yield('content')
                </td>
            </tr>
        </table>
        <div class="footer">
            <p>
                © {{ date('Y') }} HEALTH COMPETENCY ONLINE.<br>
                HIMPUNAN MAHASISWA KESEHATAN (HIMAKES).
            </p>
        </div>
    </center>
</body>
</html>