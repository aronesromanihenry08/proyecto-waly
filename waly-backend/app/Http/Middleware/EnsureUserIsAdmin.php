<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('api') ?? auth('api')->user();

        if (!$user || (int) $user->role_id !== 1) {
            return response()->json([
                'message' => 'No autorizado. Se requieren permisos de administrador.',
            ], 403);
        }

        return $next($request);
    }
}
