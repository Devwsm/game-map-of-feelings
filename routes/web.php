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
Route::get('/buku-tamu', function () {
    $file = storage_path('app/buku-tamu.json');

    return response()->json(is_file($file) ? (json_decode(file_get_contents($file), true) ?: []) : []);
});

Route::post('/buku-tamu', function (Illuminate\Http\Request $request) {
    $data = $request->validate(['name' => ['required', 'string', 'max:24', 'regex:/^[\pL\pN ._-]+$/u']]);
    $handle = fopen(storage_path('app/buku-tamu.json'), 'c+');
    flock($handle, LOCK_EX); // cegah dua pengunjung saling menimpa
    $entries = json_decode(stream_get_contents($handle), true) ?: [];
    array_unshift($entries, ['name' => trim($data['name']), 'at' => now()->toIso8601String()]);
    $entries = array_slice($entries, 0, 200);
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode($entries, JSON_UNESCAPED_UNICODE));
    flock($handle, LOCK_UN);
    fclose($handle);

    return response()->json($entries, 201);
})->middleware('throttle:5,1');