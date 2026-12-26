<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>{{ $song['title'] }} - Map of Feelings</title>
    <link rel="icon" href="{{ asset('favicon.ico') }}">
    @fonts
    @vite(['resources/css/app.css', 'resources/js/explore.js'])
</head>

<body class="play">
    <canvas id="world" aria-label="{{ $song['place'] }}"></canvas>
    <header class="hud">
        <a href="{{ url('/') }}">Kembali</a>
        <button type="button" id="album-open">Album</button>
        <button type="button" id="play" hidden>Putar lagu</button>
    </header>
    <p id="hint" class="hud" role="status">Cari 3 nanas kenangan. Panah / WASD, atau tahan layar.</p>
    <dialog id="intro">
        <h1 class="song">{{ $song['place'] }}</h1>
        <p>{{ $song['title'] }} bersama {{ $song['artist'] }}</p>
        <p>{{ $song['intro'] }}</p>
        <form method="dialog"><button autofocus>Mulai jelajah</button></form>
    </dialog>
    <dialog id="album">
        <img src="{{ asset("assets/artwork/$slug.webp") }}" alt="Artwork {{ $song['title'] }}" width="640"
            height="640" loading="lazy">
        <p id="ending" hidden>{{ $song['ending'] }}</p>
        <form method="dialog"><button>Tutup</button></form>
    </dialog>
    <script type="application/json" id="level">{!! json_encode($song + [
        'audioUrl' => asset("assets/audio/{$song['audio']}.mp3"),
        'sprites' => asset('assets/sprites'),
        'hero' => 1 + array_search($song['artist'], array_values(array_unique(array_column(config('songs'), 'artist')))),
        'seed' => crc32($slug),
    ], JSON_HEX_TAG) !!}</script>
</body>

</html>
