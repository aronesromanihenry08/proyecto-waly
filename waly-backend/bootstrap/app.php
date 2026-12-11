<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;


return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )

    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'error.middleware' => \App\Http\Middleware\ErrorMiddleware::class,
            'admin' => \App\Http\Middleware\EnsureUserIsAdmin::class,
        ]);
    })

    ->withExceptions(function (Exceptions $exceptions): void {

        $exceptions->render(function (Throwable $exception, Request $request) {

            try {
                DB::table('error_logs')->insert([
                    'message' => $exception->getMessage(),
                    'exception_class' => get_class($exception),
                    'file' => $exception->getFile(),
                    'line' => $exception->getLine(),
                    'method' => $request->method(),
                    'url' => $request->fullUrl(),
                    'payload' => json_encode($request->all()),
                    'user_id' => auth('api')->id(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } catch (Throwable $e) {
                Log::error('Error guardando log global', [
                    'error' => $e->getMessage()
                ]);
            }

            $status = 500;

            if ($exception instanceof \Illuminate\Auth\AuthenticationException) {
                $status = 401;
            } elseif ($exception instanceof \Illuminate\Validation\ValidationException) {
                $status = $exception->status;
            } elseif ($exception instanceof HttpExceptionInterface) {
                $status = $exception->getStatusCode();
            }

            return response()->json([
                'message' => match ($status) {
                    401 => 'No autenticado.',
                    403 => 'No autorizado.',
                    404 => 'Recurso no encontrado.',
                    422 => 'Datos inválidos.',
                    default => $status >= 500
                        ? 'Error interno del servidor.'
                        : 'Error en la solicitud.',
                }
            ], $status);
        });

    })

    ->create();