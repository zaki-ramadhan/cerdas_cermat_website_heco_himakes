<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Support\ProctoringMediaStorage;

class ProctoringMedia extends Model
{
    use HasFactory;

    protected $fillable = [
        'proctoring_log_id',
        'media_url',
        'media_type'
    ];

    protected $appends = [
        'public_url',
    ];

    /**
     * Logic otomatis saat model berinteraksi dengan database.
     */
    protected static function booted()
    {
        static::deleted(function ($media) {
            if ($media->media_url) {
                ProctoringMediaStorage::delete($media->media_url);
            }

            $log = $media->log;
            if ($log && $log->media_path === $media->media_url) {
                $log->forceFill([
                    'media_path' => null,
                    'media_type' => null,
                ])->saveQuietly();
            }
        });
    }

    public function log()
    {
        return $this->belongsTo(ProctoringLog::class, 'proctoring_log_id');
    }

    public function getPublicUrlAttribute(): ?string
    {
        return ProctoringMediaStorage::url($this->media_url);
    }
}
