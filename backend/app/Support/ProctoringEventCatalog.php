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
            'mobile_app_background',
            'mobile_orientation_change',
            'mobile_reconnect',
            'mobile_camera_interrupted',
            'mobile_microphone_interrupted',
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
            'mobile_app_background' => 'Aplikasi Mobile Berpindah ke Background',
            'mobile_orientation_change' => 'Orientasi Perangkat Mobile Berubah',
            'mobile_reconnect' => 'Koneksi Mobile Kembali Tersambung',
            'mobile_camera_interrupted' => 'Kamera Mobile Terputus',
            'mobile_microphone_interrupted' => 'Mikrofon Mobile Terputus',
            'print_screen_attempt' => 'Percobaan Screenshot',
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
            'mobile_app_background' => 'APP BACKGROUND',
            'mobile_orientation_change' => 'ORIENTASI MOBILE',
            'mobile_reconnect' => 'MOBILE RECONNECT',
            'mobile_camera_interrupted' => 'KAMERA MOBILE PUTUS',
            'mobile_microphone_interrupted' => 'MIKROFON MOBILE PUTUS',
            'print_screen_attempt' => 'SCREENSHOT ATTEMPT',
        ];
    }
}
