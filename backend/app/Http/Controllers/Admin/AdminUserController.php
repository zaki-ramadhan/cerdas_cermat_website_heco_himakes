<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\LogsActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class AdminUserController extends Controller
{
    use LogsActivity;

    public function index(Request $request)
    {
        $search = $request->query('search');
        $sortKey = $request->query('sort_key', 'created_at');
        $sortDir = $request->query('sort_dir', 'desc');

        $query = User::where('role', 'admin');

        if ($search) {
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
            });
        }

        $query->applySort($sortKey, $sortDir, [
            'name_asc' => fn($q, $dir) => $q->orderBy('name', 'asc'),
            'name_desc' => fn($q, $dir) => $q->orderBy('name', 'desc'),
            'created_at_asc' => fn($q, $dir) => $q->orderBy('created_at', 'asc'),
            'updated_at_asc' => fn($q, $dir) => $q->orderBy('updated_at', 'asc'),
        ]);

        $query->orderBy('id', 'asc');

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255',
                'email' => 'required|email:dns|unique:users,email',
                'password' => 'required|min:8',
            ]);

            $admin = User::create([
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make($request->password),
                'role' => 'admin',
                'email_verified_at' => now()
            ]);

            $this->logActivity('CREATE', 'Admin', "Menambahkan admin baru: {$admin->name} ({$admin->email})");

            return response()->json($admin, 201);
        } catch (\Exception $e) {
            Log::error('Store Admin Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal menambahkan admin'], 500);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $admin = User::where('role', 'admin')->findOrFail($id);

            $request->validate([
                'name' => 'required|string|max:255',
                'email' => 'required|email:dns|unique:users,email,' . $id,
            ]);

            $details = "Memperbarui admin {$admin->name}.";
            if ($admin->email !== $request->email) {
                $details .= " Email berubah dari {$admin->email} ke {$request->email}.";
            }

            $admin->update($request->only('name', 'email'));
            if ($request->password) {
                $admin->update(['password' => Hash::make($request->password)]);
                $details .= " Password diperbarui.";
            }

            $this->logActivity('UPDATE', 'Admin', $details);

            return response()->json($admin);
        } catch (\Exception $e) {
            Log::error('Update Admin Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memperbarui admin'], 500);
        }
    }

    public function destroy($id)
    {
        try {
            $admin = User::where('role', 'admin')->findOrFail($id);
            $this->logActivity('DELETE', 'Admin', "Menghapus admin: {$admin->name} ({$admin->email})");

            $admin->delete();

            return response()->json(['message' => 'Admin berhasil dihapus']);
        } catch (\Exception $e) {
            Log::error('Delete Admin Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal menghapus admin'], 500);
        }
    }
}
