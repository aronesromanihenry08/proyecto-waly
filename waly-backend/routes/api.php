<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\GoogleAuthController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\UserController;

/*
|--------------------------------------------------------------------------
| Rutas API
|--------------------------------------------------------------------------
| Todo el tráfico API pasa por el middleware de errores para centralizar
| el manejo de excepciones sin usar try/catch en los controladores.
|--------------------------------------------------------------------------
*/
Route::middleware(['error.middleware'])->group(function () {
    /*
    |--------------------------------------------------------------------------
    | Rutas públicas
    |--------------------------------------------------------------------------
    */
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/auth/google', [GoogleAuthController::class, 'loginWithGoogle']);
    
    // Rutas para recuperación de contraseña
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);

    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/products', [ProductController::class, 'index']);
    Route::get('/products/{product}', [ProductController::class, 'show']);

    /*
    |--------------------------------------------------------------------------
    | Rutas protegidas
    |--------------------------------------------------------------------------
    */
    Route::middleware(['auth:api'])->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/refresh', [AuthController::class, 'refresh']);

        // Clientes autenticados pueden registrar su propio pedido
        Route::post('/sales', [SaleController::class, 'store']);

        // Rutas exclusivas de Administrador (role_id = 1)
        Route::middleware(['admin'])->group(function () {
            Route::get('/roles', [RoleController::class, 'index']);

            Route::get('/users', [UserController::class, 'index']);
            Route::get('/users/{user}', [UserController::class, 'show']);
            Route::patch('/users/{user}/status', [UserController::class, 'toggleStatus']);
            Route::delete('/users/{user}', [UserController::class, 'destroy']);

            Route::post('/categories', [CategoryController::class, 'store']);
            Route::put('/categories/{category}', [CategoryController::class, 'update']);
            Route::patch('/categories/{category}', [CategoryController::class, 'update']);
            Route::patch('/categories/{category}/status', [CategoryController::class, 'toggleStatus']);
            Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

            Route::post('/products', [ProductController::class, 'store']);
            Route::put('/products/{product}', [ProductController::class, 'update']);
            Route::patch('/products/{product}', [ProductController::class, 'update']);
            Route::patch('/products/{product}/status', [ProductController::class, 'toggleStatus']);
            Route::delete('/products/{product}', [ProductController::class, 'destroy']);

            Route::get('/sales', [SaleController::class, 'index']);
            Route::get('/sales/{sale}', [SaleController::class, 'show']);
            Route::put('/sales/{sale}', [SaleController::class, 'update']);
            Route::patch('/sales/{sale}', [SaleController::class, 'update']);
            Route::delete('/sales/{sale}', [SaleController::class, 'destroy']);
        });
    });
});