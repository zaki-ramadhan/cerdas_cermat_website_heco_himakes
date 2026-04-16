<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <style>
        @page { margin: 0; }
        body {
            font-family: 'Helvetica', sans-serif;
            margin: 0;
            padding: 0;
            background-color: #ffffff;
        }
        .certificate-container {
            width: 100%;
            height: 100%;
            padding: 50px;
            box-sizing: border-box;
            border: 20px solid #1e293b;
            position: relative;
        }
        .inner-border {
            border: 2px solid #e2e8f0;
            height: 100%;
            padding: 40px;
            text-align: center;
        }
        .header { margin-top: 20px; }

        .text-logo {
            font-size: 32px;
            font-weight: 900;
            color: #2563eb;
            margin-bottom: 5px;
            text-transform: uppercase;
            letter-spacing: -1px;
        }
        .text-logo span { color: #1e293b; }

        .org-name {
            font-size: 14px;
            font-weight: bold;
            letter-spacing: 2px;
            color: #64748b;
            text-transform: uppercase;
        }
        .main-title {
            font-size: 42px;
            color: #1e293b;
            margin: 30px 0;
            font-weight: 900;
        }
        .sub-title {
            font-size: 18px;
            color: #475569;
            font-style: italic;
        }
        .recipient-name {
            font-size: 36px;
            color: #2563eb;
            margin: 20px 0;
            font-weight: bold;
            border-bottom: 2px solid #e2e8f0;
            display: inline-block;
            padding: 0 40px;
        }
        .description {
            font-size: 16px;
            color: #64748b;
            max-width: 600px;
            margin: 0 auto;
            line-height: 1.6;
        }
        .score-section {
            margin: 40px 0;
        }
        .score-label { font-size: 14px; font-weight: bold; color: #94a3b8; }
        .score-value { font-size: 54px; font-weight: 900; color: #1e293b; }

        .footer-table { width: 100%; margin-top: 40px; }
        .signature-box { text-align: center; }

        .watermark {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            opacity: 0.03;
            font-size: 120px;
            font-weight: bold;
            z-index: -1;
            color: #18181b;
        }
    </style>
</head>
<body>
    <div class="certificate-container">
        <div class="watermark">HECO by Himakes</div>
        <div class="inner-border">
            <div class="header">
                <div class="text-logo">HECO <span>SYSTEM</span></div>
                <div class="org-name">Himpunan Mahasiswa Kesehatan (Himakes)</div>
            </div>

            <h1 class="main-title">SERTIFIKAT HASIL</h1>
            <p class="sub-title">Diberikan secara resmi kepada:</p>

            <div class="recipient-name">{{ $name }}</div>

            <div class="description">
                Atas partisipasi dan pencapaiannya dalam kompetisi <strong>Health Competency Online (HECO) by Himakes</strong>.
                Hasil ini merupakan representasi dari kejujuran dan dedikasi peserta dalam mengikuti ujian standar kompetensi kesehatan nasional.
            </div>

            <div class="score-section">
                <div class="score-label">PENCAPAIAN SKOR</div>
                <div class="score-value">{{ $score }}%</div>
            </div>

            <table class="footer-table">
                <tr>
                    <td class="signature-box" style="width: 33%;">
                        <div style="font-size: 12px; color: #64748b;">ID Peserta</div>
                        <div style="font-weight: bold;">#{{ str_pad($user_id, 5, '0', STR_PAD_LEFT) }}</div>
                    </td>
                    <td class="signature-box" style="width: 33%;">
                        <div style="font-size: 12px; color: #64748b;">Tanggal Terbit</div>
                        <div style="font-weight: bold;">{{ $date }}</div>
                    </td>
                    <td class="signature-box" style="width: 33%;">
                        <div style="font-size: 12px; color: #64748b;">Status</div>
                        <div style="font-weight: bold; color: #16a34a;">TERVERIFIKASI</div>
                    </td>
                </tr>
            </table>

            <div style="margin-top: 40px; font-size: 10px; color: #94a3b8;">
                Verifikasi keaslian dokumen dapat dilakukan melalui sistem administrasi pusat HECO.
            </div>
        </div>
    </div>

    @if(isset($status) && $status === 'cheated' && !empty($violation_media))
    <div style="page-break-before: always; padding: 50px;">
        <h2 style="color: #dc2626; border-bottom: 2px solid #fee2e2; padding-bottom: 10px;">LAMPIRAN: BUKTI PELANGGARAN</h2>
        <p style="font-size: 14px; color: #475569; margin-bottom: 30px;">
            Halaman ini memuat bukti visual yang terekam secara otomatis oleh sistem proctoring HECO selama sesi ujian berlangsung.
            Pelanggaran: <strong>{{ $violation_details }}</strong>
        </p>

        @foreach($violation_media as $m)
        <div style="margin-bottom: 40px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: #f8fafc; padding: 15px;">
            <div style="margin-bottom: 10px; font-size: 12px; font-weight: bold; color: #64748b;">
                Waktu: {{ $m['time'] }} | Jenis: {{ strtoupper(str_replace('_', ' ', $m['type'])) }}
            </div>
            @php
                $imageData = '';
                $isVideo = isset($m['media_type']) && $m['media_type'] === 'video';
                $local = $m['local_path'] ?? null;
                if (!$isVideo && $local && file_exists($local)) {
                    $imageData = base64_encode(file_get_contents($local));
                }
            @endphp
            @if($isVideo)
                <div style="padding: 18px; background: #ffffff; border-radius: 6px; border: 1px solid #e2e8f0;">
                    <div style="font-size: 12px; color: #475569; margin-bottom: 8px;">
                        Bukti video tidak ditampilkan di PDF dan tidak dibagikan melalui email demi menjaga privasi data pengawasan peserta.
                    </div>
                    <div style="font-size: 12px; color: #475569;">
                        Rekaman asli tersimpan di sistem panitia dan hanya dapat ditinjau melalui kanal verifikasi resmi.
                    </div>
                </div>
            @elseif($imageData)
                <img src="data:image/jpeg;base64,{{ $imageData }}" style="width: 100%; border-radius: 4px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
            @else
                <div style="padding: 40px; text-align: center; color: #94a3b8; border: 2px dashed #e2e8f0;">
                    File bukti tidak tersedia atau gagal dimuat.
                </div>
            @endif
        </div>
        @endforeach

        <div style="margin-top: 50px; padding: 20px; background: #fef2f2; border-radius: 8px; font-size: 11px; color: #991b1b;">
            <strong>Catatan Panitia:</strong> Bukti di atas bersifat final dan tervalidasi secara sistem. 
            Segala bentuk keberatan hanya dapat diajukan dengan menyertakan alasan yang logis dan bukti pendukung lainnya.
        </div>
    </div>
    @endif
</body>
</html>
