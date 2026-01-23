<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h1 style="font-weight: bold; font-size: 20px; color: #18181b;">Hasil Resmi & Laporan Akhir Nilai Ujian HECO by Himakes</h1>
    <h2 style="font-weight: bold; font-size: 18px;">Halo {{ $data['name'] }}!</h2>

    @if($data['category_type'] === 'top_performer')
        <p><strong>Selamat!</strong> Kami sangat bangga mengabarkan bahwa Anda berhasil meraih peringkat <strong>#{{ $data['rank'] }}</strong> dalam kompetisi HECO by Himakes. Performa luar biasa dan integritas tinggi yang Anda tunjukkan sangat menginspirasi kami.</p>
    @elseif($data['category_type'] === 'honest_participant')
        <p>Terima kasih telah berpartisipasi dengan penuh kejujuran dalam kompetisi HECO by Himakes. Meskipun belum berhasil menempati peringkat teratas, kami sangat menghargai kerja keras dan sportivitas yang Anda tunjukkan selama ujian berlangsung.</p>
    @elseif($data['category_type'] === 'warning')
        <p>Terima kasih telah berpartisipasi dalam HECO by Himakes. Melalui laporan sistem proctoring, kami mencatat adanya beberapa aktivitas yang kurang sesuai selama sesi ujian Anda. Meskipun demikian, kami tetap menyampaikan hasil evaluasi ini sebagai bahan pembelajaran bagi Anda di masa depan.</p>
    @elseif($data['category_type'] === 'disqualified')
        <p>Kami telah melakukan peninjauan mendalam terhadap sesi ujian Anda. Berdasarkan bukti yang terekam pada sistem keamanan kami, dengan berat hati kami menginformasikan bahwa Anda dinyatakan <strong>didiskualifikasi</strong> dari kompetisi HECO by Himakes karena pelanggaran fatal terhadap tata tertib kuis.</p>
    @else
        <p>Terima kasih telah berpartisipasi dalam kompetisi HECO by Himakes.</p>
    @endif

    @if($data['category_type'] !== 'disqualified')
        <p>Terlampir pada email ini adalah salinan resmi hasil ujian Anda. Anda mendapatkan skor akhir sebesar <strong>{{ $data['score'] }}%</strong>.</p>
    @else
        <p>Sesuai dengan kebijakan kompetisi, nilai untuk sesi ujian yang didiskualifikasi tidak dapat diterbitkan sebagai hasil resmi.</p>
    @endif

    <p>Jika Anda memiliki pertanyaan lebih lanjut mengenai hasil ini, silakan hubungi panitia melalui kanal resmi Himakes.</p>
    <br>
    <p>Salam hangat,</p>
    <p><strong>Panitia HECO by Himakes</strong></p>
</body>
</html>
