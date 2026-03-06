<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

use App\Traits\Sortable;
use App\Traits\LogsActivity;

class Question extends Model
{
    use HasFactory, SoftDeletes, Sortable, LogsActivity;

    protected $fillable = ['category_id', 'question_text', 'points'];

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function options()
    {
        return $this->hasMany(Option::class);
    }

    /**
     * Sync question options.
     */
    public function syncOptions(array $options)
    {
        return \DB::transaction(function () use ($options) {
            $this->options()->delete();
            return $this->options()->createMany($options);
        });
    }
}