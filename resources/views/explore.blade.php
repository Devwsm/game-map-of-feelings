<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#17132f">
    <title>{{ $song['title'] ?? 'Kepulauan Mula' }} — Map of Feelings</title>
    <meta name="description" content="Jelajahi dunia 3D pixel Map of Feelings.">
    <link rel="icon" href="{{ asset('favicon.ico') }}">
    @fonts
    @vite(['resources/css/app.css', 'resources/js/explore.js'])
</head>

<body class="game-page">
    <main id="game-shell">
        <canvas id="world" aria-label="Dunia 3D pixel Map of Feelings"></canvas>

        <header class="game-topbar">
            <a class="hud-button" href="{{ route('home') }}">← Keluar</a>
            <div class="game-brand">MAP <span>OF</span> FEELINGS</div>
            <button class="hud-button" id="map-button" type="button">Peta dunia</button>
        </header>

        <section class="quest-hud" aria-live="polite">
            <p class="eyebrow" id="world-emotion">PETA MULA</p>
            <h1 id="world-title">Kepulauan Mula</h1>
            <p id="world-mission">Jelajahi pulau dan temukan penanda arah.</p>
            <div class="quest-progress"><span id="quest-progress-bar"></span></div>
            <p class="quest-count" id="quest-count">0 / 3 penanda</p>
        </section>

        <div class="interaction-hint" id="interaction-hint">Jelajahi dunia. Dekati objek untuk berinteraksi.</div>

        <div class="desktop-controls" id="desktop-controls">
            <span>WASD / ↑ ← ↓ → <small>Bergerak</small></span>
            <span>E / SPACE <small>Interaksi</small></span>
            <span>KLIK KANAN + GESER <small>Kamera</small></span>
        </div>

        <div class="mobile-controls" id="mobile-controls">
            <div class="joystick" id="joystick" aria-label="Joystick virtual">
                <div class="joystick-knob" id="joystick-knob"></div>
            </div>
            <button id="action-button" class="action-button" type="button">AKSI</button>
        </div>

        <div class="portrait-notice" id="portrait-notice">
            <span class="rotate-icon">▱</span>
            <strong>Putar perangkatmu</strong>
            <small>Pengalaman terbaik dimainkan dalam posisi landscape.</small>
        </div>

        <section class="story-panel" id="story-panel" hidden>
            <p class="eyebrow" id="story-kicker">SEBUAH CERITA</p>
            <h2 id="story-title">Selamat datang</h2>
            <p id="story-text"></p>
            <button id="story-close" class="panel-button" type="button">Lanjutkan</button>
        </section>

        <section class="map-panel" id="map-panel" hidden>
            <div class="panel-head">
                <div>
                    <p class="eyebrow">THE EMOTIONAL ATLAS</p>
                    <h2>Peta Perasaan</h2>
                </div><button id="map-close" class="close-button" type="button" aria-label="Tutup">×</button>
            </div>
            <p class="map-description">Pilih pulau untuk mengunjungi ceritanya. Perjalananmu tersimpan di perangkat ini.
            </p>
            <div id="map-list" class="map-list"></div>
            <div class="bonus-lock" id="bonus-lock">Dunia rahasia terbuka setelah seluruh pulau utama selesai.</div>
        </section>

        <section class="complete-panel" id="complete-panel" hidden>
            <p class="eyebrow">WORLD COMPLETED</p>
            <h2 id="complete-title">Satu cerita tersimpan.</h2>
            <img id="complete-art" alt="Artwork album" width="160" height="160" hidden>
            <p id="complete-text"></p>
            <div class="complete-actions">
                <button id="replay-button" class="panel-button secondary" type="button">Jelajahi lagi</button>
                <button id="return-hub-button" class="panel-button" type="button">Kembali ke kepulauan</button>
                <button id="next-world-button" class="panel-button" type="button">Lanjut ke dunia berikutnya →</button>
            </div>
        </section>

        <div class="loading-screen" id="loading-screen">
            <img src="{{ asset('assets/logo/logo-map-of-feelings.svg') }}" alt="Map of Feelings">
            <span>MENYIAPKAN DUNIA...</span>
        </div>
    </main>

    <script type="application/json" id="game-data">{!! json_encode([
        'currentSlug' => $currentSlug,
        'songs' => $songs,
        'bonus' => $bonus,
        'assets' => [
            'artwork' => asset('assets/artwork'),
            'island' => asset('assets/island'),
        ],
        'hubUrl' => route('explore.hub'),
    ], JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT) !!}</script>
</body>

</html>
