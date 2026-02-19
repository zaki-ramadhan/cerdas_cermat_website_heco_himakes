<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use App\Traits\Sortable;

class AccessCode extends Model
{
    use HasFactory, Sortable;

    protected $fillable = [
        'code', 
        'usage_limit', 
        'usage_count', 
        'duration', 
        'start_at', 
        'expires_at',
        'is_active'
    ];

    protected $casts = [
        'start_at' => 'datetime',
        'expires_at' => 'datetime',
        'is_active' => 'boolean',
    ];
}