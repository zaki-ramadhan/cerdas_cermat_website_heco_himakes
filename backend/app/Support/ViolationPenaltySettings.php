<?php

namespace App\Support;

use App\Models\Setting;

class ViolationPenaltySettings
{
    public static function editableDefinitions(): array
    {
        return [
            'tab_switch' => [
                'label' => 'Berpindah Tab',
                'description' => 'Potongan nilai saat peserta berpindah dari tab ujian.',
                'default_points' => 15,
            ],
            'window_blur' => [
                'label' => 'Fokus Jendela Hilang',
                'description' => 'Potongan nilai saat fokus browser berpindah ke aplikasi atau jendela lain.',
                'default_points' => 15,
            ],
            'fullscreen_exit' => [
                'label' => 'Keluar Fullscreen',
                'description' => 'Potongan nilai saat peserta keluar dari mode layar penuh.',
                'default_points' => 20,
            ],
            'low_light' => [
                'label' => 'Pencahayaan Kurang',
                'description' => 'Potongan opsional untuk kondisi pencahayaan yang tidak memadai.',
                'default_points' => 0,
            ],
        ];
    }

    public static function stored(): array
    {
        return self::resolve(Setting::getValue('violation_penalties', []));
    }

    public static function formDefinitions(): array
    {
        return array_values(array_map(
            fn (string $eventType, array $definition) => [
                'event_type' => $eventType,
                ...$definition,
            ],
            array_keys(self::editableDefinitions()),
            self::editableDefinitions()
        ));
    }

    public static function normalize($settings): array
    {
        $settings = is_array($settings) ? $settings : [];
        $normalized = [];

        foreach (self::editableDefinitions() as $eventType => $definition) {
            $value = $settings[$eventType] ?? $definition['default_points'];
            $normalized[$eventType] = max(0, (int) $value);
        }

        return $normalized;
    }

    public static function resolve($settings = null): array
    {
        if ($settings === null) {
            return self::normalize(Setting::getValue('violation_penalties', []));
        }

        return self::normalize($settings);
    }

    public static function set($settings): array
    {
        $normalized = self::resolve($settings);
        Setting::setValue('violation_penalties', $normalized, 'json');

        return $normalized;
    }

    public static function penaltyFor(string $eventType, ?array $settings = null): int
    {
        $settings = self::resolve($settings);

        return max(0, (int) ($settings[$eventType] ?? 0));
    }

    public static function totalForEvents(iterable $eventTypes, ?array $settings = null): int
    {
        $settings = self::resolve($settings);
        $total = 0;

        foreach ($eventTypes as $eventType) {
            $total += self::penaltyFor((string) $eventType, $settings);
        }

        return $total;
    }

    public static function breakdownForEvents(iterable $eventTypes, ?array $settings = null): array
    {
        $settings = self::resolve($settings);
        $counts = [];

        foreach ($eventTypes as $eventType) {
            $eventType = (string) $eventType;
            $penaltyEach = self::penaltyFor($eventType, $settings);

            if ($penaltyEach <= 0) {
                continue;
            }

            $counts[$eventType] = ($counts[$eventType] ?? 0) + 1;
        }

        $labels = ProctoringEventCatalog::friendlyLabels();
        $breakdown = [];

        foreach ($counts as $eventType => $count) {
            $penaltyEach = self::penaltyFor($eventType, $settings);
            $breakdown[] = [
                'event_type' => $eventType,
                'label' => $labels[$eventType] ?? str_replace('_', ' ', $eventType),
                'count' => $count,
                'penalty_each' => $penaltyEach,
                'total_penalty' => $count * $penaltyEach,
            ];
        }

        usort($breakdown, fn (array $a, array $b) => strcmp($a['event_type'], $b['event_type']));

        return $breakdown;
    }
}
