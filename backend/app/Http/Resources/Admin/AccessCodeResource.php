<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AccessCodeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isFull = $this->usage_limit > 0 && $this->usage_count >= $this->usage_limit;
        $isExpired = $this->expires_at && $this->expires_at->isPast();
        
        $status = 'active';
        if (!$this->is_active) {
            $status = 'inactive';
        } elseif ($isExpired) {
            $status = 'expired';
        } elseif ($isFull) {
            $status = 'full';
        }

        return [
            'id' => $this->id,
            'code' => $this->code,
            'duration' => $this->duration,
            'usage_limit' => $this->usage_limit,
            'usage_count' => $this->usage_count,
            'is_active' => (bool)$this->is_active,
            'start_at' => $this->start_at?->toISOString(),
            'expires_at' => $this->expires_at?->toISOString(),
            'status' => $status,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
