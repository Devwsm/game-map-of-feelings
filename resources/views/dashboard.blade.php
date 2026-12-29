<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>Dashboard - Map of Feelings</title>
    <style>
        :root {
            --ink: #f7ecd6;
            --card: #221d4acc;
            --line: #ffffff1f;
            --gold: #f4c56b;
        }

        * {
            box-sizing: border-box;
            margin: 0;
        }

        body {
            min-height: 100vh;
            padding: 16px;
            font: 15px/1.5 system-ui, sans-serif;
            color: var(--ink);
            background: #120f2b;
            overflow-x: hidden;
        }

        body::before,
        body::after {
            content: '';
            position: fixed;
            z-index: -1;
            width: 60vmax;
            height: 60vmax;
            filter: blur(50px);
            opacity: .35;
            border-radius: 42% 58% 63% 37% / 45% 41% 59% 55%;
            animation: drift 18s ease-in-out infinite alternate;
        }

        body::before {
            top: -20vmax;
            left: -15vmax;
            background: conic-gradient(#e1306c, #833ab4, #2673f4, #e1306c);
        }

        body::after {
            right: -20vmax;
            bottom: -25vmax;
            background: conic-gradient(#f4a15b, #4db79d, #b99efd, #f4a15b);
            animation-delay: -9s;
        }

        @keyframes drift {
            to {
                rotate: 40deg;
                border-radius: 60% 40% 35% 65% / 55% 60% 40% 45%;
            }
        }

        @media (prefers-reduced-motion: reduce) {

            body::before,
            body::after {
                animation: none;
            }
        }

        main {
            max-width: 1200px;
            margin: auto;
            display: grid;
            gap: 16px;
            grid-template-columns: repeat(12, minmax(0, 1fr));
        }

        section,
        header {
            grid-column: 1 / -1;
            background: var(--card);
            border: 1px solid var(--line);
            border-radius: 22px 8px 22px 8px;
            padding: 18px;
        }

        header {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            align-items: center;
            justify-content: space-between;
        }

        h1 {
            font-size: 1.4rem;
        }

        h2 {
            font-size: 1rem;
            color: var(--gold);
            margin-bottom: 12px;
        }

        a,
        button,
        input {
            font: inherit;
            color: inherit;
        }

        a.tab,
        button {
            display: inline-block;
            padding: 8px 14px;
            border: 1px solid var(--line);
            border-radius: 999px;
            background: #ffffff0d;
            text-decoration: none;
            cursor: pointer;
        }

        a.on {
            background: var(--gold);
            color: #201634;
            font-weight: 700;
        }

        .danger {
            border-color: #ff6f7d;
            color: #ffb3ba;
        }

        input {
            width: 100%;
            padding: 12px 14px;
            margin-top: 10px;
            border-radius: 12px;
            border: 1px solid var(--line);
            background: #0d0b20;
        }

        .login {
            max-width: 380px;
            margin: 12vh auto;
            display: block;
        }

        .stats {
            grid-column: 1 / -1;
            display: grid;
            gap: 12px;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        }

        .stats div {
            background: var(--card);
            border: 1px solid var(--line);
            border-radius: 8px 22px;
            padding: 14px;
        }

        .stats b {
            display: block;
            font-size: 2rem;
            color: var(--gold);
        }

        .wide {
            grid-column: span 8;
        }

        .narrow {
            grid-column: span 4;
        }

        @media (max-width: 800px) {

            .wide,
            .narrow {
                grid-column: 1 / -1;
            }
        }

        .bars {
            display: flex;
            align-items: flex-end;
            gap: 4px;
            height: 160px;
        }

        .bars i {
            flex: 1;
            min-width: 0;
            min-height: 3px;
            border-radius: 8px 8px 2px 2px;
            background: linear-gradient(#e1306c, #833ab4);
        }

        .axis {
            display: flex;
            justify-content: space-between;
            opacity: .6;
            font-size: .75rem;
        }

        .meter {
            height: 10px;
            border-radius: 9px;
            background: #ffffff14;
            overflow: hidden;
            margin: 2px 0 10px;
        }

        .meter span {
            display: block;
            height: 100%;
            border-radius: 9px;
        }

        .donut {
            width: 150px;
            height: 150px;
            border-radius: 50%;
            margin: auto;
            background: conic-gradient(var(--gold) 0 var(--hp), #4db79d 0);
            mask: radial-gradient(transparent 45px, #000 46px);
        }

        .heat {
            display: grid;
            grid-template-columns: repeat(12, 1fr);
            gap: 4px;
        }

        .heat span {
            aspect-ratio: 1;
            display: grid;
            place-items: center;
            border-radius: 7px;
            font-size: .7rem;
            background: rgb(244 197 107 / var(--a));
        }

        .row {
            display: grid;
            grid-template-columns: 2fr repeat(5, 1fr);
            gap: 8px;
            padding: 9px 0;
            border-bottom: 1px solid var(--line);
            align-items: center;
        }

        .row> :first-child {
            border-left: 5px solid var(--c, transparent);
            padding-left: 8px;
        }

        .head {
            opacity: .6;
            font-size: .8rem;
        }

        @media (max-width: 620px) {
            .row {
                grid-template-columns: repeat(5, 1fr);
            }

            .row> :first-child {
                grid-column: 1 / -1;
            }

            .row span::before {
                content: attr(data-l);
                display: block;
                font-size: .65rem;
                opacity: .6;
            }

            .head {
                display: none;
            }
        }

        .guests {
            max-height: 340px;
            overflow: auto;
        }

        .guest {
            display: flex;
            gap: 10px;
            justify-content: space-between;
            align-items: center;
            padding: 6px 0;
            border-bottom: 1px solid var(--line);
            overflow-wrap: anywhere;
        }

        .actions {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin-top: 12px;
        }
    </style>
</head>

<body>
    @if ($login)
        <form method="post" action="/dashboard/login">
            @csrf
            <section class="login">
                <h1>Dashboard Map of Feelings</h1>
                <input type="email" name="email" placeholder="Email" value="{{ old('email') }}" required
                    autocomplete="username">
                <input type="password" name="password" placeholder="Password" required autocomplete="current-password">
                @error('login')
                    <p class="danger">{{ $message }}</p>
                @enderror
                <div class="actions"><button>Masuk</button></div>
            </section>
        </form>
    @else
        <main>
            <header>
                <h1>Halo, {{ config('dashboard.username') ?: 'Admin' }} 👋</h1>
                <nav>
                    @foreach ([7, 14, 30] as $option)
                        <a class="tab {{ $range === $option ? 'on' : '' }}"
                            href="/dashboard?hari={{ $option }}">{{ $option }} hari</a>
                    @endforeach
                </nav>
                <form method="post" action="/dashboard/logout">@csrf<button>Keluar</button></form>
                @if (session('done'))
                    <p style="width:100%">✔ {{ session('done') }}</p>
                @endif
            </header>

            <div class="stats">
                @foreach ($totals as $label => $value)
                    <div><b>{{ number_format($value, 0, ',', '.') }}</b>{{ $label }}</div>
                @endforeach
            </div>

            <section class="wide">
                <h2>Pengunjung per hari</h2>
                <div class="bars">
                    @foreach ($days as $date => $count)
                        <i style="height: {{ ($count / max(1, max($days))) * 100 }}%"
                            title="{{ $date }}: {{ $count }}"></i>
                    @endforeach
                </div>
                <div class="axis"><span>{{ array_key_first($days) }}</span><span>tertinggi
                        {{ max($days) }}</span><span>{{ array_key_last($days) }}</span></div>
            </section>

            <section class="narrow">
                <h2>Perangkat</h2>
                @php($people = max(1, array_sum($devices)))
                <div class="donut" style="--hp: {{ (($devices['hp'] ?? 0) / $people) * 100 }}%"></div>
                <p style="text-align:center">HP {{ $devices['hp'] ?? 0 }} · Desktop {{ $devices['desktop'] ?? 0 }}</p>
            </section>

            <section class="narrow">
                <h2>Perjalanan pengunjung</h2>
                @foreach ($funnel as $label => $value)
                    {{ $label }}: <b>{{ $value }}</b>
                    <div class="meter"><span
                            style="width: {{ ($value / max(1, max($funnel))) * 100 }}%; background: var(--gold)"></span>
                    </div>
                @endforeach
            </section>

            <section class="wide">
                <h2>Jam paling ramai (WIB)</h2>
                <div class="heat">
                    @for ($hour = 0; $hour < 24; $hour++)
                        <span
                            style="--a: {{ 0.06 + (($hours[$hour] ?? 0) / max(1, ...array_values($hours ?: [1]))) * 0.8 }}"
                            title="{{ $hours[$hour] ?? 0 }} kunjungan">{{ $hour }}</span>
                    @endfor
                </div>
            </section>

            <section>
                <h2>Analisis lagu</h2>
                <div class="row head">
                    <div>Lagu</div><span>Dibuka</span><span>Selesai</span><span>Diputar</span><span>Lagu
                        penuh</span><span>Dibagikan</span>
                </div>
                @foreach ($songs as $song)
                    <div class="row" style="--c: {{ $song['color'] }}">
                        <div>
                            {{ $song['title'] }}
                            <div class="meter" title="Tingkat selesai"><span
                                    style="width: {{ min(100, ($song['finish'] / max(1, $song['view'])) * 100) }}%; background: {{ $song['color'] }}"></span>
                            </div>
                        </div>
                        <span data-l="Dibuka">{{ $song['view'] }}</span><span
                            data-l="Selesai">{{ $song['finish'] }}</span><span
                            data-l="Diputar">{{ $song['play'] }}</span><span
                            data-l="Penuh">{{ $song['spotify'] }}</span><span
                            data-l="Bagikan">{{ $song['share'] }}</span>
                    </div>
                @endforeach
            </section>

            <section>
                <h2>Daftar tamu ({{ count($guests) }})</h2>
                <div class="guests">
                    @forelse ($guests as $guest)
                        <form class="guest" method="post" action="/dashboard/tamu/hapus">
                            @csrf
                            <input type="hidden" name="name" value="{{ $guest['name'] }}">
                            <span>{{ '@' . $guest['name'] }} <small>·
                                    {{ \Illuminate\Support\Carbon::parse($guest['at'])->timezone('Asia/Jakarta')->format('d/m/Y H:i') }}</small></span>
                            <button class="danger">Hapus</button>
                        </form>
                    @empty
                        <p>Belum ada tamu.</p>
                    @endforelse
                </div>
                <div class="actions">
                    <a class="tab" href="/dashboard/tamu.csv">Unduh CSV</a>
                    @foreach (['tamu' => 'Reset daftar tamu', 'statistik' => 'Reset statistik'] as $target => $label)
                        <form method="post" action="/dashboard/reset/{{ $target }}"
                            onsubmit="return confirm('{{ $label }}? Data tidak bisa dikembalikan.')">
                            @csrf<button class="danger">{{ $label }}</button></form>
                    @endforeach
                </div>
            </section>
        </main>
    @endif
</body>

</html>
