<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Tymon\JWTAuth\JWTGuard;

class AuthController extends Controller
{
    /**
     * Registro de usuario.
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'numeric', 'digits_between:7,15'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ], [
            'name.required' => 'El nombre es obligatorio.',
            'email.required' => 'El correo es obligatorio.',
            'email.email' => 'El correo no es válido.',
            'email.unique' => 'El correo ya está registrado.',
            'phone.required' => 'El teléfono es obligatorio.',
            'phone.numeric' => 'El teléfono debe contener solo números.',
            'phone.digits_between' => 'El teléfono debe tener entre 7 y 15 dígitos.',
            'password.required' => 'La contraseña es obligatoria.',
            'password.min' => 'La contraseña debe tener al menos 6 caracteres.',
            'password.confirmed' => 'Las contraseñas no coinciden.',
        ]);

        // 🔥 Rol por defecto = cliente (role_id = 2)
        $defaultRole = Role::query()
            ->where('name', 'cliente')
            ->first();

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => trim($validated['email']),
            'phone' => trim($validated['phone']),
            'password' => $validated['password'], // se hashea automáticamente
            'role_id' => $defaultRole?->id ?? 2,
        ]);

        // Ya NO iniciamos sesión automáticamente.
        // Simulamos envío de correo de verificación al log.
        Log::info("=== CORREO DE VERIFICACIÓN ===");
        Log::info("Para: {$user->email}");
        Log::info("Asunto: Verifica tu cuenta en Bio Waly");
        Log::info("Mensaje: Hola {$user->name}, por favor verifica tu correo para activar tu cuenta.");
        Log::info("==============================");

        return response()->json([
            'message' => 'Usuario registrado. Por favor verifica tu correo.',
            'requires_verification' => true
        ], 201);
    }

    /**
     * Login
     */
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ], [
            'email.required' => 'El correo es obligatorio.',
            'email.email' => 'El correo no es válido.',
            'password.required' => 'La contraseña es obligatoria.',
        ]);

        $user = User::where('email', trim($credentials['email']))->first();

        // Si el usuario existe y fue vinculado con Google,
        // mostramos un mensaje específico.
        if ($user && !empty($user->google_id)) {
            return response()->json([
                'message' => 'Esta cuenta fue registrada con Google. Usa "Continuar con Google".',
            ], 401);
        }

        if (! $token = Auth::guard('api')->attempt($credentials)) {
            return response()->json([
                'message' => 'Credenciales incorrectas.',
            ], 401);
        }

        return $this->respondWithToken($token);
    }

    public function me(): JsonResponse
    {
        $user = Auth::guard('api')->user();

        if ($user instanceof User) {
            $user->load('role');
        }

        return response()->json([
            'data' => $user,
        ]);
    }

    public function logout(): JsonResponse
    {
        Auth::guard('api')->logout();

        return response()->json([
            'message' => 'Sesión cerrada correctamente.',
        ]);
    }

    public function refresh(): JsonResponse
    {
        $guard = Auth::guard('api');

        return $this->respondWithToken($guard->refresh());
    }

    /**
     * Solicitar recuperación de contraseña
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
        ], [
            'email.required' => 'El correo es obligatorio.',
            'email.email' => 'El correo no es válido.',
            'email.exists' => 'No encontramos un usuario con ese correo electrónico.',
        ]);

        $email = $request->email;
        $token = Str::random(64);

        // Eliminar tokens anteriores
        DB::table('password_reset_tokens')->where('email', $email)->delete();

        // Insertar nuevo token
        DB::table('password_reset_tokens')->insert([
            'email' => $email,
            'token' => $token,
            'created_at' => now(),
        ]);

        // Simular envío de correo escribiendo en el log
        $resetUrl = env('APP_FRONTEND_URL', 'http://localhost:4200') . '/reset-password?token=' . $token . '&email=' . urlencode($email);
        
        Log::info("=== CORREO DE RECUPERACIÓN DE CONTRASEÑA ===");
        Log::info("Para: {$email}");
        Log::info("Enlace de recuperación: {$resetUrl}");
        Log::info("==========================================");

        return response()->json([
            'message' => 'Te hemos enviado un enlace de recuperación por correo (revisa los logs).',
        ]);
    }

    /**
     * Restablecer contraseña
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:6'],
        ], [
            'password.min' => 'La contraseña debe tener al menos 6 caracteres.',
            'password.required' => 'La contraseña es obligatoria.',
        ]);

        $resetRecord = DB::table('password_reset_tokens')
            ->where('email', $request->email)
            ->where('token', $request->token)
            ->first();

        if (!$resetRecord) {
            return response()->json([
                'message' => 'El enlace de recuperación es inválido o ha expirado.',
            ], 400);
        }

        // Actualizar contraseña
        $user = User::where('email', $request->email)->first();
        if ($user) {
            $user->password = $request->password;
            $user->save();
        }

        // Eliminar token
        DB::table('password_reset_tokens')->where('email', $request->email)->delete();

        return response()->json([
            'message' => 'Tu contraseña ha sido restablecida exitosamente.',
        ]);
    }

    protected function respondWithToken(string $token): JsonResponse
    {
        $guard = Auth::guard('api');
        $user = $guard->user();

        if ($user instanceof User) {
            $user->load('role');
        }

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'expires_in' => $guard->factory()->getTTL() * 60,
            'user' => $user,
        ]);
    }
}