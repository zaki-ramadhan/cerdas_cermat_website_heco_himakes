<?php

namespace App\Support;

use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Storage;

class ProctoringMediaStorage
{
    public static function diskName(): string
    {
        return (string) config('filesystems.proctoring_disk', 'public');
    }

    public static function disk(): FilesystemAdapter
    {
        return Storage::disk(static::diskName());
    }

    public static function url(?string $path): ?string
    {
        if (!$path) {
            return null;
        }

        return static::disk()->url($path);
    }

    public static function exists(?string $path): bool
    {
        return $path ? static::disk()->exists($path) : false;
    }

    public static function delete(?string $path): void
    {
        if (!static::exists($path)) {
            return;
        }

        static::disk()->delete($path);
    }

    public static function read(?string $path): ?string
    {
        if (!$path || !static::exists($path)) {
            return null;
        }

        return static::disk()->get($path);
    }
}
