<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ExamResultResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'name' => $this->user?->name ?? 'Unknown',
            'email' => $this->user?->email ?? '-',
            'rank' => $this->rank,
            'score' => $this->score,
            'correct_count' => $this->correct_count,
            'total_questions' => $this->total_questions,
            'duration_minutes' => $this->duration_minutes,
            'violations_count' => $this->violations_count ?? 0,
            'submitted_at' => $this->submitted_at ? $this->submitted_at->format('Y-m-d H:i:s') : null,
            'category_name' => $this->accessCode?->category?->name ?? 'UMUM',
        ];
    }
}
