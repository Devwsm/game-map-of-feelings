<?php

use Illuminate\Support\Facades\Route;

Route::view('/', 'landing');

Route::get('/jelajah/{slug}', function (string $slug) {
    $title = config('songs')[$slug] ?? abort(404);

    return view('explore', compact('slug', 'title'));
})->name('explore');