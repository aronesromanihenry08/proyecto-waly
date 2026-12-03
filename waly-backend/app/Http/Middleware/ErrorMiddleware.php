<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

class ErrorMiddleware
{
    /**
     * Centraliza el manejo de errores de la API.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        try {
            return $next($request);
        } catch (ValidationException $exception) {
            return $this->validationErrorResponse($exception);
        } catch (AuthenticationException $exception) {
            return response()->json([
                'message' => 'Unauthenticated.',
            ], 401);
        } catch (Throwable $exception) {
            $this->storeErrorLog($request, $exception);

            $status = $this->resolveStatusCode($exception);

            return response()->json([
                'message' => $this->resolveResponseMessage($status),
            ], $status);
        }
    }

    /**
     * Devuelve la respuesta estándar para errores de validación.
     */
    private function validationErrorResponse(ValidationException $exception): JsonResponse
    {
        return response()->json([
            'message' => 'Los datos enviados no son válidos.',
            'errors' => $exception->errors(),
        ], 422);
    }

    /**
     * Guarda el error en la tabla error_logs.
     */
    private function storeErrorLog(Request $request, Throwable $exception): void
    {
        try {
            DB::table('error_logs')->insert([
                'message' => $exception->getMessage(),
                'exception_class' => get_class($exception),
                'file' => $exception->getFile(),
                'line' => $exception->getLine(),
                'method' => $request->method(),
                'url' => $request->fullUrl(),
                'payload' => $this->encodePayload($request->all()),
                'user_id' => $this->resolveAuthenticatedUserId(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (Throwable $loggingException) {
            Log::error('No se pudo guardar el error en error_logs.', [
                'original_error' => $exception->getMessage(),
                'logging_error' => $loggingException->getMessage(),
            ]);
        }
    }

    /**
     * Obtiene el ID del usuario autenticado si existe.
     */
    private function resolveAuthenticatedUserId(): ?int
    {
        try {
            return auth('api')->id();
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Convierte el payload a JSON sin romper el flujo si algo falla.
     */
    private function encodePayload(array $payload): ?string
    {
        try {
            return json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Resuelve el código HTTP correcto.
     */
    private function resolveStatusCode(Throwable $exception): int
    {
        if ($exception instanceof HttpExceptionInterface) {
            $status = $exception->getStatusCode();

            return ($status >= 400 && $status < 600) ? $status : 500;
        }

        return 500;
    }

    /**
     * Define un mensaje uniforme según el tipo de error.
     */
    private function resolveResponseMessage(int $status): string
    {
        return match ($status) {
            403 => 'No tienes permiso para realizar esta acción.',
            404 => 'Recurso no encontrado.',
            405 => 'Método no permitido.',
            default => $status >= 500
                ? 'Ocurrió un error interno del servidor.'
                : 'Ocurrió un error al procesar la solicitud.',
        };
    }
}