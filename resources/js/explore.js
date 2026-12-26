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

const sprite = (name) =>
    Object.assign(new Image(), {
        src: `${level.sprites}/${name}.webp`,
        onload: () => render(),
    });
const left = sprite("dj-left"),
    right = sprite("dj-right"),
    pineapple = sprite("pineapple");
const music = Object.assign(new Audio(), {
    preload: "none",
    src: level.audioUrl,
    loop: true,
});
const keys = new Set();
let facing = right,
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

const props = {
    kaktus: (x, y) => {
        rect("#2f7d4f", x - 2, y - 18, 5, 18);
        rect("#2f7d4f", x - 7, y - 13, 5, 3);
        rect("#2f7d4f", x + 3, y - 10, 5, 3);
    },
    pinus: (x, y) => {
        rect("#5a3b28", x - 1, y - 6, 3, 6);
        [14, 10, 6].forEach((w, i) =>
            rect("#1f6b55", x - w / 2, y - 11 - i * 6, w, 6),
        );
    },
    pohon: (x, y) => {
        rect("#4a3426", x - 2, y - 14, 4, 14);
        rect("#1f5a46", x - 9, y - 24, 18, 12);
    },
    batu: (x, y) => {
        rect("#3b2a2a", x - 6, y - 7, 12, 7);
        rect("#5c4440", x - 4, y - 11, 7, 4);
    },
    bunga: (x, y) => {
        rect("#3f8f4a", x, y - 7, 1, 7);
        rect("#fff3d0", x - 2, y - 10, 5, 4);
        rect("#ff6f7d", x, y - 9, 1, 2);
    },
    bambu: (x, y) => {
        [-4, 1, 5].forEach((dx, i) => {
            rect("#2e8b46", x + dx, y - 26 + i * 4, 2, 26 - i * 4);
            rect("#a6e57f", x + dx - 2, y - 26 + i * 4, 6, 2);
        });
    },
    kelapa: (x, y) => {
        rect("#8a5a36", x - 1, y - 22, 3, 22);
        rect("#2f9e5b", x - 11, y - 25, 22, 4);
        rect("#2f9e5b", x - 6, y - 29, 12, 4);
    },
    lampu: (x, y) => {
        rect("#2a2540", x - 1, y - 24, 2, 24);
        rect("#ffd36b", x - 4, y - 29, 8, 6);
    },
};

function person(x, y) {
    const hue = level.seed % 360;
    rect("#2a1c24", x - 5, y - 27, 10, 8);
    rect("#e8b48a", x - 4, y - 23, 8, 7);
    rect(`hsl(${hue} 70% 55%)`, x - 6, y - 16, 12, 10);
    rect("#25213d", x - 4, y - 6, 3, 6);
    rect("#25213d", x + 1, y - 6, 3, 6);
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
            if (tile.decor && !tile.water)
                props[decor](Math.round(px), Math.round(py));
        }
        items.forEach((item) => {
            if (item.taken || item.x + item.y !== s) return;
            const [px, py] = screen(item.x, item.y);
            ctx.drawImage(
                pineapple,
                Math.round(px) - 7,
                Math.round(py) - 19,
                14,
                18,
            );
        });
        if (collected === 3 && artist.x + artist.y === s) {
            const [px, py] = screen(artist.x, artist.y);
            rect("rgb(255 246 200 / .4)", px - 4, py - 70, 8, 42);
            person(px, py);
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
            const center = facing === left ? 58 : 42;
            ctx.drawImage(
                facing,
                Math.round(px - center * 0.26),
                Math.round(py - 37),
                26,
                38,
            );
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
        document.querySelector("#found").hidden = false;
        playSong();
    }
}

function direction() {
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
    if (dx) facing = dx < 0 ? left : right;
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

render();
