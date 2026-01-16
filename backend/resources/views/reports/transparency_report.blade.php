<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <style>
        @page { size: landscape; margin: 30px; }
        body { font-family: 'Helvetica', sans-serif; color: #1e293b; font-size: 10px; }
        .header { text-align: center; margin-bottom: 25px; }
        .title { font-size: 18px; font-weight: bold; text-transform: uppercase; color: #1e293b; }
        
        .section-title { font-size: 13px; font-weight: bold; color: #334155; margin-bottom: 8px; margin-top: 20px; }
        
        table { width: 100%; border-collapse: collapse; margin-top: 5px; }
        th { background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 8px 5px; text-align: left; color: #64748b; font-weight: bold; }
        td { border: 1px solid #e2e8f0; padding: 7px 5px; vertical-align: middle; color: #334155; }
        
        .font-bold { font-weight: bold; }
        .text-center { text-align: center; }
        
        .status-ok { color: #16a34a; }
        .status-warn { color: #dc2626; }
        
        .footer { margin-top: 30px; font-size: 8px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 10px; }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">REKAPITULASI HASIL UJIAN KOMPETISI HECO 2026</div>
    </div>

    <!-- TOP 10 LEADERBOARD (Clean & Filtered) -->
    <div class="leaderboard-section">
        <div class="section-title">Pencapaian Tertinggi</div>
        <table>
            <thead>
                <tr>
                    <th style="width: 30px; text-align: center;">#</th>
                    <th>Nama Peserta</th>
                    <th>Email (Masked)</th>
                    <th style="text-align: center;">Skor (%)</th>
                    <th style="text-align: center;">Benar</th>
                    <th style="text-align: center;">Salah</th>
                    <th style="text-align: center;">Durasi</th>
                </tr>
            </thead>
            <tbody>
                @foreach($top_attempts as $index => $item)
                <tr>
                    <td class="text-center font-bold">{{ $index + 1 }}</td>
                    <td class="font-bold">{{ $item['name'] }}</td>
                    <td style="color: #64748b;">{{ $item['email_masked'] }}</td>
                    <td class="text-center font-bold" style="font-size: 11px;">{{ $item['score'] }}%</td>
                    <td class="text-center">{{ $item['correct'] }}</td>
                    <td class="text-center">{{ $item['wrong'] }}</td>
                    <td class="text-center">{{ $item['duration'] }} m</td>
                </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <!-- ALL DATA TABLE -->
    <div class="leaderboard-section" style="margin-top: 30px;">
        <div class="section-title">Daftar Seluruh Peserta</div>
        <table>
            <thead>
                <tr>
                    <th style="width: 30px; text-align: center;">No</th>
                    <th>Nama Peserta</th>
                    <th>Email (Masked)</th>
                    <th style="text-align: center;">Skor (%)</th>
                    <th style="text-align: center;">Benar</th>
                    <th style="text-align: center;">Salah</th>
                    <th style="text-align: center;">Mulai</th>
                    <th style="text-align: center;">Selesai</th>
                    <th style="text-align: center;">Durasi</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                @foreach($all_attempts as $index => $item)
                <tr>
                    <td class="text-center">{{ $index + 1 }}</td>
                    <td class="font-bold">{{ $item['name'] }}</td>
                    <td style="color: #64748b;">{{ $item['email_masked'] }}</td>
                    <td class="text-center font-bold">{{ $item['score'] }}%</td>
                    <td class="text-center">{{ $item['correct'] }}</td>
                    <td class="text-center">{{ $item['wrong'] }}</td>
                    <td class="text-center">{{ $item['start'] }}</td>
                    <td class="text-center">{{ $item['end'] }}</td>
                    <td class="text-center">{{ $item['duration'] }} m</td>
                    <td class="font-bold">
                        {!! $item['violations'] > 0 ? '<span class="status-warn">Ada Pelanggaran</span>' : '<span class="status-ok">Lolos Verifikasi</span>' !!}
                    </td>
                </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="footer">
        <p>Laporan Transparansi HECO System - Dokumen resmi diterbitkan secara otomatis.</p>
    </div>
</body>
</html>
