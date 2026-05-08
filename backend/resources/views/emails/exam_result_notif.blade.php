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
                Sesuai kebijakan integritas, skor Anda telah dibatalkan. Rincian status ini menjadi pemberitahuan resmi dari panitia.
            </p>
        </div>
    @else
        <div class="panel panel-success">
            <p class="panel-title">Ujian Berhasil Diselesaikan</p>
            <p class="panel-text">
                Hasil resmi Anda telah diproses panitia dan disampaikan melalui email ini sebagai pemberitahuan resmi.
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
                    Bukti mentah tetap disimpan terbatas di sistem panitia.
                </p>
            </div>
        @endif
    @endif

    <div class="panel">
        <p class="panel-title">Informasi Tambahan</p>
        <ul class="list">
            <li>Nilai, status akhir, dan catatan pengawasan yang tercantum pada email ini menjadi ringkasan resmi untuk peserta.</li>
            <li>Jika Anda memerlukan klarifikasi lebih lanjut, hubungi panitia melalui kanal bantuan resmi.</li>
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
