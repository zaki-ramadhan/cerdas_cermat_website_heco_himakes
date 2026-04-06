@extends('emails.layouts.master', ['title' => 'Pemberitahuan Akun HECO by Himakes'])

@section('content')
    <div class="text-center" style="margin-bottom: 32px;">
        <h1 style="margin: 0; font-size: 26px; font-weight: 700; color: #0f172a;">Pemberitahuan Akun ⚠️</h1>
        <p style="margin: 8px 0 0 0; font-size: 16px; color: #64748b;">Informasi mengenai status kepesertaan Anda.</p>
    </div>

    <div class="greeting text-center">Halo, {{ $name ?? 'Peserta' }}!</div>

    <p class="text text-center">
        Kami menginformasikan bahwa akun Anda telah dihapus dari sistem <span class="app-brand">HECO by Himakes</span>. Seluruh data dan riwayat ujian Anda kini telah tiada.
    </p>

    <div style="background-color: #fef2f2; border-radius: 12px; padding: 24px; margin: 32px 0; border: 1px solid #fee2e2;">
        <p style="margin: 0 0 12px 0; font-size: 12px; font-weight: 700; color: #b91c1c; text-transform: uppercase; letter-spacing: 0.1em; text-align: center;">STATUS PENGHAPUSAN</p>
        <p style="margin: 0; font-size: 16px; color: #991b1b; text-align: center; line-height: 1.6;">
            Akun Anda dan seluruh riwayat ujian terkait telah <strong class="font-semibold">dihapus secara permanen</strong> dari basis data kami.
        </p>
        @if (!empty($reason))
            <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #fecaca;">
                <p style="margin: 0; font-size: 15px; color: #7f1d1d; text-align: center;">
                    <strong class="font-semibold">Alasan:</strong> {{ $reason }}
                </p>
            </div>
        @endif
    </div>

    <p class="text text-sm text-center">
        Jika Anda membutuhkan klarifikasi lebih lanjut mengenai keputusan ini, silakan hubungi panitia melalui kanal bantuan resmi. Terima kasih atas ketertarikan Anda pada <span class="app-brand">HECO by Himakes</span> sebelumnya.
    </p>
@endsection