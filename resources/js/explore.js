const level = JSON.parse(document.querySelector("#level").textContent);
const canvas = document.querySelector("#world");
const hint = document.querySelector("#hint");
const playButton = document.querySelector("#play");
const ctx = canvas.getContext("2d");
const N = 28,
    W = 10,
    T = 5,
    SPEED = 5;
const [ground1, ground2, water, decor, sky] = level.theme;

// Acak berbasis seed: tiap lagu selalu punya peta yang sama.
let seed = level.seed;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

const tiles = [];
for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
        const edge = Math.hypot(x - 13.5, y - 13.5);
        const wave =
            Math.sin((x + (seed % 7)) * 0.55) +
            Math.cos((y + (seed % 11)) * 0.45);
        tiles.push(
            edge > 13.8
                ? null
                : {
                      water: Boolean(water) && wave < -0.8,
                      h: wave > 0.9 ? 6 : 0,
                      color: random() > 0.5 ? ground1 : ground2,
                      decor: random() < 0.09,
                  },
        );
    }
}
const tileAt = (x, y) => {
    const i = Math.round(x),
        j = Math.round(y);
    return i >= 0 && j >= 0 && i < N && j < N ? tiles[j * N + i] : null;
};

const player = { x: 13, y: 22 };
const items = [
    { x: 6, y: 15 },
    { x: 21, y: 13 },
    { x: 9, y: 7 },
];
const artist = { x: 18, y: 6 };

// Buka jalan antar titik supaya semuanya pasti bisa dicapai.
[player, ...items, artist].reduce((from, to) => {
    for (let t = 0; t <= 1; t += 0.02) {
        const tile = tileAt(
            from.x + (to.x - from.x) * t,
            from.y + (to.y - from.y) * t,
        );
        Object.assign(tile, { water: false, decor: false, h: 0 });
    }
    return to;
});

// Area sekitar artis dibuat lapang.
tiles.forEach((tile, i) => {
    if (
        tile &&
        Math.hypot((i % N) - artist.x, Math.floor(i / N) - artist.y) < 3
    )
        tile.decor = false;
});

const sprite = (name) =>
    Object.assign(new Image(), {
        src: `${level.sprites}/${name}.png`,
        onload: () => render(),
    });
const chars = sprite("chars"),
    props = sprite("props");
const PROPS = [
    "kaktus",
    "pinus",
    "pohon",
    "batu",
    "bunga",
    "bambu",
    "kelapa",
    "lampu",
    "nanas",
];
const music = Object.assign(new Audio(), {
    preload: "none",
    src: level.audioUrl,
    loop: true,
});
const intro = document.querySelector("#intro");
const album = document.querySelector("#album");
const keys = new Set();
let flip = false,
    walk = 0,
    collected = 0,
    met = false,
    pointer,
    frame,
    last;

const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

function face(color, shade, points) {
    ctx.beginPath();
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = `rgb(0 0 0 / ${shade})`;
    ctx.fill();
}

const prop = (name, x, y) =>
    ctx.drawImage(
        props,
        PROPS.indexOf(name) * 32,
        0,
        32,
        40,
        Math.round(x) - 16,
        Math.round(y) - 37,
        32,
        40,
    );

function person(row, x, y, step = 0, mirrored = false) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (mirrored) ctx.scale(-1, 1);
    ctx.drawImage(chars, step * 24, row * 32, 24, 32, -12, -30, 24, 32);
    ctx.restore();
}

function render() {
    // Kamera mengikuti karakter.
    const camX = canvas.width / 2 - (player.x - player.y) * W;
    const camY = canvas.height / 2 - (player.x + player.y) * T + 12;
    const screen = (x, y, h = 0) => [
        camX + (x - y) * W,
        camY + (x + y) * T - h,
    ];
    const playerDepth = Math.round(player.x) + Math.round(player.y);
    rect(sky, 0, 0, canvas.width, canvas.height);

    // Satu lintasan dari belakang ke depan, objek digambar sesuai kedalamannya.
    for (let s = 0; s <= 2 * N - 2; s++) {
        for (let x = 0; x < N; x++) {
            const y = s - x,
                tile = tileAt(x, y);
            if (!tile) continue;
            const [px, py] = screen(x, y, tile.water ? -3 : tile.h);
            if (
                px < -W ||
                px > canvas.width + W ||
                py < -40 ||
                py > canvas.height + 40
            )
                continue;
            const color = tile.water ? water : tile.color;
            const low = py + 14 + tile.h;
            face(color, 0.4, [
                [px - W, py],
                [px, py + T],
                [px, low + T],
                [px - W, low],
            ]);
            face(color, 0.6, [
                [px + W, py],
                [px, py + T],
                [px, low + T],
                [px + W, low],
            ]);
            face(color, 0, [
                [px, py - T],
                [px + W, py],
                [px, py + T],
                [px - W, py],
            ]);
            if (tile.water)
                rect(
                    "rgb(255 255 255 / .35)",
                    px - 4 + ((x * 3 + y) % 6),
                    py,
                    4,
                    1,
                );
            else {
                const k = (x * 7 + y * 13) % 9;
                rect("rgb(255 255 255 / .22)", px - 5 + k, py - 1, 2, 1);
                rect("rgb(0 0 0 / .18)", px + 3 - k, py + 1, 2, 1);
            }
            if (tile.decor && !tile.water) {
                // Objek yang menutupi karakter dibuat tembus pandang.
                const covers =
                    s > playerDepth &&
                    s - playerDepth < 9 &&
                    Math.abs(x - y - (player.x - player.y)) < 4;
                ctx.globalAlpha = covers ? 0.3 : 1;
                prop(decor, px, py);
                ctx.globalAlpha = 1;
            }
        }
        items.forEach((item) => {
            if (item.taken || item.x + item.y !== s) return;
            const [px, py] = screen(item.x, item.y);
            prop("nanas", px, py);
        });
        if (collected === 3 && artist.x + artist.y === s) {
            const [px, py] = screen(artist.x, artist.y);
            rect("rgb(255 246 200 / .35)", px - 4, py - 80, 8, 44);
            person(level.hero, px, py);
            ctx.fillStyle = "#fff";
            ctx.font = "8px monospace";
            ctx.textAlign = "center";
            ctx.fillText(level.artist, px, py - 31);
        }
        if (s === Math.min(playerDepth + 1, 2 * N - 2)) {
            const [px, py] = screen(
                player.x,
                player.y,
                tileAt(player.x, player.y).h,
            );
            person(0, px, py, Math.floor(walk * 3) % 2, flip);
        }
    }
}

