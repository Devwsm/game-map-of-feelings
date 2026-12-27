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
    @vite(['resources/css/app.css'])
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
    @unless (app()->isProduction())
        <button type="button" id="reset-progress"
            style="position:fixed;right:16px;bottom:16px;padding:10px 14px;font:inherit;background:#c4455a;color:#fff;border:2px solid #fff;cursor:pointer">Reset
            progres (uji coba)</button>
    @endunless
    <script>
        (() => {
            let done = [];
            try {
                done = JSON.parse(localStorage.getItem('mof-progress')) || [];
            } catch {
                done = [];
            }
            document.querySelectorAll('.world-card').forEach((card) => {
                const slug = card.getAttribute('href').split('/').pop();
                if (slug === 'peta-mula') return;
                const ok = done.includes(slug),
                    badge = document.createElement('small');
                badge.textContent = ok ? '✔ Selesai' : '🔒 Belum selesai';
                badge.style.cssText = `display:block;margin-top:6px;color:${ok ? '#7dffa8' : '#a9a3c4'}`;
                if (ok) card.style.borderColor = '#f4c56b';
                card.append(badge);
            });
            document.getElementById('reset-progress')?.addEventListener('click', () => {
                if (!confirm('Hapus semua progres di perangkat ini?')) return;
                ['mof-progress', 'mof-mute'].forEach((key) => localStorage.removeItem(key));
                location.reload();
            });
        })();
    </script>
</body>

</html>
