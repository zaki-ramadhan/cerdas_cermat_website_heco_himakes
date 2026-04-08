@extends('emails.layouts.master', ['title' => 'Hasil Resmi Ujian HECO by Himakes'])

@section('content')
    <div class="greeting">Halo, {{ $item['name'] }}!</div>

    <p class="text">
        Terima kasih telah berpartisipasi dalam kompetisi <span class="app-brand">HECO by Himakes</span>. Berikut adalah perolehan skor akhir dari pengerjaan ujian Anda:
    </p>

    <div class="code-container" style="background-color: {{ $item['status'] === 'cheated' ? '#fef2f2' : '#f1f5f9' }}; border-color: {{ $item['status'] === 'cheated' ? '#fecaca' : '#cbd5e1' }};">
        <p class="code-value" style="color: {{ $item['status'] === 'cheated' ? '#b91c1c' : '#0f172a' }}; letter-spacing: normal;">
            {{ $item['score'] }}
        </p>
        <p style="margin: 5px 0 0 0; font-size: 14px; color: #64748b; font-weight: 500;">Poin Terkumpul</p>
    </div>

    @if($item['status'] === 'cheated')
        <div style="margin-bottom: 24px;">
            <p class="font-semibold" style="color: #b91c1c; margin: 0;">
                Status: Diskualifikasi ❌
            </p>
            <p class="text text-sm">
                Sistem mendeteksi adanya pelanggaran serius selama ujian berlangsung: <strong>{{ $item['violation_details'] ?? 'Melanggar Aturan Ujian' }}</strong>. 
                Sehingga skor Anda dibatalkan secara sistem. Detail bukti foto/video dapat Anda lihat melalui dashboard peserta <span class="app-brand">HECO by Himakes</span>.
            </p>
        </div>
    @else
        <div style="margin-bottom: 24px;">
            <p class="font-semibold" style="color: #059669; margin: 0;">
                Status: Berhasil Diselesaikan ✅
            </p>
            <p class="text text-sm">
                Seluruh dokumen resmi seperti Sertifikat Penghargaan dan Laporan Hasil Detail sudah tersedia dan dapat diunduh melalui dashboard.
            </p>
        </div>
    @endif

    <div class="text-center">
        <a href="{{ config('app.frontend_url', 'http://localhost:5173') . '/login' }}" class="btn">Masuk ke Dashboard</a>
    </div>

    <p class="text text-sm text-center" style="margin-top: 32px;">
        Terima kasih telah berkompetisi dengan jujur di <span class="app-brand">HECO by Himakes</span>.
    </p>
@endsection