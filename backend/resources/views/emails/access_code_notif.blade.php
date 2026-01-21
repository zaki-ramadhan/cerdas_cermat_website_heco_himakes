@component('mail::message')
# Halo, {{ $user->name }}! 🎓

Anda telah terdaftar sebagai peserta dalam **HECO (Health Education Competition) 2026**.

Untuk dapat mengakses ruang ujian dan memulai pengerjaan, silakan gunakan kode akses berikut:

@component('mail::panel')
<div style="text-align: center; font-family: monospace; font-size: 24px; font-weight: bold; letter-spacing: 5px; color: #1a1a1a;">
    {{ $accessCode->code }}
</div>
@endcomponent

### 📝 Instruksi Penting:
1. Pastikan akun Anda sudah **terverifikasi**. Jika belum, silakan verifikasi melalui email yang telah kami kirimkan sebelumnya.
2. Kode ini bersifat rahasia dan hanya dapat digunakan oleh akun Anda.
3. Gunakan kode ini pada halaman **Persiapan Ujian** setelah Anda berhasil login.
4. **Harap simpan kode ini baik-baik.**

@component('mail::button', ['url' => config('app.frontend_url') . '/login'])
Login ke Dashboard Peserta
@endcomponent

Jika Anda mengalami kendala teknis selama proses ujian, silakan hubungi panitia melalui grup koordinasi.

Selamat berjuang dan berikan yang terbaik! 🌟

Salam hangat,<br>
**Panitia HECO by Himakes**
@endcomponent
