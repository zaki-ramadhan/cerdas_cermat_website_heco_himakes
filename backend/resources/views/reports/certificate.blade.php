<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: 'Helvetica', sans-serif; text-align: center; color: #1f2937; }
        .cert-container { border: 10px solid #1e40af; padding: 50px; position: relative; }
        .logo { width: 100px; margin-bottom: 20px; }
        .title { font-size: 48px; font-weight: bold; color: #1e40af; margin-bottom: 10px; }
        .subtitle { font-size: 20px; text-transform: uppercase; letter-spacing: 5px; margin-bottom: 40px; }
        .presented-to { font-size: 18px; font-style: italic; margin-bottom: 10px; }
        .name { font-size: 36px; font-weight: bold; border-bottom: 2px solid #333; display: inline-block; padding: 0 50px; margin-bottom: 30px; }
        .reason { font-size: 18px; max-width: 600px; margin: 0 auto 40px; }
        .footer { margin-top: 50px; display: table; width: 100%; }
        .sign { display: table-cell; width: 50%; text-align: center; }
        .score-box { position: absolute; top: 20px; right: 20px; padding: 10px; border: 2px solid #1e40af; font-weight: bold; }
    </style>
</head>
<body>
    <div class="cert-container">
        <div class="score-box">SKOR: {{ $data['score'] }}%</div>
        <img src="https://heco.himakes.id/LOGO%20HIMAKES.PNG" class="logo">
        <div class="title">SERTIFIKAT</div>
        <div class="subtitle">PENGHARGAAN</div>
        
        <div class="presented-to">Diberikan kepada:</div>
        <div class="name">{{ $data['name'] }}</div>
        
        <div class="reason">
            Atas partisipasi dan pencapaiannya dalam kompetisi<br>
            <strong>HECO (Health Education Competition)</strong><br>
            yang diselenggarakan oleh HIMAKES pada tanggal {{ $data['date_cert'] }}.
        </div>

        <div class="footer">
            <div class="sign">
                <div style="margin-bottom: 60px;">Ketua Pelaksana</div>
                <div style="font-weight: bold; text-decoration: underline;">Panitia HECO 2026</div>
            </div>
            <div class="sign">
                <div style="margin-bottom: 60px;">Ketua HIMAKES</div>
                <div style="font-weight: bold; text-decoration: underline;">Himpunan Mahasiswa Kesehatan</div>
            </div>
        </div>
    </div>
</body>
</html>
