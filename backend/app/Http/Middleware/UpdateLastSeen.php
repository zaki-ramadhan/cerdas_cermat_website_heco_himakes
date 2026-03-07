<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Support\Carbon;

class UpdateLastSeen
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (Auth::check()) {
            $user = Auth::user();
            
            // Throttling: Hanya update database jika aktivitas terakhir lebih dari 1 menit yang lalu
            // Ini untuk menjaga performa agar tidak melakukan UPDATE setiap detik
            if (!$user->last_seen_at || Carbon::parse($user->last_seen_at)->diffInMinutes(now()) >= 1) {
                $user->timestamps = false; // Hindari update updated_at standar
                $user->update(['last_seen_at' => now()]);
            }
        }

        return $next($request);
    }
}
