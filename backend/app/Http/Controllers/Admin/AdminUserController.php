<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\HandlesTrash;
use Illuminate\Http\Request;
use App\Http\Controllers\Admin\DashboardController;
use Illuminate\Support\Facades\Hash;

class AdminUserController extends Controller
{
    use HandlesTrash;

    protected $model = User::class;

    private function refreshDashboard()
    {
        (new DashboardController())->broadcastStats();
    }

    public function index(Request $request)
    {
        $search = $request->query('search');
        $trash = $request->query('trash') === 'true';

        $query = User::whereIn('role', ['admin', 'super_admin'])
            ->where('id', '!=', auth()->id());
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

    public function store(Request $request)
    {
        try {
            $rules = [
                'name' => 'required|string|max:255',
                'email' => 'required|email|unique:users,email',
                'password' => 'required|string|min:8',
                'role' => 'required|in:admin,super_admin'
            ];

            if ($request->role === 'super_admin' && auth()->user()->role !== 'super_admin') {
                return $this->error('Akses Ditolak: Hanya Super Admin yang dapat membuat Super Admin baru.', 403);
            }

            $validated = $request->validate($rules);
            $validated['password'] = Hash::make($validated['password']);

            $admin = User::create($validated);
            $this->refreshDashboard();
            return $this->success($admin, 'Administrator berhasil ditambahkan', 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            return $this->error('Gagal menambahkan admin', 500, $e);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $admin = User::findOrFail($id);

            $rules = [
                'name' => 'required|string|max:255',
                'email' => 'required|email|unique:users,email,' . $id,
                'password' => 'nullable|string|min:8',
                'role' => 'required|in:admin,super_admin'
            ];

            if (($request->role === 'super_admin' || $admin->role === 'super_admin') && auth()->user()->role !== 'super_admin') {
                return $this->error('Akses Ditolak: Hanya Super Admin yang dapat mengubah akun Super Admin.', 403);
            }

            $validated = $request->validate($rules);

            if (!empty($validated['password'])) {
                $validated['password'] = Hash::make($validated['password']);
            } else {
                unset($validated['password']);
            }

            $admin->update($validated);
            $this->refreshDashboard();
            return $this->success($admin, 'Data administrator berhasil diperbarui');
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui data admin', 500, $e);
        }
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
                $this->refreshDashboard();
                return $this->success(null, 'Admin dihapus permanen');
            }

            $admin->tokens()->delete();
            $admin->delete();
            $this->refreshDashboard();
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
