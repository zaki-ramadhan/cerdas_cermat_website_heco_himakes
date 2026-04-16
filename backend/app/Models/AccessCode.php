<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Traits\Sortable;
use App\Traits\LogsActivity;

class AccessCode extends Model
{
    use HasFactory, Sortable, SoftDeletes, LogsActivity;

    protected $fillable = [
        'code', 
        'usage_limit', 
        'usage_count', 
        'duration', 
        'start_at', 
        'expires_at',
        'is_active',
        'description'
    ];

    protected $casts = [
        'start_at' => 'datetime',
        'expires_at' => 'datetime',
        'is_active' => 'boolean',
    ];

    public function isUsable(): bool
    {
        if ($this->expires_at && $this->expires_at->isPast()) return false;
        if ($this->usage_limit > 0 && $this->usage_count >= $this->usage_limit) return false;
        return true;
    }

    public function isValid(): bool
    {
        if (!$this->is_active) return false;
        return $this->isUsable();
    }

    public function getStatusLabelAttribute(): string
    {
        if (!$this->is_active) return 'inactive';
        if ($this->expires_at && $this->expires_at->isPast()) return 'expired';
        if ($this->usage_limit > 0 && $this->usage_count >= $this->usage_limit) return 'full';
        return 'active';
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeDeliverable($query, ?Carbon $now = null)
    {
        $now ??= now();

        return $query->where('is_active', true)
            ->where(function ($q) use ($now) {
                $q->whereNull('start_at')->orWhere('start_at', '<=', $now);
            })
            ->where(function ($q) use ($now) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', $now);
            })
            ->where(function ($q) {
                $q->where('usage_limit', 0)->orWhereRaw('usage_count < usage_limit');
            });
    }
}
