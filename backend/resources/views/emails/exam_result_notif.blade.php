@extends('emails.layouts.master', ['title' => 'Hasil Resmi Ujian HECO by Himakes'])

@section('content')
    <p class="eyebrow">{{ $item['status'] === 'cheated' ? 'Pemberitahuan Status Ujian' : 'Hasil Resmi Ujian' }}</p>
    <h1 class="title">Halo, {{ $item['name'] }}</h1>

    <p class="text">
        Terima kasih telah berpartisipasi dalam kompetisi <span class="highlight">HECO by Himakes</span>. Berikut ringkasan status akhir dari sesi ujian Anda.
    </p>

    @php
        $scoreDisplay = $item['status'] === 'cheated' ? 'Diskualifikasi' : $item['score'];
        $scoreLabel = $item['status'] === 'cheated' ? 'Status Ujian' : 'Poin Terkumpul';
    @endphp

    <div class="metric-card">
        <div class="metric-value" style="font-family: 'Schibsted Grotesk', 'Inter', Arial, sans-serif !important; color: {{ $item['status'] === 'cheated' ? '#dc2626' : '#0f172a' }};">
            {{ $scoreDisplay }}
        </div>
        <div class="metric-label">
            {{ $scoreLabel }}
        </div>
    </div>

    @php
        $hasViolationDetails = !empty($item['violation_details']);
        $hasViolationEvidence = !empty($item['violation_media_count']);
    @endphp

    @if($item['status'] === 'cheated')
        <div class="panel panel-danger">
            <p class="panel-title">Status Diskualifikasi</p>
            <p class="panel-text">
                Pelanggaran Terdeteksi: <strong>{{ $item['violation_details'] ?? 'Melanggar Aturan Ujian' }}</strong>.<br>
                Sesuai kebijakan integritas, skor Anda telah dibatalkan. Ringkasan yang dapat dibagikan kepada peserta tersedia pada dokumen laporan hasil yang terlampir.
            </p>
        </div>
    @else
        <div class="panel panel-success">
            <p class="panel-title">Ujian Berhasil Diselesaikan</p>
            <p class="panel-text">
                Dokumen resmi yang menjadi hak Anda telah dilampirkan pada email ini. Silakan simpan lampiran tersebut sebagai arsip pribadi.
            </p>
        </div>

        @if($hasViolationDetails || $hasViolationEvidence)
            <div class="panel panel-warning">
                <p class="panel-title">Catatan Pengawasan</p>
                <p class="panel-text">
                    @if($hasViolationDetails)
                        Sistem mencatat aktivitas yang terindikasi melanggar tata tertib: <strong>{{ $item['violation_details'] }}</strong>.
                    @else
                        Sistem mencatat aktivitas yang terindikasi melanggar tata tertib.
                    @endif
                    Ringkasan kejadiannya tersedia pada dokumen laporan hasil yang terlampir, sedangkan bukti mentah tetap disimpan terbatas di sistem panitia.
                </p>
            </div>
        @endif
    @endif

    <div class="panel">
        <p class="panel-title">Dokumen yang Dilampirkan</p>
        <ul class="list">
            @if(!empty($item['personal_result_attached']))
                <li>Laporan hasil ujian pribadi dalam dokumen PDF.</li>
            @else
                <li>Laporan hasil ujian pribadi belum berhasil dilampirkan. Jika Anda belum menerimanya, hubungi panitia melalui email resmi.</li>
            @endif
            @if(!empty($item['certificate_attached']))
                <li>Sertifikat penghargaan dalam dokumen PDF sesuai hasil dan ketentuan panitia.</li>
            @else
                <li>Sertifikat hanya dilampirkan jika kategori dan hasil Anda memenuhi ketentuan panitia.</li>
            @endif
        </ul>
    </div>

    <div style="text-align: center; margin-top: 32px;">
        <a href="{{ rtrim(config('app.frontend_url', config('app.url')), '/') . '/login' }}" class="btn">Masuk ke Dashboard</a>
    </div>

    <p class="closing">
        Gunakan kejujuran sebagai modal utama kompetensi Anda.<br>
        <strong>Tim Panitia HECO by Himakes</strong>
    </p>
@endsection
