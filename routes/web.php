<?php

use Illuminate\Support\Facades\Route;

Route::view('/', 'landing');

Route::get('/jelajah/{slug}', function (string $slug) {
    $song = config('songs')[$slug] ?? abort(404);

    return view('explore', compact('slug', 'song'));
})->name('explore');