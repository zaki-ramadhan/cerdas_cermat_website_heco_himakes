<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class ProctoringMedia extends Model
{
    use HasFactory;

    protected $fillable = [
        'proctoring_log_id',
        'media_url',
        'media_type'
    ];

    /**
     * Logic otomatis saat model berinteraksi dengan database.
     */
    protected static function booted()
    {
        /**
         * Otomatis hapus file fisik saat data di database dihapus secara permanen.
         */
        static::deleted(function ($media) {
            if ($media->media_url && Storage::disk('public')->exists($media->media_url)) {
                Storage::disk('public')->delete($media->media_url);
            }
        });
    }

    public function log()
    {
        return $this->belongsTo(ProctoringLog::class, 'proctoring_log_id');
    }
}
