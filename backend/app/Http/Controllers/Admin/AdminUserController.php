<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\HandlesTrash;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminUserController extends Controller
{
    use HandlesTrash;

    protected $model = User::class;

    public function index(Request $request)
    {
        $search = $request->query('search');
        $trash = $request->query('trash') === 'true';

        $query = User::where('role', 'admin');
        if ($trash) $query->onlyTrashed();

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
            });
        }

        $query->applySort($request->query('sort_key', 'created_at'), $request->query('sort_dir', 'desc'), [
            'newest' => fn($q) => $q->orderBy('created_at', 'desc'),
            'oldest' => fn($q) => $q->orderBy('created_at', 'asc'),
        ]);

        return response()->json($query->paginate($request->query('per_page', 10)));
    }

    public function destroy($id)
    {
        try {
            $admin = User::withTrashed()->whereIn('role', ['admin', 'super_admin'])->findOrFail($id);

            if ($admin->id === auth()->id()) {
                return $this->error('Keamanan: Anda tidak diperbolehkan menghapus akun Anda sendiri.', 403);
            }

            if ($admin->role === 'super_admin' && auth()->user()->role !== 'super_admin') {
                return $this->error('Akses Ditolak: Hanya Super Admin yang dapat mengelola akun Super Admin lain.', 403);
            }

            if (request()->query('force') === 'true') {
                $admin->tokens()->delete();
                $admin->forceDelete();
                return $this->success(null, 'Admin dihapus permanen');
            }

            $admin->tokens()->delete();
            $admin->delete();
            return $this->success(null, 'Admin dipindahkan ke tempat sampah');
        } catch (\Exception $e) {
            return $this->error('Gagal memproses penghapusan admin', 500, $e);
        }
    }

    public function cleanup(Request $request)
    {
        return $this->performCleanup($request);
    }
}
