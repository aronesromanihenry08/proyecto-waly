<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class GoogleAuthController extends Controller
{
    public function loginWithGoogle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'credential' => ['required', 'string'],
        ], [
            'credential.required' => 'La credencial de Google es obligatoria.',
        ]);

        $response = Http::asForm()->post('https://oauth2.googleapis.com/tokeninfo', [
            'id_token' => $validated['credential'],
        ]);

        if (! $response->ok()) {
            return response()->json([
                'message' => 'No se pudo validar la cuenta de Google.',
            ], 401);
        }

        $googleUser = $response->json();
        $clientId = config('services.google.client_id');

        if (($googleUser['aud'] ?? null) !== $clientId) {
            return response()->json([
                'message' => 'La credencial no pertenece a esta aplicación.',
            ], 401);
        }

        if (($googleUser['email_verified'] ?? 'false') !== 'true') {
            return response()->json([
                'message' => 'La cuenta de Google no tiene el correo verificado.',
            ], 401);
        }

        $email = $googleUser['email'] ?? null;

        if (! $email) {
            return response()->json([
                'message' => 'Google no devolvió un correo válido.',
            ], 422);
        }

        $defaultRole = Role::query()
            ->where('name', 'cliente')
            ->first();

        $user = User::query()->where('email', $email)->first();

        if (! $user) {
            $user = User::create([
                'name' => $googleUser['name'] ?? 'Usuario Google',
                'email' => $email,
                'password' => Str::random(40),
                'google_id' => $googleUser['sub'] ?? null,
                'avatar' => $googleUser['picture'] ?? null,
                'email_verified_at' => now(),
                'role_id' => $defaultRole?->id,
            ]);
        } else {
            $user->update([
                'google_id' => $user->google_id ?: ($googleUser['sub'] ?? null),
                'avatar' => $googleUser['picture'] ?? $user->avatar,
                'email_verified_at' => $user->email_verified_at ?: now(),
                'role_id' => $user->role_id ?: $defaultRole?->id,
            ]);
        }

        $token = Auth::guard('api')->login($user);

        $user->load('role');

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'expires_in' => Auth::guard('api')->factory()->getTTL() * 60,
            'user' => $user,
        ]);
    }
}