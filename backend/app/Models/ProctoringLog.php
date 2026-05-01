<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use App\Traits\Sortable;
use App\Support\ProctoringMediaStorage;

class ProctoringLog extends Model
{
    use HasFactory, Sortable;

    protected $fillable = [
        'exam_attempt_id', 
        'event_type', 
        'severity', 
        'details', 
        'timestamp', 
        'duration',
        'media_path',
        'media_type'
    ];

    protected $casts = [
        'details' => 'array',
        'timestamp' => 'datetime',
    ];

    protected $appends = [
        'media_url',
    ];

    public function attempt()
    {
        return $this->belongsTo(ExamAttempt::class, 'exam_attempt_id');
    }

    public function media()
    {
        return $this->hasMany(ProctoringMedia::class);
    }

    public function getMediaUrlAttribute(): ?string
    {
        return ProctoringMediaStorage::url($this->media_path);
    }
}
