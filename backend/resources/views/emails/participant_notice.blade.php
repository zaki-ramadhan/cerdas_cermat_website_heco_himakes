@extends('emails.layouts.master', ['title' => $item['subject'] ?? 'Informasi Peserta'])

@section('content')
    <p class="eyebrow">{{ $item['eyebrow'] ?? 'Informasi Peserta' }}</p>
    <h1 class="title">{{ $item['title'] ?? 'Informasi Penting' }}</h1>

    @if(!empty($item['greeting_name']))
        <p class="text">Halo, {{ $item['greeting_name'] }}.</p>
    @endif

    @foreach(($item['intro'] ?? []) as $paragraph)
        <p class="text">{{ $paragraph }}</p>
    @endforeach

    @if(!empty($item['panel']))
        @php
            $variant = $item['panel']['variant'] ?? 'info';
            $panelClass = match ($variant) {
                'success' => 'panel-success',
                'warning' => 'panel-warning',
                'danger' => 'panel-danger',
                default => 'panel-info',
            };
        @endphp
        <div class="panel {{ $panelClass }}">
            <p class="panel-title">{{ $item['panel']['title'] ?? 'Informasi Tambahan' }}</p>
            <p class="panel-text">{{ $item['panel']['text'] ?? '' }}</p>
        </div>
    @endif

    @if(!empty($item['details']))
        <div class="panel">
            <p class="panel-title">Rincian Informasi</p>
            <ul class="meta-list">
                @foreach($item['details'] as $detail)
                    <li>
                        <span class="meta-label">{{ $detail['label'] ?? 'Detail' }}:</span>
                        {{ $detail['value'] ?? '-' }}
                    </li>
                @endforeach
            </ul>
        </div>
    @endif

    @if(!empty($item['button']['url']) && !empty($item['button']['text']))
        <div style="text-align: center; margin-top: 32px;">
            <a href="{{ $item['button']['url'] }}" class="btn">{{ $item['button']['text'] }}</a>
        </div>
    @endif

    @if(!empty($item['note']))
        <div class="note-card" style="margin-top: 24px;">
            <p class="note">{{ $item['note'] }}</p>
        </div>
    @endif

    <p class="closing">
        Terima kasih atas perhatian Anda.<br>
        <strong>{{ $item['closing'] ?? 'Tim Panitia HECO by Himakes' }}</strong>
    </p>
@endsection
