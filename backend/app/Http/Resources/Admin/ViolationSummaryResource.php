<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ViolationSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'name' => $this->user?->name ?? 'Unknown',
            'email' => $this->user?->email ?? '-',
            'status' => $this->status,
            'violations_count' => $this->violations_count ?? 0,
            'updated_at' => $this->updated_at->format('Y-m-d H:i:s'),
            'last_violation' => $this->proctoringLogs()->latest()->first()?->created_at?->format('Y-m-d H:i:s'),
        ];
    }
}
