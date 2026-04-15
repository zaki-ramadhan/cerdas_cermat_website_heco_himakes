<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ParticipantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'email_verified_at' => $this->email_verified_at ? $this->email_verified_at->format('Y-m-d H:i:s') : null,
            'registered_at' => $this->created_at->format('Y-m-d H:i:s'),
            'violations_count' => $this->violations_count ?? 0,
            'latest_score' => $this->latest_score ?? ($this->latestExamAttempt?->score ?? 0),
            'latest_exam_attempt' => $this->latestExamAttempt ? [
                'id' => $this->latestExamAttempt->id,
                'status' => $this->latestExamAttempt->status,
                'result_delivery_status' => $this->latestExamAttempt->result_delivery_status,
                'result_sent_at' => $this->latestExamAttempt->result_sent_at,
                'score' => $this->latestExamAttempt->score,
                'started_at' => $this->latestExamAttempt->started_at,
                'submitted_at' => $this->latestExamAttempt->submitted_at,
                'access_code' => $this->latestExamAttempt->accessCode ? [
                    'id' => $this->latestExamAttempt->accessCode->id,
                    'code' => $this->latestExamAttempt->accessCode->code,
                ] : null,
            ] : null,
        ];
    }
}
