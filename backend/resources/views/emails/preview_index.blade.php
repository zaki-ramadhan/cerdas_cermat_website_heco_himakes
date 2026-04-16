<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Preview Email HECO</title>
    <style>
        body {
            margin: 0;
            font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif;
            background: #f8fafc;
            color: #0f172a;
        }
        .wrap {
            max-width: 960px;
            margin: 0 auto;
            padding: 48px 20px 64px;
        }
        .eyebrow {
            margin: 0 0 12px;
            font-size: 12px;
            font-weight: 700;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #2563eb;
        }
        h1 {
            margin: 0 0 14px;
            font-size: 40px;
            line-height: 1.1;
        }
        .lead {
            margin: 0 0 32px;
            max-width: 680px;
            font-size: 16px;
            line-height: 1.7;
            color: #475569;
        }
        .grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
            gap: 16px;
        }
        .card {
            display: block;
            text-decoration: none;
            color: inherit;
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 20px;
            padding: 20px;
            box-shadow: 0 12px 30px rgba(15, 23, 42, 0.05);
        }
        .card:hover {
            border-color: #bfdbfe;
            box-shadow: 0 16px 34px rgba(37, 99, 235, 0.08);
        }
        .tag {
            display: inline-block;
            margin-bottom: 12px;
            padding: 6px 10px;
            border-radius: 999px;
            background: #eff6ff;
            color: #1d4ed8;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
        }
        .title {
            margin: 0 0 8px;
            font-size: 18px;
            font-weight: 700;
        }
        .desc {
            margin: 0;
            font-size: 14px;
            line-height: 1.6;
            color: #64748b;
        }
    </style>
</head>
<body>
    <div class="wrap">
        <p class="eyebrow">Preview Email Lokal</p>
        <h1>Inbox Preview HECO</h1>
        <p class="lead">
            Gunakan halaman ini untuk membuka seluruh preview email peserta dan pengguna secara cepat saat environment aplikasi berjalan di mode local atau testing.
        </p>

        <div class="grid">
            @foreach ($previews as $preview)
                <a href="{{ $preview['path'] }}" class="card">
                    <span class="tag">{{ $preview['group'] }}</span>
                    <p class="title">{{ $preview['title'] }}</p>
                    <p class="desc">{{ $preview['description'] }}</p>
                </a>
            @endforeach
        </div>
    </div>
</body>
</html>
