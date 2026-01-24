<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ProctoringMedia extends Model
{
    use HasFactory;

    protected $fillable = [
        'proctoring_log_id', 
        'media_url', 
        'media_type'
    ];

    public function log()
    {
        return $this->belongsTo(ProctoringLog::class, 'proctoring_log_id');
    }
}