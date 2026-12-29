<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class AdminOnly
{
    // Dashboard tersembunyi (404) selama akun belum diisi di .env.
    public function handle(Request $request, Closure $next)
    {
        abort_unless(config('dashboard.email') && config('dashboard.password'), 404);

        return session('admin') ? $next($request) : redirect('/dashboard/login');
    }
}