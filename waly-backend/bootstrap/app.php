<?php

use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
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
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (\Throwable $e, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            if ($e instanceof ValidationException) {
                return null;
            }

            if ($e instanceof AuthenticationException) {
                return response()->json([
                    'message' => 'Unauthenticated.',
                ], 401);
            }

            $userId = null;

            try {
                $user = auth('api')->user();
                $userId = $user?->id;
            } catch (\Throwable $authException) {
                $userId = null;
            }

            try {
                DB::table('error_logs')->insert([
                    'message' => $e->getMessage(),
                    'exception_class' => get_class($e),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                    'method' => $request->method(),
                    'url' => $request->fullUrl(),
                    'payload' => json_encode($request->all(), JSON_UNESCAPED_UNICODE),
                    'user_id' => $userId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } catch (\Throwable $loggingException) {
                Log::error('No se pudo guardar el error en error_logs.', [
                    'original_error' => $e->getMessage(),
                    'logging_error' => $loggingException->getMessage(),
                ]);
            }

            $status = $e instanceof HttpExceptionInterface
                ? $e->getStatusCode()
                : 500;

            return response()->json([
                'message' => 'Ocurrió un error interno del servidor.',
            ], $status >= 400 && $status < 500 ? $status : 500);
        });
    })
    ->create();