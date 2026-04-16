@extends('emails.layouts.master', ['title' => 'Pemberitahuan Akun HECO'])

@section('content')
    <p class="eyebrow">Status Akun Peserta</p>
    <h1 class="title">Pemberitahuan Penghapusan Akun</h1>

    <p class="text">
        Halo, {{ $item['name'] }}. Kami ingin menginformasikan bahwa <span class="highlight" style="color: #dc2626;">akun Anda pada Platform HECO by Himakes</span> saat ini dinonaktifkan oleh administrator dan dipindahkan ke arsip internal.
    </p>

    <div class="panel panel-danger">
        <p class="panel-title">Informasi Penghapusan</p>
        <ul class="meta-list">
            <li><span class="meta-label">Waktu Tindakan:</span> {{ $item['deleted_at_human'] ?? 'Mengikuti catatan sistem' }}</li>
            <li><span class="meta-label">Alasan:</span> {{ $item['reason'] ?? 'Kebijakan administrasi atau akun tidak aktif' }}</li>
        </ul>
    </div>

    <p class="text">
        Selama status ini aktif, Anda tidak dapat masuk ke dashboard atau mengakses layanan peserta. Jika tindakan ini dilakukan karena kesalahan administrasi atau Anda membutuhkan pemulihan akun, silakan hubungi panitia.
    </p>

    <div class="note-card">
        <p class="note">
            <strong>Penting:</strong> Jika Anda merasa ada kesalahan atau ingin mengajukan pertanyaan lebih lanjut, silakan hubungi panitia melalui email resmi <strong>{{ config('mail.from.address') }}</strong>.
        </p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
        <a href="mailto:{{ config('mail.from.address') }}?subject=Permohonan%20Klarifikasi%20Penghapusan%20Akun%20HECO" class="btn btn-secondary">Hubungi Panitia</a>
    </div>

    <p class="closing">
        Terima kasih atas partisipasi Anda sebelumnya.<br>
        <strong>Tim Admin Sistem HECO by Himakes</strong>
    </p>
@endsection
