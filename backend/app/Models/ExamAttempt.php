<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

use App\Traits\Sortable;
use App\Traits\LogsActivity;

class ExamAttempt extends Model
{
    use HasFactory, Sortable, SoftDeletes, LogsActivity;

    protected $fillable = [
        'user_id', 
        'access_code_id', 
        'session_token',
        'question_order',
        'started_at', 
        'ends_at', 
        'submitted_at', 
        'status', 
        'has_violation',
        'result_delivery_status',
        'result_delivery_error',
        'is_simulation',
        'device_type', 
        'last_heartbeat_at',
        'violation_started_at',
        'result_sent_at',
        'score',
        'raw_score',
        'penalty_points',
        'violation_penalties_snapshot'
    ];

    protected $casts = [
        'started_at' => 'datetime',
        'ends_at' => 'datetime',
        'submitted_at' => 'datetime',
        'result_sent_at' => 'datetime',
        'last_heartbeat_at' => 'datetime',
        'violation_started_at' => 'datetime',
        'question_order' => 'array',
        'is_simulation' => 'boolean',
        'violation_penalties_snapshot' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function accessCode()
    {
        return $this->belongsTo(AccessCode::class);
    }

    public function answers()
    {
        return $this->hasMany(ExamAnswer::class);
    }

    public function proctoringLogs()
    {
        return $this->hasMany(ProctoringLog::class);
    }
}
