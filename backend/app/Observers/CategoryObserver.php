<?php

namespace App\Observers;

use App\Models\Category;
use Illuminate\Support\Facades\Cache;

class CategoryObserver
{
    public function saved(Category $category)
    {
        Cache::forget('categories_simple_list');
    }

    public function deleted(Category $category)
    {
        Cache::forget('categories_simple_list');
    }
}
