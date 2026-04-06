<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title ?? 'HECO by Himakes Notification' }}</title>
    <style>
        /* Mobile Overrides */
        @media screen and (max-width: 600px) { 
            .main-table { width: 100% !important; border-radius: 0 !important; } 
            .content-td { padding-left: 24px !important; padding-right: 24px !important; padding-top: 30px !important; padding-bottom: 30px !important; } 
            .header-td { padding: 24px !important; }
            .footer-td { padding: 24px !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: 'Inter', Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
    <center>
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="table-layout: fixed; background-color: #f8fafc;">
            <tr>
                <td align="center" style="padding: 40px 10px;">
                    <!-- Container Utama -->
                    <table class="main-table" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; border-collapse: separate; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); width: 600px;">
                        
                        <!-- Header -->
                        <tr>
                            <td class="header-td" style="padding: 30px 50px; border-bottom: 1px solid #f1f5f9; text-align: left;">
                                <img src="{{ config('app.url') }}/LOGO%20HIMAKES.PNG" alt="Logo HECO by Himakes" style="height: 44px; width: auto; display: block;">
                            </td>
                        </tr>

                        <!-- Content -->
                        <tr>
                            <td class="content-td" style="padding-top: 40px; padding-bottom: 40px; padding-left: 50px; padding-right: 50px;">
                                @yield('content')
                            </td>
                        </tr>

                        <!-- Footer -->
                        <tr>
                            <td class="footer-td" style="padding: 30px 50px; background-color: #f8fafc; border-top: 1px solid #f1f5f9; text-align: center;">
                                <p style="font-size: 13px; color: #64748b; margin: 0; line-height: 1.5;">
                                    &copy; {{ date('Y') }} <span style="font-weight: 600; color: #2563eb;">HECO by Himakes</span>. All rights reserved.<br>
                                    Himpunan Mahasiswa Kesehatan Masyarakat - Universitas Sriwijaya.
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