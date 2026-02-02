<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Models\Setting;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Cek apakah mode maintenance aktif
        $isMaintenance = Setting::getValue('is_maintenance_mode', false);

        if ($isMaintenance) {
            // Jika user sudah login, cek apakah dia admin
            $user = $request->user();
            
            // Izinkan akses jika:
            // 1. Dia adalah Admin/SuperAdmin
            // 2. Dia mencoba mengakses endpoint login (agar admin tetap bisa masuk)
            // 3. Dia mencoba mengakses endpoint profil/me (untuk cek status auth)
            if ($user && ($user->role === 'admin' || $user->role === 'super_admin')) {
                return $next($request);
            }

            // Izinkan login admin agar tidak terkunci di luar
            if ($request->is('api/login') || $request->is('api/me')) {
                return $next($request);
            }

            // Kembalikan error 503 (Service Unavailable)
            return response()->json([
                'message' => 'Sistem sedang dalam pemeliharaan rutin. Harap tunggu beberapa saat.',
                'maintenance' => true
            ], 503);
        }

        return $next($request);
    }
}
