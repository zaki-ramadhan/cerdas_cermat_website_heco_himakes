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
        return $this->belongsTo(User::class);
    }
}
