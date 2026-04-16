<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use App\Traits\Sortable;

class ActivityLog extends Model
{
    use HasFactory, Sortable;

    protected $fillable = [
        'user_id',
        'action',
        'target',
        'details',
        'ip_address',
    ];

    public function user()
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function scopeAdminActors($query)
    {
        return $query->whereHas('user', function ($q) {
            $q->withTrashed()->whereIn('role', ['admin', 'super_admin']);
        });
    }
}
