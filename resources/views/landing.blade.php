<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#17132f">
    <title>Map of Feelings — A World to Feel</title>
    <meta name="description" content="Jelajahi dunia pixel dari sepuluh cerita di album Map of Feelings, Whisnu Santika.">
    <link rel="icon" href="{{ asset('favicon.ico') }}">
    @fonts
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>

<body class="landing">
    <header class="landing-header">
        <img src="{{ asset('assets/logo/Whisnu Santika MOF.svg') }}" alt="Whisnu Santika" class="artist-logo">
        <a class="text-link" href="https://mapoffeelings.com" target="_blank" rel="noreferrer">Map of Feelings ↗</a>
    </header>

    <main class="landing-main">
        <p class="eyebrow">WHISNU SANTIKA PRESENTS</p>
        <h1><img src="{{ asset('assets/logo/logo-map-of-feelings.svg') }}" alt="Map of Feelings"></h1>
        <p class="hero-copy">Satu album. Sepuluh cerita. Sebuah dunia yang menunggu untuk kamu jelajahi.</p>
        <a class="primary-cta" href="{{ route('explore.hub') }}">Masuk ke dunia pixel <span>↗</span></a>

        <section class="world-preview" aria-label="Dunia dalam Map of Feelings">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">THE EMOTIONAL ATLAS</p>
                    <h2>Sepuluh rasa, sepuluh dunia.</h2>
                </div>
                <span class="world-count">10 WORLDS + 1 HUB</span>
            </div>
            <div class="world-grid">
                @foreach (config('songs') as $slug => $song)
                    <a class="world-card" href="{{ route('explore', $slug) }}">
                        @if (file_exists(public_path("assets/island/$slug.webp")))
                            <img src="{{ asset("assets/island/$slug.webp") }}" alt="" loading="lazy">
                        @else
                            <div class="world-placeholder" style="--world-color: {{ $song['palette']['ground'] }}">
                            </div>
                        @endif
                        <span class="world-number">{{ str_pad((string) $song['order'], 2, '0', STR_PAD_LEFT) }}</span>
                        <strong>{{ $song['title'] }}</strong>
                        <small>{{ $song['artist'] }}</small>
                    </a>
                @endforeach
            </div>
        </section>
    </main>
    <footer class="landing-footer">
        <span>MAP OF FEELINGS · FROM WHISNU'S STORY TO EVERYONE'S STORY</span>
        <span>© WSM</span>
    </footer>
</body>

</html>
