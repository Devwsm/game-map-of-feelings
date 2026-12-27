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
    <style>
        .world-card {
            position: relative;
        }

        .world-card:not(.is-done):not(.is-hub) img {
            filter: grayscale(.85) brightness(.6);
        }

        .world-card.is-done {
            border: 3px solid transparent;
            background: linear-gradient(#201a44, #201a44) padding-box, conic-gradient(from var(--spin), var(--a), var(--b), var(--c), #fff6b0, var(--a)) border-box;
            box-shadow: 0 0 26px var(--a);
            animation: mof-spin 3s linear infinite, mof-float 2.6s ease-in-out infinite alternate;
        }

        .world-card.is-done img {
            object-fit: contain;
            animation: mof-shine 2.4s ease-in-out infinite alternate;
        }

        .mof-ribbon {
            position: absolute;
            top: -12px;
            right: -10px;
            z-index: 2;
            padding: 4px 10px;
            background: #ffd84d;
            color: #201634;
            font-weight: bold;
            transform: rotate(8deg);
            box-shadow: 0 3px 0 #7a4a10;
        }

        @property --spin {
            syntax: '<angle>';
            inherits: false;
            initial-value: 0deg;
        }

        @keyframes mof-spin {
            to {
                --spin: 360deg;
            }
        }

        @keyframes mof-float {
            to {
                translate: 0 -8px;
            }
        }

        @keyframes mof-shine {
            to {
                filter: brightness(1.18) drop-shadow(0 0 10px var(--a));
            }
        }

        @media (prefers-reduced-motion: reduce) {

            .world-card.is-done,
            .world-card.is-done img {
                animation: none;
            }
        }
    </style>
    <script type="application/json" id="song-colors">{!! json_encode(collect(config('songs'))->map(fn ($song) => $song['colors'] ?? []), JSON_HEX_TAG) !!}</script>
    <script>
        (() => {
            const colors = JSON.parse(document.getElementById('song-colors').textContent);
            let done = [];
            try {
                done = JSON.parse(localStorage.getItem('mof-progress')) || [];
            } catch {
                done = [];
            }
            document.querySelectorAll('.world-card').forEach((card) => {
                const slug = card.getAttribute('href').split('/').pop();
                if (slug === 'peta-mula') {
                    card.classList.add('is-hub');
                    return;
                }
                const ok = done.includes(slug),
                    badge = document.createElement('small');
                badge.textContent = ok ? '♫ Lagu terbuka' : '🔒 Belum selesai';
                badge.style.cssText = `display:block;margin-top:6px;color:${ok ? '#7dffa8' : '#a9a3c4'}`;
                if (ok) {
                    card.classList.add('is-done');
                    ['--a', '--b', '--c'].forEach((name, i) => card.style.setProperty(name, colors[slug]?.[i] ??
                        '#f4c56b'));
                    const picture = card.querySelector('img');
                    if (picture) picture.src = `{{ asset('assets/artwork') }}/${slug}.webp`;
                    card.append(Object.assign(document.createElement('span'), {
                        className: 'mof-ribbon',
                        textContent: '★ TERBUKA'
                    }));
                }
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
