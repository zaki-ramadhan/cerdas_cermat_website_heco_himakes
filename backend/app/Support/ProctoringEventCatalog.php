<?php

namespace App\Support;

class ProctoringEventCatalog
{
    public static function passiveListEvents(): array
    {
        return [
            'periodic_snapshot',
            'tab_switch_return',
            'window_blur_end',
            'window_blur_return',
            'window_blur_start',
        ];
    }

    public static function evidenceOnlyEvents(): array
    {
        return ['full_recording_evidence'];
    }

    public static function warningOnlyEvents(): array
    {
        return ['low_light'];
    }

    public static function excludedFromViolationCount(): array
    {
        return array_values(array_unique(array_merge(
            self::passiveListEvents(),
            self::evidenceOnlyEvents(),
            self::warningOnlyEvents(),
        )));
    }

    public static function excludedFromViolationFlag(): array
    {
        return self::excludedFromViolationCount();
    }

    public static function completedAttemptStatuses(): array
    {
        return ['submitted', 'forced_submitted', 'cheated'];
    }

    public static function finishedAttemptStatuses(): array
    {
        return ['submitted', 'forced_submitted'];
    }

    public static function friendlyLabels(): array
    {
        return [
            'tab_switch' => 'Berpindah Tab',
            'window_blur' => 'Fokus Jendela Hilang',
            'fullscreen_exit' => 'Keluar Mode Fullscreen',
            'absent_timeout' => 'Meninggalkan Ujian Terlalu Lama',
            'low_light' => 'Pencahayaan Kurang',
        ];
    }

    public static function uppercaseLabels(): array
    {
        return [
            'tab_switch' => 'PINDAH TAB',
            'window_blur' => 'FOKUS HILANG',
            'fullscreen_exit' => 'KELUAR FULLSCREEN',
            'periodic_snapshot' => 'SNAPSHOT BERKALA',
            'absent_timeout' => 'TERLALU LAMA PERGI',
            'tab_switch_return' => 'KEMBALI KE UJIAN',
        ];
    }
}
