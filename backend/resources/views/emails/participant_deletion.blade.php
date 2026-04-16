@extends('emails.layouts.master', ['title' => 'Pemberitahuan Akun HECO'])

@section('content')
    <div class="title" style="color: #1e293b;">Pemberitahuan Penghapusan Akun 🚮</div>

    <p class="text">
        Halo, {{ $item['name'] }}! Kami ingin menginformasikan bahwa <span class="highlight" style="color: #dc2626;">Akun Anda pada Platform HECO by Himakes</span> telah dihapus oleh administrator.
    </p>

    <div style="background-color: #f1f5f9; border-radius: 12px; padding: 25px; margin: 30px 0;">
        <p style="margin: 0; font-size: 15px; color: #475569; line-height: 1.6;">
            <strong>Informasi Penghapusan:</strong><br>
            • Tanggal: <span style="font-weight: 600;">{{ date('d F Y') }}</span><br>
            • Alasan: <span style="font-weight: 600;">{{ $item['reason'] ?? 'Permintaan Admin / Akun Tidak Aktif' }}</span>
        </p>
    </div>

    <p class="text">
        Dengan dihapusnya akun ini, seluruh data pengerjaan ujian, sertifikat, dan akses ke dashboard Anda sudah tidak tersedia lagi di sistem kami.
    </p>

    <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 20px; margin-bottom: 30px;">
        <p style="margin: 0; font-size: 14px; color: #991b1b; line-height: 1.5;">
            <strong>Penting:</strong> Jika Anda merasa ada kesalahan atau ingin mengajukan pertanyaan lebih lanjut, silakan hubungi panitia melalui email resmi <strong>{{ config('mail.from.address') }}</strong>.
        </p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
        <a href="mailto:{{ config('mail.from.address') }}?subject=Permohonan%20Klarifikasi%20Penghapusan%20Akun%20HECO" class="btn" style="background-color: #64748b;">Hubungi Panitia</a>
    </div>

    <p class="text" style="text-align: center; margin-top: 40px; font-size: 14px;">
        Terima kasih atas partisipasi Anda sebelumnya.<br>
        <span style="font-weight: 600;">Tim IT & Admin HECO by Himakes</span>
    </p>
@endsection
