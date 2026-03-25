<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ErrorMiddleware
{
    /**
     * Middleware registrado para las rutas API protegidas.
     * El manejo real de excepciones se centraliza en bootstrap/app.php.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        return $next($request);
    }
}