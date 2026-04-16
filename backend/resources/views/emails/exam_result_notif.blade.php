@extends('emails.layouts.master', ['title' => 'Hasil Resmi Ujian HECO by Himakes'])

@section('content')
    <div class="title">Halo, {{ $item['name'] }}!</div>

    <p class="text">
        Terima kasih telah berpartisipasi dalam kompetisi <span class="highlight">HECO by Himakes</span>. Berikut adalah perolehan skor akhir dari pengerjaan ujian Anda:
    </p>

    <!-- Score Box -->
    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 30px; text-align: center; margin-bottom: 30px;">
        <div style="font-size: 48px; font-weight: 600; color: {{ $item['status'] === 'cheated' ? '#dc2626' : '#1e293b' }}; line-height: 1;">
            {{ $item['score'] }}
        </div>
        <div style="font-size: 14px; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; margin-top: 10px;">
            Poin Terkumpul
        </div>
    </div>

    @php
        $hasViolationDetails = !empty($item['violation_details']);
        $hasViolationEvidence = !empty($item['violation_media_count']);
    @endphp

    @if($item['status'] === 'cheated')
        <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 20px; margin-bottom: 30px;">
            <p style="margin: 0; font-size: 16px; font-weight: 600; color: #991b1b;">Diskualifikasi Sistem ❌</p>
            <p style="margin: 8px 0 0 0; font-size: 14px; color: #b91c1c; line-height: 1.5;">
                Pelanggaran Terdeteksi: <strong>{{ $item['violation_details'] ?? 'Melanggar Aturan Ujian' }}</strong>.<br>
                Sesuai kebijakan integritas, skor Anda telah dibatalkan. Rincian pengawasan yang dapat dibagikan kepada peserta tersedia pada Laporan Hasil PDF terlampir.
            </p>
        </div>
    @else
        <div style="background-color: #f0fdf4; border-left: 4px solid #059669; padding: 20px; margin-bottom: 30px;">
            <p style="margin: 0; font-size: 16px; font-weight: 600; color: #166534;">Berhasil Diselesaikan ✅</p>
            <p style="margin: 8px 0 0 0; font-size: 14px; color: #15803d; line-height: 1.5;">
                Dokumen resmi yang menjadi hak Anda telah dilampirkan pada email ini. Silakan simpan lampiran tersebut sebagai arsip pribadi.
            </p>
        </div>

        @if($hasViolationDetails || $hasViolationEvidence)
            <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 18px; margin-bottom: 30px;">
                <p style="margin: 0; font-size: 14px; font-weight: 700; color: #92400e;">Catatan Pengawasan</p>
                <p style="margin: 8px 0 0 0; font-size: 13px; color: #a16207; line-height: 1.5;">
                    @if($hasViolationDetails)
                        Sistem mencatat aktivitas yang terindikasi melanggar tata tertib: <strong>{{ $item['violation_details'] }}</strong>.
                    @else
                        Sistem mencatat aktivitas yang terindikasi melanggar tata tertib.
                    @endif
                    Rincian ringkasnya tersedia pada Laporan Hasil PDF terlampir, sedangkan bukti mentah tetap disimpan terbatas di sistem panitia.
                </p>
            </div>
        @endif
    @endif

    <div style="text-align: center; margin-top: 32px;">
        <a href="{{ config('app.frontend_url', 'http://localhost:5173') . '/login' }}" class="btn">Masuk ke Dashboard</a>
    </div>

    <p class="text" style="text-align: center; margin-top: 40px; font-size: 14px;">
        Gunakan kejujuran sebagai modal utama kompetensi Anda.<br>
        <span style="font-weight: 600;">Tim Panitia HECO by Himakes</span>
    </p>
@endsection
