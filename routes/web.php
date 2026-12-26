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