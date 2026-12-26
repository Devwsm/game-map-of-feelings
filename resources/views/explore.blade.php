<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }} - Map of Feelings</title>
    <link rel="icon" href="{{ asset('favicon.ico') }}">
    @fonts
    @vite(['resources/css/app.css', 'resources/js/explore.js'])
</head>

<body>
    <header>
        <a href="{{ url('/') }}">Kembali ke peta</a>
        <span>{{ $title }}</span>
    </header>
    <canvas id="world" width="256" height="208" tabindex="0" aria-label="Pulau {{ $title }}"
        data-map="{{ asset("assets/map/$slug.json") }}"></canvas>
    <p id="hint" role="status">Jalan ke cahaya. Pakai tombol panah / WASD, atau tahan layar ke arah tujuan.</p>
    <img id="found" src="{{ asset("assets/artwork/$slug.webp") }}" alt="Artwork {{ $title }}" width="640"
        height="640" loading="lazy" hidden>
</body>

</html>
