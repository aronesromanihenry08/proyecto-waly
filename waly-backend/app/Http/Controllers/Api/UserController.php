<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(): JsonResponse
    {
        $users = User::query()
            ->with('role')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'data' => $users,
            'total' => $users->count(),
        ]);
    }

    public function show(User $user): JsonResponse
    {
        $user->load('role');

        return response()->json([
            'data' => $user,
        ]);
    }



    public function destroy(User $user): JsonResponse
    {
        if (auth('api')->id() === $user->id) {
            return response()->json([
                'message' => 'No puedes eliminar tu propio usuario.',
            ], 422);
        }

        $user->delete();

        return response()->json([
            'message' => 'Usuario eliminado correctamente.',
        ]);
    }

    public function toggleStatus(User $user): JsonResponse
    {
        if (auth('api')->id() === $user->id) {
            return response()->json([
                'message' => 'No puedes inhabilitar tu propio usuario.',
            ], 422);
        }

        $user->update(['is_active' => !$user->is_active]);

        $status = $user->is_active ? 'activado' : 'inhabilitado';

        return response()->json([
            'message' => "Usuario $status correctamente.",
            'data' => $user->fresh('role'),
        ]);
    }
}