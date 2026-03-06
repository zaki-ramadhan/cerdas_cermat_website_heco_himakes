<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

use App\Traits\Sortable;
use App\Traits\LogsActivity;

class Category extends Model
{
    use HasFactory, SoftDeletes, Sortable, LogsActivity;

    protected $fillable = ['name', 'description'];

    public function questions()
    {
        return $this->hasMany(Question::class);
    }

    /**
     * Scope to include question and score statistics.
     */
    public function scopeWithStats($query)
    {
        return $query->withCount('questions')
            ->addSelect([
                'total_answers' => \App\Models\ExamAnswer::whereHas('question', function ($q) {
                    $q->whereColumn('category_id', 'categories.id');
                })->whereHas('attempt', function ($q) {
                    $q->whereIn('status', ['submitted', 'forced_submitted']);
                })->selectRaw('count(*)'),

                'correct_answers' => \App\Models\ExamAnswer::whereHas('question', function ($q) {
                    $q->whereColumn('category_id', 'categories.id');
                })->whereHas('attempt', function ($q) {
                    $q->whereIn('status', ['submitted', 'forced_submitted']);
                })->where('is_correct', 1)->selectRaw('count(*)'),
            ])
            ->selectRaw("
                CASE 
                    WHEN (
                        SELECT count(*) FROM exam_answers 
                        JOIN questions ON exam_answers.question_id = questions.id 
                        JOIN exam_attempts ON exam_answers.exam_attempt_id = exam_attempts.id
                        WHERE questions.category_id = categories.id 
                        AND exam_attempts.status IN ('submitted', 'forced_submitted')
                    ) = 0 THEN 0 
                    ELSE ROUND(
                        (SELECT count(*) FROM exam_answers 
                         JOIN questions ON exam_answers.question_id = questions.id 
                         JOIN exam_attempts ON exam_answers.exam_attempt_id = exam_attempts.id
                         WHERE questions.category_id = categories.id 
                         AND exam_attempts.status IN ('submitted', 'forced_submitted')
                         AND exam_answers.is_correct = 1) / 
                        (SELECT count(*) FROM exam_answers 
                         JOIN questions ON exam_answers.question_id = questions.id 
                         JOIN exam_attempts ON exam_answers.exam_attempt_id = exam_attempts.id
                         WHERE questions.category_id = categories.id 
                         AND exam_attempts.status IN ('submitted', 'forced_submitted')) * 100, 1
                    ) 
                END as avg_score
            ");
    }
}