function playSong() {
    music
        .play()
        .then(() => {
            playButton.textContent = "Jeda lagu";
        })
        .catch(() => {
            playButton.textContent = "Putar lagu";
        });
    playButton.hidden = false;
}

function collect() {
    const item = items.find(
        (i) => !i.taken && Math.hypot(player.x - i.x, player.y - i.y) < 0.8,
    );
    if (item) {
        item.taken = true;
        hint.textContent = level.story[collected++];
        if (collected === 3)
            hint.textContent += ` Sekarang temui ${level.artist} di cahaya.`;
    }
    if (
        !met &&
        collected === 3 &&
        Math.hypot(player.x - artist.x, player.y - artist.y) < 1.2
    ) {
        met = true;
        hint.textContent = `Kamu sampai. Dengarkan ${level.title}.`;
        document.querySelector("#ending").hidden = false;
        keys.clear();
        pointer = null;
        album.showModal();
        playSong();
    }
}

function direction() {
    if (intro.open || album.open) return null;
    let dx = 0,
        dy = 0;
    if (keys.has("arrowleft") || keys.has("a")) dx--;
    if (keys.has("arrowright") || keys.has("d")) dx++;
    if (keys.has("arrowup") || keys.has("w")) dy--;
    if (keys.has("arrowdown") || keys.has("s")) dy++;
    if (!dx && !dy && pointer) {
        dx = (pointer[0] - canvas.width / 2) / W;
        dy = (pointer[1] - canvas.height / 2 - 12) / T;
        if (Math.hypot(dx, dy) < 0.8) return null;
    }
    if (dx) flip = dx < 0;
    const u = dx + dy,
        v = dy - dx,
        length = Math.hypot(u, v);
    return length ? [u / length, v / length] : null;
}

const walkable = (x, y) => {
    const tile = tileAt(x, y);
    return tile && !tile.water && !tile.decor;
};

// Loop hanya berjalan selama ada input.
function step(time) {
    const move = direction();
    if (!move) {
        frame = null;
        return;
    }
    const distance = SPEED * Math.min((time - last) / 1000, 0.05);
    last = time;
    walk += distance;
    if (walkable(player.x + move[0] * distance, player.y))
        player.x += move[0] * distance;
    if (walkable(player.x, player.y + move[1] * distance))
        player.y += move[1] * distance;
    collect();
    render();
    frame = requestAnimationFrame(step);
}

function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
}

function point(event) {
    const box = canvas.getBoundingClientRect();
    pointer = [
        ((event.clientX - box.left) * canvas.width) / box.width,
        ((event.clientY - box.top) * canvas.height) / box.height,
    ];
}

const moves = [
    "arrowleft",
    "arrowright",
    "arrowup",
    "arrowdown",
    "w",
    "a",
    "s",
    "d",
];
addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (!moves.includes(key)) return;
    event.preventDefault();
    keys.add(key);
    wake();
});
addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
addEventListener("blur", () => {
    keys.clear();
    pointer = null;
});
canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    point(event);
    wake();
});
canvas.addEventListener("pointermove", (event) => {
    if (pointer) point(event);
});
["pointerup", "pointercancel"].forEach((type) =>
    canvas.addEventListener(type, () => {
        pointer = null;
    }),
);
playButton.addEventListener("click", () => {
    if (music.paused) return playSong();
    music.pause();
    playButton.textContent = "Putar lagu";
});

// Izin audio didapat dari tombol Mulai, supaya lagu bisa otomatis diputar di akhir.
intro.addEventListener("close", () => {
    music.muted = true;
    music
        .play()
        .then(() => {
            if (!met) music.pause();
            music.muted = false;
        })
        .catch(() => {
            music.muted = false;
        });
});
document.querySelector("#album-open").addEventListener("click", () => {
    keys.clear();
    album.showModal();
});

// Resolusi kanvas mengikuti layar dengan kelipatan bulat agar piksel tetap tajam.
function resize() {
    const scale = Math.max(
        2,
        Math.floor(Math.min(innerWidth, innerHeight) / 220),
    );
    canvas.width = Math.ceil(innerWidth / scale);
    canvas.height = Math.ceil(innerHeight / scale);
    ctx.imageSmoothingEnabled = false;
    render();
}
addEventListener("resize", resize);
resize();
intro.showModal();
