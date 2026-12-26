<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $song['title'] }} - Map of Feelings</title>
    <link rel="icon" href="{{ asset('favicon.ico') }}">
    @fonts
    @vite(['resources/css/app.css', 'resources/js/explore.js'])
</head>

<body>
    <header>
        <a href="{{ url('/') }}">Kembali ke peta</a>
        <span>{{ $song['place'] }}</span>
    </header>
    <h1 class="song">{{ $song['title'] }}</h1>
    <p>bersama {{ $song['artist'] }}</p>
    <canvas id="world" width="320" height="224" tabindex="0" aria-label="{{ $song['place'] }}"></canvas>
    <p id="hint" role="status">Cari 3 nanas kenangan. Pakai panah / WASD, atau tahan layar.</p>
    <button type="button" id="play" hidden>Putar lagu</button>
    <img id="found" src="{{ asset("assets/artwork/$slug.webp") }}" alt="Artwork {{ $song['title'] }}" width="640"
        height="640" loading="lazy" hidden>
    <script type="application/json" id="level">{!! json_encode($song + [
        'audioUrl' => asset("assets/audio/{$song['audio']}.mp3"),
        'sprites' => asset('assets/char'),
        'seed' => crc32($slug),
    ], JSON_HEX_TAG) !!}</script>
</body>

</html>
