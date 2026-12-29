<?php

use App\Http\Middleware\AdminOnly;
use App\Support\Store;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    Store::track('view', 'landing');

    return view('landing');
})->name('home');

Route::get('/jelajah', function () {
    return view('explore', [
        'currentSlug' => null,
        'song' => null,
        'songs' => config('songs'),
        'bonus' => config('bonus'),
    ]);
})->name('explore.hub');

Route::get('/jelajah/{slug}', function (string $slug) {
    $songs = config('songs');
    $bonus = config('bonus');

    if (isset($songs[$slug])) {
        return view('explore', [
            'currentSlug' => $slug,
            'song' => $songs[$slug],
            'songs' => $songs,
            'bonus' => $bonus,
        ]);
    }

    abort_unless(isset($bonus[$slug]), 404);

    return view('explore', [
        'currentSlug' => $slug,
        'song' => $bonus[$slug],
        'songs' => $songs,
        'bonus' => $bonus,
    ]);
})->name('explore');

// Buku tamu Kota Dermaga. Satu username IG sekali, satu sesi sekali.
$signed = fn(array $entries, ?string $name) => in_array($name, array_map(fn($entry) => strtolower($entry['name']), $entries), true);

Route::get('/buku-tamu', function () use ($signed) {
    $entries = Store::read('buku-tamu');
    $mine = session('buku_tamu');

    return response()->json(['entries' => $entries, 'mine' => $signed($entries, $mine) ? $mine : null]);
});

Route::post('/buku-tamu', function (Request $request) use ($signed) {
    $request->merge(['name' => strtolower(ltrim(trim((string) $request->input('name')), '@'))]);
    $name = $request->validate(
        ['name' => ['required', 'string', 'max:30', 'regex:/^[a-z0-9._]+$/']],
        ['name.*' => 'Username IG hanya huruf, angka, titik, dan garis bawah.'],
    )['name'];
    abort_if($signed(Store::read('buku-tamu'), session('buku_tamu')), 409, 'Kamu sudah menulis di buku tamu.');

    $taken = false;
    $entries = Store::update('buku-tamu', function (array $entries) use ($name, $signed, &$taken) {
        if (! ($taken = $signed($entries, $name))) {
            array_unshift($entries, ['name' => $name, 'at' => now()->toIso8601String()]);
        }

        return $entries;
    });
    abort_if($taken, 409, 'Username itu sudah tercatat.');
    session(['buku_tamu' => $name]);

    return response()->json(['entries' => $entries, 'mine' => $name], 201);
})->middleware('throttle:5,1');

// Catatan aktivitas dari game untuk dashboard.
Route::post('/jejak', function (Request $request) {
    $data = $request->validate([
        'event' => ['required', 'in:view,finish,play,spotify,share'],
        'key' => ['required', 'in:' . implode(',', ['hub', 'festival', ...array_keys(config('songs') + config('bonus'))])],
    ]);
    Store::track($data['event'], $data['key']);

    return response()->noContent();
})->middleware('throttle:60,1');

// ---- Dashboard admin ----
Route::get('/dashboard/login', function () {
    abort_unless(config('dashboard.password') && config('dashboard.email'), 404);

    return view('dashboard', ['login' => true]);
});

Route::post('/dashboard/login', function (Request $request) {
    $secret = (string) config('dashboard.password');
    $given = (string) $request->input('password');
    $password = str_starts_with($secret, '$2y$') ? password_verify($given, $secret) : hash_equals($secret, $given);
    $email = hash_equals(strtolower((string) config('dashboard.email')), strtolower((string) $request->input('email')));

    if ($secret === '' || ! $email || ! $password) {
        return back()->withErrors(['login' => 'Email atau password salah.'])->onlyInput('email');
    }
    $request->session()->regenerate();
    session(['admin' => true]);

    return redirect('/dashboard');
})->middleware('throttle:5,1');

Route::middleware(AdminOnly::class)->prefix('dashboard')->group(function () {
    Route::get('/', function (Request $request) {
        $range = in_array((int) $request->query('hari'), [7, 14, 30]) ? (int) $request->query('hari') : 14;
        $stats = Store::read('statistik');
        $days = [];
        $events = $hours = $devices = [];
        for ($i = $range - 1; $i >= 0; $i--) {
            $date = now('Asia/Jakarta')->subDays($i);
            $day = $stats[$date->toDateString()] ?? [];
            $days[$date->format('d/m')] = count($day['visitors'] ?? []);
            foreach ($day['events'] ?? [] as $name => $count) {
                $events[$name] = ($events[$name] ?? 0) + $count;
            }
            foreach ($day['hours'] ?? [] as $hour => $count) {
                $hours[$hour] = ($hours[$hour] ?? 0) + $count;
            }
            foreach ($day['visitors'] ?? [] as $device) {
                $devices[$device] = ($devices[$device] ?? 0) + 1;
            }
        }
        $sum = fn(string $event) => array_sum(array_filter($events, fn($name) => str_starts_with($name, "$event:"), ARRAY_FILTER_USE_KEY));
        $songs = [];
        foreach (config('songs') + config('bonus') as $slug => $song) {
            if ($slug === 'peta-mula') {
                continue;
            }
            $row = ['title' => $song['title'], 'color' => $song['colors'][0] ?? '#f4c56b'];
            foreach (['view', 'finish', 'play', 'spotify', 'share'] as $event) {
                $row[$event] = $events["$event:$slug"] ?? 0;
            }
            $songs[] = $row;
        }
        usort($songs, fn($a, $b) => [$b['view'], $b['finish']] <=> [$a['view'], $a['finish']]);

        return view('dashboard', [
            'login' => false,
            'range' => $range,
            'days' => $days,
            'hours' => $hours,
            'devices' => $devices,
            'songs' => $songs,
            'totals' => ['Pengunjung' => array_sum($days), 'Halaman dibuka' => $sum('view'), 'Lagu diselesaikan' => $sum('finish'), 'Cuplikan diputar' => $sum('play'), 'Klik lagu lengkap' => $sum('spotify'), 'Dibagikan' => $sum('share')],
            'funnel' => ['Buka landing' => $events['view:landing'] ?? 0, 'Masuk Peta Mula' => $events['view:hub'] ?? 0, 'Sampai festival' => $events['view:festival'] ?? 0],
            'guests' => Store::read('buku-tamu'),
        ]);
    });

    Route::post('/tamu/hapus', function (Request $request) {
        Store::update('buku-tamu', fn(array $entries) => array_values(array_filter($entries, fn($entry) => $entry['name'] !== $request->input('name'))));

        return back()->with('done', 'Tamu dihapus.');
    });

    Route::post('/reset/{target}', function (string $target) {
        Store::update($target === 'tamu' ? 'buku-tamu' : 'statistik', fn() => []);

        return back()->with('done', $target === 'tamu' ? 'Daftar tamu dikosongkan.' : 'Statistik dikosongkan.');
    })->whereIn('target', ['tamu', 'statistik']);

    Route::get('/tamu.csv', function () {
        $rows = array_map(fn($entry) => '"' . str_replace('"', '""', $entry['name']) . '",' . $entry['at'], Store::read('buku-tamu'));

        return response("username,waktu\n" . implode("\n", $rows), 200, ['Content-Type' => 'text/csv', 'Content-Disposition' => 'attachment; filename="daftar-tamu.csv"']);
    });

    Route::post('/logout', function (Request $request) {
        $request->session()->invalidate();

        return redirect('/dashboard/login');
    });
});