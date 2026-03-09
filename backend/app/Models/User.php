<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

use Illuminate\Database\Eloquent\SoftDeletes;
use Laravel\Sanctum\HasApiTokens;
use App\Traits\Sortable;
use App\Traits\LogsActivity;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable, Sortable, SoftDeletes, LogsActivity;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'google_id',
        'avatar',
        'notifications_read_at',
        'email_verified_at',
        'last_seen_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'notifications_read_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function accessCodes()
    {
        return $this->hasMany(AccessCode::class);
    }

    public function examAttempts()
    {
        return $this->hasMany(ExamAttempt::class);
    }

    public function currentExamAttempt()
    {
        return $this->hasOne(ExamAttempt::class)->where('status', 'in_progress')->latestOfMany();
    }

    public function latestExamAttempt()
    {
        return $this->hasOne(ExamAttempt::class)->latestOfMany();
    }

    /**
     * Get Masked Email for privacy.
     */
    public function getMaskedEmailAttribute()
    {
        if (!$this->email) return '';
        $parts = explode('@', $this->email);
        if (count($parts) < 2) return $this->email;
        return substr($parts[0], 0, 2) . '***@' . $parts[1];
    }

    /**
     * Send the email verification notification using a queue.
     */
    public function sendEmailVerificationNotification()
    {
        $this->notify(new \App\Notifications\QueuedVerifyEmail);
    }
}
