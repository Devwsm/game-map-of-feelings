<?php

use Illuminate\Support\Facades\Route;

Route::view('/', 'landing')->name('home');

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

// Buku tamu Kota Dermaga: disimpan di file karena project tidak memakai database.
// Satu username IG hanya sekali, dan satu sesi hanya boleh menulis sekali.
Route::get('/buku-tamu', function () {
    $file = storage_path('app/buku-tamu.json');

    return response()->json([
        'entries' => is_file($file) ? (json_decode(file_get_contents($file), true) ?: []) : [],
        'mine' => session('buku_tamu'),
    ]);
});

Route::post('/buku-tamu', function (Illuminate\Http\Request $request) {
    $request->merge(['name' => strtolower(ltrim(trim((string) $request->input('name')), '@'))]);
    $name = $request->validate(
        ['name' => ['required', 'string', 'max:30', 'regex:/^[a-z0-9._]+$/']],
        ['name.*' => 'Username IG hanya huruf, angka, titik, dan garis bawah.'],
    )['name'];
    abort_if(session()->has('buku_tamu'), 409, 'Kamu sudah menulis di buku tamu.');

    $handle = fopen(storage_path('app/buku-tamu.json'), 'c+');
    flock($handle, LOCK_EX); // cegah dua pengunjung saling menimpa
    $entries = json_decode(stream_get_contents($handle), true) ?: [];
    $taken = in_array($name, array_map(fn($entry) => strtolower($entry['name']), $entries), true);
    if (! $taken) {
        array_unshift($entries, ['name' => $name, 'at' => now()->toIso8601String()]);
        ftruncate($handle, 0);
        rewind($handle);
        fwrite($handle, json_encode($entries, JSON_UNESCAPED_UNICODE));
    }
    flock($handle, LOCK_UN);
    fclose($handle);
    abort_if($taken, 409, 'Username itu sudah tercatat.');
    session(['buku_tamu' => $name]);

    return response()->json(['entries' => $entries, 'mine' => $name], 201);
})->middleware('throttle:5,1');