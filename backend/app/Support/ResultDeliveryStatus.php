<?php

namespace App\Support;

class ResultDeliveryStatus
{
    public const PENDING = 'pending';
    public const QUEUED = 'queued';
    public const SENT = 'sent';
    public const FAILED = 'failed';

    public static function all(): array
    {
        return [
            self::PENDING,
            self::QUEUED,
            self::SENT,
            self::FAILED,
        ];
    }

    public static function retryable(): array
    {
        return [
            self::PENDING,
            self::QUEUED,
            self::FAILED,
        ];
    }
}
