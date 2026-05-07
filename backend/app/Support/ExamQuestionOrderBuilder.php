<?php

namespace App\Support;

use App\Models\Question;

class ExamQuestionOrderBuilder
{
    public static function build(int $targetTotal = 60): array
    {
        $grouped = Question::query()
            ->whereHas('category')
            ->get(['id', 'category_id'])
            ->groupBy('category_id');

        if ($grouped->isEmpty()) {
            return [];
        }

        $categories = $grouped
            ->map(function ($questions, $categoryId) {
                $questionIds = $questions->pluck('id')->values()->all();

                return [
                    'category_id' => (int) $categoryId,
                    'question_ids' => $questionIds,
                    'available' => count($questionIds),
                ];
            })
            ->values()
            ->shuffle()
            ->values();

        $availableTotal = (int) $categories->sum('available');
        $targetTotal = max(0, min($targetTotal, $availableTotal));

        if ($targetTotal === 0) {
            return [];
        }

        $categoryCount = $categories->count();
        $baseAllocation = intdiv($targetTotal, $categoryCount);
        $remainder = $targetTotal % $categoryCount;

        $allocations = [];
        $allocated = 0;

        foreach ($categories as $index => $category) {
            $desired = $baseAllocation + ($index < $remainder ? 1 : 0);
            $allocations[$index] = min($desired, $category['available']);
            $allocated += $allocations[$index];
        }

        $deficit = $targetTotal - $allocated;

        while ($deficit > 0) {
            $progressed = false;

            foreach ($categories as $index => $category) {
                $remainingCapacity = $category['available'] - $allocations[$index];
                if ($remainingCapacity <= 0) {
                    continue;
                }

                $allocations[$index]++;
                $deficit--;
                $progressed = true;

                if ($deficit === 0) {
                    break;
                }
            }

            if (!$progressed) {
                break;
            }
        }

        $questionOrder = [];

        foreach ($categories as $index => $category) {
            $selectedIds = collect($category['question_ids'])
                ->shuffle()
                ->take($allocations[$index] ?? 0)
                ->values()
                ->all();

            $questionOrder = array_merge($questionOrder, $selectedIds);
        }

        return array_values($questionOrder);
    }
}
