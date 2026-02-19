<?php

namespace App\Traits;

use Illuminate\Database\Eloquent\Builder;

trait Sortable
{
    public function scopeApplySort(Builder $query, string $sortKey, string $sortDir = 'desc', array $customMappings = [])
    {
        $sortDir = strtolower($sortDir) === 'asc' ? 'asc' : 'desc';

        if (isset($customMappings[$sortKey])) {
            $mapping = $customMappings[$sortKey];
            if (is_callable($mapping)) {
                return $mapping($query, $sortDir);
            }
            return $query->orderBy($mapping, $sortDir);
        }

        switch ($sortKey) {
            case 'newest': return $query->orderBy('created_at', 'desc');
            case 'oldest': return $query->orderBy('created_at', 'asc');
            case 'az':     return $query->orderBy('name', 'asc');
            case 'za':     return $query->orderBy('name', 'desc');
            default:       return $query->orderBy($sortKey, $sortDir);
        }
    }
}
