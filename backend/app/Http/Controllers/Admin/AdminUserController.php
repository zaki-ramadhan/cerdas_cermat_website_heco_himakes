<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\HandlesTrash;
use Illuminate\Http\Request;
use Illuminate\Http\Exceptions\HttpResponseException;
use App\Http\Controllers\Admin\DashboardController;
use Illuminate\Support\Facades\Hash;

class AdminUserController extends Controller
{
    use HandlesTrash;

    private const MANAGEABLE_ROLES = ['admin', 'super_admin'];

    protected $model = User::class;

    protected function bulkActivityUserTargetLabel(): string
    {
        return 'admin';
    }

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
            $requestedRole = $this->resolveRequestedRole($request);
            $this->authorizeRoleAssignment($requestedRole);
            $validated = $request->validate($this->adminValidationRules());
            $validated = $this->buildPersistedPayload($validated, $requestedRole);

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
            $requestedRole = $this->resolveRequestedRole($request, $admin->role);
            $this->authorizeRoleAssignment($requestedRole, $admin);
            $validated = $request->validate($this->adminValidationRules($id, true));
            $validated = $this->buildPersistedPayload($validated, $requestedRole, $admin);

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

    private function resolveRequestedRole(Request $request, string $fallback = 'admin'): string
    {
        $requestedRole = $request->input('role', $fallback);

        if (!in_array($requestedRole, self::MANAGEABLE_ROLES, true)) {
            throw new HttpResponseException($this->error('Role administrator tidak valid.', 422));
        }

        return $requestedRole;
    }

    private function authorizeRoleAssignment(string $requestedRole, ?User $targetAdmin = null): void
    {
        $currentUser = auth()->user();
        $isManagingSuperAdmin = $requestedRole === 'super_admin' || $targetAdmin?->role === 'super_admin';

        if ($isManagingSuperAdmin && $currentUser?->role !== 'super_admin') {
            throw new HttpResponseException($this->error(
                $targetAdmin
                    ? 'Akses Ditolak: Hanya Super Admin yang dapat mengubah akun Super Admin.'
                    : 'Akses Ditolak: Hanya Super Admin yang dapat membuat Super Admin baru.',
                403
            ));
        }
    }

    private function adminValidationRules(?int $adminId = null, bool $isUpdate = false): array
    {
        return [
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email' . ($adminId ? ',' . $adminId : ''),
            'password' => ($isUpdate ? 'nullable' : 'required') . '|string|min:8',
            'role' => 'nullable|in:' . implode(',', self::MANAGEABLE_ROLES),
        ];
    }

    private function buildPersistedPayload(array $validated, string $requestedRole, ?User $existingAdmin = null): array
    {
        $validated['role'] = $requestedRole;
        $validated['email_verified_at'] = $existingAdmin?->email_verified_at ?? now();

        if (!empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        return $validated;
    }
}
