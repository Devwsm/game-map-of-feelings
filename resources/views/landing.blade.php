<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Map of Feelings: Jelajah Pulau</title>
    <meta name="description" content="Mini game 3D pixel dari album Map of Feelings, Whisnu Santika.">
    <link rel="icon" href="{{ asset('favicon.ico') }}">
    @fonts
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>

<body>
    <header>
        <img src="{{ asset('assets/logo/Whisnu Santika MOF.svg') }}" alt="Whisnu Santika" class="artist">
        <button type="button" id="sound" aria-pressed="false"
            data-src="{{ asset('assets/audio/landing.mp3') }}">Nyalakan musik</button>
    </header>
    <main>
        <h1><img src="{{ asset('assets/logo/logo-map-of-feelings.svg') }}" alt="Map of Feelings"></h1>
        <p>Sepuluh lagu, sepuluh pulau. Pilih satu dan lihat tanahnya.</p>
        <ul class="sea">
            @foreach (config('songs') as $slug => $song)
                @php($title = $song['title'])
                <li>
                    <button type="button" class="isle" data-title="{{ $title }}"
                        data-url="{{ route('explore', $slug) }}" data-art="{{ asset("assets/artwork/$slug.webp") }}">
                        <img src="{{ asset("assets/island/$slug.webp") }}" alt="" width="320" height="220">
                        <span>{{ $title }}</span>
                    </button>
                </li>
            @endforeach
        </ul>
    </main>
    <dialog id="card">
        <img alt="" width="640" height="640">
        <h2></h2>
        <a class="explore">Jelajahi pulau ini</a>
        <form method="dialog"><button>Kembali ke peta</button></form>
    </dialog>
    <footer><a href="https://mapoffeelings.com">Temukan lagu untuk perasaanmu</a></footer>
</body>

</html>
