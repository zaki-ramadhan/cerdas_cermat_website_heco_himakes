<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProctoringLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $mediaItem = $this->media->first();
        $mediaUrl = null;
        $mediaType = $mediaItem ? $mediaItem->media_type : ($this->media_type ?? 'image');

        if ($mediaItem && $mediaItem->media_url) {
            $mediaUrl = asset('storage/' . $mediaItem->media_url);
        } elseif ($this->media_path) {
            $mediaUrl = asset('storage/' . $this->media_path);
        }

        return [
            'id' => $this->id,
            'exam_attempt_id' => $this->exam_attempt_id,
            'name' => $this->attempt?->user?->name ?? 'Unknown',
            'email' => $this->attempt?->user?->email ?? '-',
            'event_type' => $this->event_type,
            'details' => $this->details,
            'duration' => (float) ($this->duration ?? 0),
            'media_url' => $mediaUrl,
            'media_type' => $mediaType,
            'created_at' => $this->created_at->format('Y-m-d H:i:s'),
            'time_human' => $this->created_at->format('H:i:s'),
        ];
    }
}
