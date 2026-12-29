const $ = (id) => document.getElementById(id);
const data = JSON.parse($("game-data").textContent);
const all = { ...data.songs, ...data.bonus };
const slug = data.currentSlug === "peta-mula" ? null : data.currentSlug;
const portals = Object.keys(data.songs)
    .filter((k) => k !== "peta-mula")
    .sort((a, b) => data.songs[a].order - data.songs[b].order);
const KEY = "mof-progress";
let done = [];
try {
    done = JSON.parse(localStorage.getItem(KEY)) || [];
} catch {
    done = [];
}
const fragments = portals.filter((k) => done.includes(k)).length;
const complete = fragments === portals.length;
const festival =
    !slug &&
    complete &&
    new URLSearchParams(location.search).get("peta") === "festival";
const world = slug
    ? all[slug]
    : {
          place: "Peta Mula",
          emotion: "PETA MULA",
          mission: "Masuki portal dan kumpulkan Fragmen Rasa",
          story: "Pulau di atas lautan awan. Sembilan gerbang menunggu, dan mercusuar di tengah menyala tiap kamu membawa pulang satu fragmen.",
          palette: {
              sky: "#9db4d6",
              ground: "#7d8f86",
              accent: "#f4c56b",
              light: "#fff0c4",
          },
      };
const { sky, ground, accent, light } = world.palette;

const view = $("world");
const ctx = view.getContext("2d");
view.style.imageRendering = "pixelated";
view.style.touchAction = "none";
const T = 16;
const hero = Object.assign(new Image(), {
    src: `${data.assets.island.replace("island", "sprites")}/whisnu.png`,
});
let W,
    H,
    map,
    things,
    glows,
    boxes,
    seed = 7;
const rnd = (n = 1) => ((seed = (seed * 48271) % 2147483647) / 2147483647) * n;
const paint = (g, color, x, y, w, h) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const make = (w, h, draw) => {
    const c = Object.assign(document.createElement("canvas"), {
        width: w,
        height: h,
    });
    draw(c.getContext("2d"));
    return c;
};
// Ubin: [warna dasar, warna detail, bisa dilewati].
const TILE = {
    ".": ["#5f9e3f", "#86c04e", true],
    p: ["#e8cd8b", "#c9a564", true],
    b: ["#a8693a", "#6e4024", true],
    f: ["#8a5536", "#6b3f29", true],
    s: ["#e8b765", "#f6d08a", true],
    r: ["#77727f", "#9a95a3", true],
    d: ["#2a1f45", "#3b2d60", true],
    c: ["#7a5a48", "#c9a07a", false],
    i: ["#bfe3ee", "#ffffff", true],
    w: ["#2bb3c4", "#8fe6e0", false],
    l: ["#f0602c", "#ffb04a", false],
    v: ["#2b2f45", "#3a4060", false],
    "#": ["#3a3550", "#5b5478", false],
};
function grid(w, h, fill) {
    W = w;
    H = h;
    map = Array.from({ length: h }, () => Array(w).fill(fill));
    things = [];
    glows = [];
    boxes = [];
}
function area(x, y, w, h, tile) {
    for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++) if (map[j]?.[i]) map[j][i] = tile;
}
function round(cx, cy, r, tile) {
    for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++)
            if (Math.hypot(i - cx, (j - cy) * 1.2) < r + rnd(0.8))
                map[j][i] = tile;
}
// Jalan berkelok bertepi tak beraturan, mengikuti titik-titik.
function brush(points, r, tile) {
    points.slice(1).forEach(([x2, y2], i) => {
        const [x1, y1] = points[i],
            len = Math.hypot(x2 - x1, y2 - y1);
        for (let d = 0; d <= len; d += 0.5) {
            const t = d / len,
                bend = Math.sin(t * Math.PI) * Math.sin(t * 9 + i) * 1.6;
            const cx = x1 + (x2 - x1) * t - ((y2 - y1) / len) * bend,
                cy = y1 + (y2 - y1) * t + ((x2 - x1) / len) * bend;
            const size = r + rnd(0.7);
            for (let y = Math.floor(cy - size); y <= cy + size; y++)
                for (let x = Math.floor(cx - size); x <= cx + size; x++)
                    if (map[y]?.[x] && Math.hypot(x - cx, y - cy) <= size)
                        map[y][x] = tile;
        }
    });
}
let drops = [],
    sink = 0,
    loot = [],
    exitAt = null,
    audio = null,
    muted = false,
    lastSound = {};
try {
    muted = localStorage.getItem("mof-mute") === "1";
} catch {
    /* suara tetap aktif */
}
// [frekuensi awal, akhir, durasi, volume, bentuk gelombang atau 'noise', jeda]
const SFX = {
    step: [[700, 300, 0.05, 0.12, "noise"]],
    wood: [
        [190, 90, 0.07, 0.14, "triangle"],
        [1200, 500, 0.03, 0.06, "noise"],
    ],
    grass: [[3200, 1800, 0.07, 0.07, "noise"]],
    bump: [[130, 45, 0.14, 0.3, "square"]],
    jump: [[220, 620, 0.18, 0.12, "square"]],
    land: [[150, 60, 0.1, 0.22, "triangle"]],
    splash: [
        [1600, 250, 0.45, 0.35, "noise"],
        [500, 150, 0.2, 0.15, "sine", 0.05],
    ],
    sinking: [
        [300, 90, 0.18, 0.15, "sine", 0.25],
        [240, 70, 0.18, 0.13, "sine", 0.45],
        [200, 60, 0.2, 0.1, "sine", 0.62],
    ],
    fall: [[900, 80, 0.75, 0.14, "square"]],
    sizzle: [[5000, 2500, 0.6, 0.18, "noise"]],
    crack: [[900, 120, 0.12, 0.12, "noise"]],
    water: [
        [700, 350, 0.9, 0.05, "noise"],
        [520, 780, 0.12, 0.04, "sine", 0.3],
        [640, 900, 0.1, 0.03, "sine", 0.55],
    ],
    wind: [[500, 900, 1.6, 0.04, "noise"]],
    bird: [
        [2400, 3300, 0.09, 0.04, "sine"],
        [2900, 2200, 0.1, 0.035, "sine", 0.13],
        [3100, 3600, 0.07, 0.03, "sine", 0.28],
    ],
    cricket: [
        [4300, 4300, 0.05, 0.02, "triangle"],
        [4300, 4300, 0.05, 0.02, "triangle", 0.09],
        [4300, 4300, 0.05, 0.02, "triangle", 0.18],
    ],
    chime: [
        [1568, 1568, 0.9, 0.035, "sine"],
        [2093, 2093, 0.8, 0.025, "sine", 0.18],
    ],
    fire: [
        [2600, 900, 0.03, 0.07, "noise"],
        [1800, 700, 0.02, 0.06, "noise", 0.14],
        [3000, 1200, 0.02, 0.05, "noise", 0.31],
    ],
    paper: [
        [5200, 2000, 0.16, 0.08, "noise"],
        [3800, 1600, 0.12, 0.06, "noise", 0.1],
    ],
    tap: [[900, 600, 0.05, 0.09, "sine"]],
    pop: [
        [1800, 300, 0.25, 0.09, "noise"],
        [900, 1800, 0.18, 0.04, "sine", 0.08],
    ],
    pickup: [
        [660, 660, 0.09, 0.12, "square"],
        [880, 880, 0.09, 0.12, "square", 0.08],
        [1320, 1320, 0.16, 0.12, "square", 0.16],
    ],
    portal: [[120, 900, 0.8, 0.14, "sawtooth"]],
    win: [
        [523, 523, 0.15, 0.14, "square"],
        [659, 659, 0.15, 0.14, "square", 0.14],
        [784, 784, 0.15, 0.14, "square", 0.28],
        [1046, 1046, 0.4, 0.14, "square", 0.42],
    ],
};
function sfx(name, gap = 0) {
    if (
        !audio ||
        muted ||
        (gap && audio.currentTime - (lastSound[name] ?? -9) < gap)
    )
        return;
    lastSound[name] = audio.currentTime;
    SFX[name].forEach(([from, to, dur, vol, type, wait = 0]) => {
        const at = audio.currentTime + wait,
            gain = audio.createGain();
        gain.gain.setValueAtTime(vol, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
        let source, pitch;
        if (type === "noise") {
            const buffer = audio.createBuffer(
                1,
                Math.ceil(audio.sampleRate * dur),
                audio.sampleRate,
            );
            buffer.getChannelData(0).forEach((_, i, data) => {
                data[i] = Math.random() * 2 - 1;
            });
            source = audio.createBufferSource();
            source.buffer = buffer;
            const filter = audio.createBiquadFilter();
            pitch = filter.frequency;
            source.connect(filter).connect(gain);
        } else {
            source = audio.createOscillator();
            source.type = type;
            pitch = source.frequency;
            source.connect(gain);
        }
        pitch.setValueAtTime(from, at);
        pitch.exponentialRampToValueAtTime(to, at + dur);
        gain.connect(audio.destination);
        source.start(at);
        source.stop(at + dur);
    });
}
function splash(x, y, n = 18, color = "#e6fbff") {
    for (let i = 0; i < n; i++)
        drops.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 80,
            vy: -30 - Math.random() * 80,
            life: 0.7,
            color,
        });
}
function drown(text, kind = "splash") {
    if (sink) return;
    sink = 0.9;
    splash(
        player.x,
        player.y,
        34,
        { splash: "#e6fbff", lava: "#ffb04a", fall: "#8a93b8" }[kind],
    );
    if (kind === "lava") {
        sfx("sizzle");
        sfx("sinking");
    } else if (kind === "splash") {
        sfx("splash");
        sfx("sinking");
    } else sfx("fall");
    say(text);
}
function mosaic(colors, extra) {
    return make(W * T, H * T, (g) => {
        const on = (x, y) =>
            "pb".includes(
                map[Math.floor(y / T)]?.[Math.floor(x / T)]?.slice(-1) ?? "-",
            );
        const dot = (x, y, color, a = 3, b = 3) => {
            if (on(x, y) && on(x + a, y + b)) paint(g, color, x, y, a, b);
        };
        for (let y = 0; y < H; y++)
            for (let x = 0; x < W; x++) {
                if (!on(x * T, y * T)) continue;
                const wood = map[y][x].endsWith("b");
                if (wood)
                    paint(
                        g,
                        [
                            "rgb(255 220 160 / .22)",
                            "rgb(60 20 10 / .2)",
                            "rgb(255 255 255 / .06)",
                        ][(x * 5 + Math.floor((y + x * 3) / 3)) % 3],
                        x * T,
                        y * T,
                        T - 1,
                        T,
                    );
                for (let i = 0; i < 2; i++)
                    dot(
                        x * T + rnd(12),
                        y * T + rnd(12),
                        ["rgb(255 255 255 / .3)", "rgb(90 50 40 / .2)"][i],
                        2 + rnd(4),
                        2 + rnd(3),
                    );
            }
        // pusaran, cincin, dan gelombang berwarna
        for (let n = 0; n < (W * H) / 45; n++) {
            const x = rnd(W * T),
                y = rnd(H * T),
                color = colors[n % colors.length] + "b0",
                size = 10 + rnd(22),
                shape = n % 4;
            for (let i = 0; i < 40; i++) {
                if (shape === 0)
                    dot(
                        x + (Math.cos(i * 0.45) * i * size) / 40,
                        y + (Math.sin(i * 0.45) * i * size) / 55,
                        color,
                    );
                else if (shape === 1)
                    dot(
                        x + Math.cos(i * 0.157) * size,
                        y + Math.sin(i * 0.157) * size * 0.55,
                        color,
                        2,
                        2,
                    );
                else if (shape === 2)
                    dot(x + i * 2.4 - 48, y + Math.sin(i * 0.5) * 7, color);
                else if (i < 7)
                    dot(x + (i % 3) * 6 - i, y + i * 3, color, 9 - i, 3);
            }
        }
        extra?.(g, dot);
    });
}
// Benda berdiri digambar sekali, lalu diurutkan menurut posisi y bersama karakter. "#" menandai penghalang.
function add(img, x, y, solid = true) {
    const thing = { img, x: x * T + 8, y: y * T + 14 };
    things.push(thing);
    if (solid)
        (img.box ?? [[0, 10, 7]]).forEach(([dx, w, h]) =>
            boxes.push([
                thing.x + dx - w / 2,
                thing.y - h,
                thing.x + dx + w / 2,
                thing.y,
            ]),
        );
    return thing;
}
const blocked = (x, y) =>
    boxes.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
const boxed = (img, ...box) => Object.assign(img, { box });
// Gambar kecil dari pola teks: tiap huruf satu warna.
const pix = (rows, colors, z = 2) =>
    make(rows[0].length * z, rows.length * z, (g) =>
        rows.forEach((row, j) =>
            [...row].forEach((c, i) => {
                if (colors[c]) paint(g, colors[c], i * z, j * z, z, z);
            }),
        ),
    );
const tree = (colors) =>
    boxed(
        make(48, 56, (g) => {
            paint(g, "#4a2c22", 21, 34, 7, 20);
            paint(g, "#70452f", 23, 34, 2, 20);
            for (let i = 0; i < 260; i++) {
                const a = rnd(6.28),
                    r = Math.sqrt(rnd()) * 21,
                    x = 24 + Math.cos(a) * r,
                    y = 22 + Math.sin(a) * r * 0.8;
                paint(
                    g,
                    colors[y < 16 && x < 28 ? 2 : y > 28 ? 0 : 1],
                    x - 2,
                    y - 2,
                    4 + rnd(2),
                    3,
                );
            }
        }),
        [0, 9, 8],
    );
const swaying = (img) => Object.assign(img, { sway: true });
const house = (roof) =>
    make(80, 72, (g) => {
        paint(g, "#5a3626", 8, 32, 64, 38);
        paint(g, "#3a2018", 8, 32, 64, 4);
        for (let x = 8; x < 72; x += 15) paint(g, "#7a4a30", x, 36, 3, 34);
        paint(g, "#2a1610", 33, 48, 14, 22);
        paint(g, "#ffcf6a", 15, 46, 11, 11);
        paint(g, "#ffcf6a", 56, 46, 11, 11);
        paint(g, "#5a3626", 20, 46, 1, 11);
        paint(g, "#5a3626", 61, 46, 1, 11);
        paint(g, "#3b2430", 2, 30, 76, 9);
        for (let y = 0; y < 26; y++)
            paint(g, "#3b2430", 26 - y, 4 + y, 28 + y * 2, 1);
        for (let y = 0; y < 7; y++)
            for (let x = 0; x < 13; x++) {
                const w = (52 + y * 4) / 13,
                    left = 14 - y * 2 + x * w;
                paint(g, roof, left, 4 + y * 5, w - 1, 4);
                paint(g, "rgb(255 255 255 / .22)", left, 4 + y * 5, w - 1, 1);
            }
    });
const lamp = make(16, 32, (g) => {
    paint(g, "#2c2036", 7, 10, 2, 21);
    paint(g, "#2c2036", 3, 2, 10, 10);
    paint(g, "#ffcf6a", 5, 4, 6, 6);
    paint(g, "#fff3c0", 7, 5, 2, 4);
});
const rock = make(18, 14, (g) => {
    paint(g, "#6d6474", 2, 5, 14, 8);
    paint(g, "#948a9c", 4, 2, 9, 5);
    paint(g, "#c3bbc9", 6, 3, 4, 2);
});
const bush = make(18, 16, (g) => {
    paint(g, "#2f6b3a", 1, 6, 16, 9);
    paint(g, "#4f9a45", 3, 3, 11, 8);
    ["#ffd84d", "#ff8fb0", "#fff"].forEach((c, i) =>
        paint(g, c, 4 + i * 4, 5 + (i % 2) * 4, 2, 2),
    );
});
const shelf = make(16, 30, (g) => {
    paint(g, "#4a2a1a", 0, 2, 16, 28);
    for (let y = 5; y < 27; y += 8)
        for (let x = 1; x < 14; x += 3)
            paint(
                g,
                ["#b0453f", "#3f7a63", "#d0a23c", "#5a5fa0"][(x + y) % 4],
                x,
                y,
                2,
                6,
            );
});
const colorsOf = (key) => all[key]?.colors ?? [accent, ground, sky];
const rgb = (hex) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");
// Portal memakai tiga warna artwork: tiang, ambang, dan pusaran bertingkat.
const gate = ([a, b, c]) =>
    boxed(
        make(40, 48, (g) => {
            paint(g, "#2d2942", 2, 8, 8, 39);
            paint(g, "#2d2942", 30, 8, 8, 39);
            paint(g, "#2d2942", 0, 1, 40, 11);
            paint(g, a, 2, 3, 36, 6);
            paint(g, b, 14, 3, 12, 6);
            paint(g, c, 18, 0, 4, 12);
            [a, b, c, "#fff"].forEach((color, i) =>
                paint(g, color, 10 + i * 3, 13 + i * 4, 20 - i * 6, 34 - i * 4),
            );
            for (let y = 12; y < 46; y += 7) {
                paint(g, a, 4, y, 4, 3);
                paint(g, b, 32, y + 3, 4, 3);
            }
        }),
        [-14, 8, 8],
        [14, 8, 8],
    );
const gem = (color) =>
    make(12, 18, (g) => {
        paint(g, color, 3, 1, 6, 16);
        paint(g, color, 1, 5, 10, 8);
        paint(g, "#fff", 4, 4, 2, 6);
    });
const trees = {
    sakura: ["#8e2f63", "#d0487f", "#f282a8"],
    autumn: ["#8f2f1f", "#d9562b", "#f7a23b"],
    dead: ["#1c2a24", "#2c4034", "#46604a"],
};
const scatter = (n, img, tiles = ".", solid = true) => {
    for (let i = 0, ok = 0; i < n * 8 && ok < n; i++) {
        const x = Math.floor(rnd(W)),
            y = Math.floor(rnd(H));
        if (tiles.includes(map[y][x])) {
            add(img(), x, y, solid);
            ok++;
        }
    }
};
const forest = (n, kind) => {
    const set = [0, 1, 2].map(() =>
        Object.assign(tree(trees[kind]), { sway: true }),
    );
    scatter(n, () => set[Math.floor(rnd(3))]);
};

const player = { x: 0, y: 0, left: false, walk: 0 };
const spawn = { x: 0, y: 0 };
const start = (x, y) => Object.assign(spawn, { x: x * T + 8, y: y * T + 8 });
const near = (x, y, r = 1) =>
    Math.hypot(player.x - (x * T + 8), player.y - (y * T + 8)) < r * T;
const under = () => map[Math.floor(player.y / T)]?.[Math.floor(player.x / T)];
const say = (text) => {
    $("interaction-hint").textContent = text;
};
let count = 0,
    total = 1,
    time = 0,
    paused = true,
    finished = false,
    jump = 0,
    onAct = () => {};
const reset = (text) => {
    Object.assign(player, spawn);
    jump = 0;
    say(text);
};
function progress(n, of) {
    count = n;
    total = of;
    $("quest-progress-bar").style.width = `${(n / of) * 100}%`;
    $("quest-count").textContent = slug
        ? `${n} / ${of}`
        : `${n} / ${of} fragmen`;
}
function glow(x, y, r = 3, color = "255 170 70") {
    glows.push({ x: x * T + 8, y: y * T, r: r * T, color });
}
Object.assign(rock, { box: [[0, 14, 8]] });
Object.assign(shelf, { box: [[0, 16, 10]] });
const crate = pix(
    ["kkkkkkkk", "kbbkbbbk", "kbkbbkbk", "kkbbbbkk", "kbkbbkbk", "kkkkkkkk"],
    { k: "#4a2a1a", b: "#b5793f" },
);
const stump = pix([".oooo.", "ooddoo", "bbbbbb", "b.bb.b"], {
    o: "#d9a86a",
    d: "#8a5a36",
    b: "#5a3626",
});
const shroom = pix([".rrrr.", "rwrrwr", "rrrrrr", "..ss..", "..ss.."], {
    r: "#d9465a",
    w: "#fff",
    s: "#f2e2c0",
});
crate.box = [[0, 14, 9]];
stump.box = [[0, 10, 6]];
// Fragmen kenangan berbeda di tiap dunia.
const ICONS = {
    "aku-harus-pergi": [".kkkk..", "kwwwwk.", "kwcccwk", "kcccccw", "kkkkkkk"],
    "tak-peka": [
        ".cc.cc.",
        "cwccccc",
        "ccccccc",
        ".ccccc.",
        "..ccc..",
        "...c...",
    ],
    "tak-mendua": ["..ccc..", ".c...c.", ".c.w.c.", ".c...c.", "..ccc.."],
    "hilang-warasnya": [
        "...c...",
        "..cwc..",
        ".cwccc.",
        "ccccccc",
        ".ccccc.",
        "..ccc..",
        "...c...",
    ],
    "pesan-rindu": [
        "..kkk..",
        ".kcccck",
        ".cwccc.",
        ".cwccc.",
        ".ccccc.",
        "..kkk..",
    ],
    ytta: ["...cccc", "...c..c", "...c..c", ".ccc.cc", "cccc...", ".cc...."],
    "sedih-harus-kau-buang": [
        ".cc....",
        "cwcc.cc",
        ".cccccc",
        "...cc..",
        "...kk..",
        "..kkkk.",
    ],
    fatamorgana: [
        ".kkkkk.",
        "kcwccck",
        "kccwcck",
        ".kkkkk.",
        "...k...",
        "..kkk..",
    ],
    "sorak-sepi": [
        "..www..",
        ".wcwcw.",
        ".cwcwc.",
        "..ccc..",
        "...k...",
        "..kkk..",
    ],
};
const icon = () =>
    pix(ICONS[slug] ?? ICONS["tak-mendua"], {
        c: accent,
        w: "#fff",
        k: "#3a2a3c",
    });
const paper = pix(
    [
        "kkkkkkk",
        "kpppppk",
        "kplllpk",
        "kpppppk",
        "kplllpk",
        "kpppppk",
        "kkkkkkk",
    ],
    { k: "#5a3a26", p: "#fff1c9", l: "#b5793f" },
);
const GUIDE = {
    hub: "Ikuti jalan berwarna ke portal, kumpulkan 9 Fragmen Rasa. Cari 6 spot foto di pinggir pulau. Setelah semuanya terkumpul, kapal pesiar datang di dermaga selatan.",
    "aku-harus-pergi":
        "Jalan ke utara lewat papan yang utuh. Hindari lubang. Papan di belakangmu runtuh.",
    "tak-peka":
        "Cari 4 kenangan di ujung-ujung labirin, termasuk jalan buntu. Lalu ke pusat.",
    "tak-mendua":
        "Ikuti jembatan berkelok ke utara. Ikuti mozaik hati, lawan angin sesuai arah bendera, dan abaikan jalan bercabang.",
    "hilang-warasnya":
        "Ambil kenangan di 4 pulau cabang. Lompati celah dengan Space atau AKSI. Inti ada di utara.",
    "pesan-rindu":
        "Kumpulkan kenangan dan 5 lentera, seberangi jembatan, lalu ke Menara Pos di utara.",
    ytta: "Ambil 4 kenangan di perpustakaan. Dekati rak berkedip, tekan AKSI. Di ruang dansa, injak 10 ubin menyala satu per satu.",
    "sedih-harus-kau-buang":
        "Daki ke utara: di tiap tebing tekan Space atau AKSI untuk memanjat. Di puncak, ke timur lalu meluncur turun sambil menghindari batu.",
    fatamorgana:
        "Cari pilar cahaya kristal. Datangi 3 kristal, lalu oasis asli di tenggara. Oasis lain palsu.",
    "sorak-sepi":
        "Ikuti jalan dalam gelap saat mata terbuka. Tekan AKSI untuk membukanya lagi. Mikrofon di utara.",
};
const lantern = (x, y) => {
    add(lamp, x, y);
    glow(x, y - 1);
};
// Fragmen Rasa, portal pulang, lalu popup album.
function fragment(x, y) {
    goalAt = [x, y];
    const item = add(gem(accent), x, y, false);
    item.locked = true;
    let exit = false;
    return () => {
        item.locked = read < notes.length;
        if (!finished && !item.locked && near(x, y)) {
            finished = true;
            sfx("win");
            track("finish");
            item.hidden = true;
            if (!done.includes(slug)) done.push(slug);
            try {
                localStorage.setItem(KEY, JSON.stringify(done));
            } catch {
                /* progres tidak tersimpan */
            }
            progress(total, total);
            const gx = x * T + 8,
                gy = (y - 2) * T + 14;
            const inside = (px, py) =>
                Math.abs(px - gx) < 30 && py > gy - 24 && py < gy + 22;
            boxes = boxes.filter(
                ([a, b, c, d]) => !inside((a + c) / 2, (b + d) / 2),
            );
            things.forEach((t) => {
                if (t.img.box && inside(t.x, t.y)) t.hidden = true;
            });
            for (let j = y - 3; j < y; j++)
                for (let i = x - 2; i <= x + 2; i++)
                    if (map[j]?.[i] && "#vlwc".includes(map[j][i]))
                        map[j][i] = map[y][x];
            add(gate(colorsOf(slug)), x, y - 2, false).spark = colorsOf(slug);
            exit = true;
            exitAt = [x, y - 2];
            say(`Fragmen Rasa didapat. ${world.ending} Masuki portal pulang.`);
        }
        if (exit && near(x, y - 2)) {
            exit = false;
            const cover = $("complete-art");
            cover.hidden = false;
            cover.onerror = () => {
                cover.hidden = true;
            };
            cover.src = `${data.assets.artwork}/${slug}.webp`;
            $("complete-title").textContent = world.title;
            $("complete-text").textContent = world.ending;
            playSong();
        }
    };
}
Object.assign(lamp, { box: [[0, 6, 5]] });
function pickups(spots, then) {
    const items = (loot = spots.map(([x, y]) => ({
        x,
        y,
        thing: add(gem(accent), x, y, false),
    })));
    progress(0, spots.length);
    return () =>
        items.forEach((item) => {
            if (item.thing.hidden || !near(item.x, item.y)) return;
            item.thing.hidden = true;
            sfx("pickup");
            progress(count + 1, total);
            if (count === total) then();
        });
}

// Jalur terpendek dipakai untuk menaruh kenangan supaya selalu bisa dicapai.
const notes = [];
let papers = [],
    reading = null,
    goalAt = null;
const compass = ([x, y]) => {
    const dx = x * T - player.x,
        dy = y * T - player.y;
    return (
        [
            dy < -40 ? "utara" : dy > 40 ? "selatan" : "",
            dx > 40 ? "timur" : dx < -40 ? "barat" : "",
        ]
            .filter(Boolean)
            .join(" ") || "di dekatmu"
    );
};
function readPapers() {
    const hit = papers.find(
        (n) => Math.hypot(player.x - n.thing.x, player.y - n.thing.y + 6) < 12,
    );
    if (hit && reading !== hit) {
        const next = notes[read];
        const aim = next ? [next.x, next.y] : (level.target?.() ?? goalAt);
        say(
            `PANDUAN: ${GUIDE[slug ?? "hub"] ?? GUIDE["pesan-rindu"]}${aim ? ` Tujuan berikutnya: ${compass(aim)}.` : ""}`,
        );
    }
    reading = hit;
    if (hit) sfx("paper", 1);
}
let read = 0;
function story(tx, ty) {
    const chapters = world.chapters ?? [];
    const begin = `${Math.floor(spawn.x / T)},${Math.floor(spawn.y / T)}`;
    const from = new Map([[begin, null]]),
        queue = [begin.split(",").map(Number)];
    for (const [x, y] of queue)
        [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ].forEach(([a, b]) => {
            const t = map[y + b]?.[x + a],
                key = `${x + a},${y + b}`;
            if (
                t &&
                t[0] !== "#" &&
                !blocked((x + a) * T + 8, (y + b) * T + 12) &&
                !from.has(key)
            ) {
                from.set(key, `${x},${y}`);
                queue.push([x + a, y + b]);
            }
        });
    const path = [];
    for (let key = `${tx},${ty}`; from.get(key); key = from.get(key))
        path.unshift(key.split(",").map(Number));
    const safe = path.filter(([x, y]) => TILE[map[y][x]]?.[2]);
    papers = [1, 9, Math.floor(safe.length / 2)]
        .map((n) => safe[Math.min(n, safe.length - 1)])
        .filter(Boolean)
        .map(([x, y]) => ({ x, y, thing: add(paper, x + 1, y, false) }));
    chapters.forEach((text, i) => {
        const [x, y] = level.spots?.[i] ??
            safe[
                Math.floor(((i + 1) * safe.length) / (chapters.length + 1))
            ] ?? [tx, ty];
        notes.push({ x, y, text, thing: add(icon(), x, y, false) });
    });
}
const scroll = make(14, 14, (g) => {
    paint(g, "#5a3a26", 1, 2, 12, 11);
    paint(g, "#fff1c9", 2, 3, 10, 9);
    paint(g, "#b5793f", 4, 5, 6, 1);
    paint(g, "#b5793f", 4, 8, 6, 1);
});
// ---- papan misi dan kartu pencapaian ----
let cam = [0, 0];
const forced = new URLSearchParams(location.search).get("jam");
const hour = forced !== null ? Number(forced) % 24 : new Date().getHours();
// nama, warna langit, kekuatan lampu, geser bayangan, panjang bayangan
const DAY =
    hour >= 5 && hour < 10
        ? ["Pagi", "rgb(255 190 140 / .14)", 1, -7, 1.3]
        : hour >= 10 && hour < 15
          ? ["Siang", "rgb(255 255 220 / .03)", 0.5, 0, 0.8]
          : hour >= 15 && hour < 18
            ? ["Sore", "rgb(255 110 40 / .2)", 1.3, 8, 1.5]
            : ["Malam", "rgb(12 18 70 / .48)", 2.3, 3, 1];
const night = DAY[0] === "Malam";
const cleared = slug ? done.includes(slug) : complete;
let dust = [],
    nextAmbient = 2;
// ---- perayaan untuk lagu yang sudah selesai ----
const covers = {};
const cover = (key) =>
    (covers[key] ??= Object.assign(new Image(), {
        src: `${data.assets.artwork}/${key}.webp`,
    }));
let trophies = [],
    nextFirework = 1;
function pedestals() {
    trophies.forEach(({ x, y, key }) => {
        const tone = colorsOf(key),
            px = x * T + 8,
            py = y * T + 12;
        // cahaya menjulang dan lingkaran berputar di lantai
        const beam = ctx.createLinearGradient(0, py - 190, 0, py);
        beam.addColorStop(0, `rgb(${rgb(tone[0])} / 0)`);
        beam.addColorStop(1, `rgb(${rgb(tone[0])} / .55)`);
        ctx.fillStyle = beam;
        ctx.fillRect(
            px - 24 - Math.sin(time * 3) * 3,
            py - 190,
            48 + Math.sin(time * 3) * 6,
            190,
        );
        for (let ring = 0; ring < 3; ring++)
            for (let i = 0; i < 16; i++) {
                const a = i * 0.393 + time * (ring % 2 ? -1 : 1);
                paint(
                    ctx,
                    tone[ring],
                    px + Math.cos(a) * (28 + ring * 9) - 2,
                    py + Math.sin(a) * (11 + ring * 4) - 2,
                    4,
                    4,
                );
            }
    });
}
function monuments() {
    trophies.forEach(({ x, y, key, small }) => {
        const tone = colorsOf(key),
            px = x * T + 8,
            size = small ? 34 : 46,
            top = y * T - (small ? 104 : 118) + Math.sin(time * 2 + x) * 4;
        const art = cover(key);
        ctx.save();
        ctx.shadowColor = tone[0];
        ctx.shadowBlur = 14 + Math.sin(time * 4) * 6;
        paint(ctx, "#ffd84d", px - size / 2 - 3, top - 3, size + 6, size + 6);
        ctx.restore();
        if (art.complete && art.naturalWidth)
            ctx.drawImage(art, px - size / 2, top, size, size);
        // mahkota dan nada yang mengorbit
        paint(ctx, "#ffd84d", px - 10, top - 9, 20, 5);
        [-10, -2, 6].forEach((dx, i) =>
            paint(ctx, "#ffd84d", px + dx, top - (i === 1 ? 17 : 14), 4, 8),
        );
        const glint = (time * 40) % (size * 3);
        if (glint < size - 3)
            paint(
                ctx,
                "rgb(255 255 255 / .55)",
                px - size / 2 + glint,
                top,
                3,
                size,
            );
        ctx.font = "12px monospace";
        ctx.textAlign = "center";
        for (let i = 0; i < 4; i++) {
            const a = time * 1.6 + i * 1.57;
            ctx.fillStyle = tone[i % 3];
            ctx.fillText(
                i % 2 ? "♪" : "♫",
                px + Math.cos(a) * (size * 0.95),
                top + size / 2 + Math.sin(a) * 18,
            );
        }
    });
}
function fireworks() {
    if (time < nextFirework || !trophies.length) return;
    nextFirework = time + (slug ? 1.3 : 0.9);
    const { key } = trophies[Math.floor(Math.random() * trophies.length)];
    const x = cam[0] + 40 + Math.random() * (view.width - 80),
        y = cam[1] + 30 + Math.random() * view.height * 0.4;
    colorsOf(key).forEach((color, ring) => {
        for (let i = 0; i < 18; i++) {
            const a = i * 0.349 + ring * 0.2,
                v = 35 + ring * 28;
            drops.push({
                x,
                y,
                vx: Math.cos(a) * v,
                vy: Math.sin(a) * v - 45,
                life: 0.8 + ring * 0.15,
                color,
            });
        }
    });
    sfx("pop", 0.5);
}
function aurora() {
    if (!slug || !cleared) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    colorsOf(slug).forEach((color, band) => {
        ctx.fillStyle = `rgb(${rgb(color)} / .24)`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let x = 0; x <= view.width + 16; x += 16)
            ctx.lineTo(
                x,
                34 +
                    band * 22 +
                    Math.sin(x * 0.025 + time * 1.3 + band * 2) * 18,
            );
        ctx.lineTo(view.width, 0);
        ctx.fill();
    });
    ctx.restore();
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd84d";
    ctx.strokeStyle = "#201634";
    ctx.lineWidth = 3;
    const text = "★ LAGU TERBUKA ★";
    ctx.strokeText(text, view.width / 2, 34);
    ctx.fillText(text, view.width / 2, 34);
}
function ambient(dt) {
    fireworks();
    if (cleared && player.walk && Math.random() < dt * 14)
        splash(
            player.x,
            player.y - 4,
            1,
            colorsOf(slug ?? "ytta")[Math.floor(Math.random() * 3)],
        );
    if (player.walk && !jump && Math.random() < dt * 9)
        dust.push({
            x: player.x + Math.random() * 8 - 4,
            y: player.y + 2,
            life: 0.5,
        });
    dust = dust.filter((d) => (d.life -= dt) > 0);
    if (time < nextAmbient) return;
    nextAmbient = time + 2 + Math.random() * 3;
    const near_ = [
        [-2, 0],
        [2, 0],
        [0, 2],
        [0, -2],
    ].some(
        ([a, b]) =>
            map[Math.floor(player.y / T) + b]?.[
                Math.floor(player.x / T) + a
            ] === "w",
    );
    const pool = [
        near_ ? "water" : "wind",
        night ? "cricket" : "bird",
        "chime",
        ...(glows.length ? ["fire"] : []),
    ];
    sfx(pool[Math.floor(Math.random() * pool.length)]);
}
function flyers() {
    if (level.indoor || level.fall) return;
    if (night) {
        for (let i = 0; i < 40; i++)
            if ((time + i) % 3 > 0.5)
                paint(
                    ctx,
                    "#fff",
                    (i * 149) % view.width,
                    (i * 71) % (view.height * 0.6),
                    1,
                    1,
                );
        for (let i = 0; i < 14; i++) {
            const x =
                    (i * 113 + Math.sin(time + i) * 30 + view.width) %
                    view.width,
                y =
                    (i * 67 + Math.cos(time * 0.8 + i) * 20 + view.height) %
                    view.height;
            paint(ctx, "rgb(220 255 120 / .25)", x - 2, y - 2, 6, 6);
            paint(ctx, "#eaff8a", x, y, 2, 2);
        }
    } else {
        for (let i = 0; i < 5; i++) {
            const x = ((i * 211 + time * 14) % (view.width + 40)) - 20,
                y = ((i * 97) % view.height) + Math.sin(time * 2 + i) * 14,
                wing = Math.abs(Math.sin(time * 9 + i)) * 4 + 1;
            paint(
                ctx,
                ["#ffd84d", "#ff8fb0", "#9be7ff"][i % 3],
                x - wing,
                y,
                wing,
                3,
            );
            paint(ctx, "#fff", x + 1, y, wing, 3);
            paint(ctx, "#3a2038", x, y, 1, 4);
        }
    }
    // bayangan awan yang lewat
    for (let i = 0; i < 3; i++) {
        ctx.fillStyle = "rgb(10 10 40 / .07)";
        ctx.beginPath();
        ctx.ellipse(
            ((i * 260 + time * 7) % (view.width + 240)) - 120,
            50 + i * 90,
            100,
            34,
            0,
            0,
            6.3,
        );
        ctx.fill();
    }
}
function modal(title) {
    const was = paused;
    paused = true;
    keys.clear();
    const veil = document.createElement("div"),
        box = document.createElement("div");
    veil.style.cssText =
        "position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:#0b0920d9;padding:12px";
    box.style.cssText =
        "max-width:640px;width:100%;max-height:92vh;overflow:auto;background:#1c1836;border:3px solid #f4c56b;color:#f7ecd6;padding:16px;text-align:center";
    box.append(
        Object.assign(document.createElement("h2"), { textContent: title }),
    );
    veil.append(box);
    $("game-shell").append(veil);
    const close = () => {
        veil.remove();
        paused = was;
    };
    return { box, close };
}
function missionBoard() {
    const { box, close } = modal(`Papan Misi (${fragments}/${portals.length})`);
    portals.forEach((key) => {
        const row = document.createElement("div"),
            ok = done.includes(key);
        row.style.cssText = `display:flex;gap:10px;align-items:center;text-align:left;margin:6px 0;padding:8px;border-left:6px solid ${ok ? colorsOf(key)[0] : "#555"};background:#ffffff0d`;
        const thumb = document.createElement("div"),
            img = Object.assign(new Image(), {
                src: `${data.assets.artwork}/${key}.webp`,
                alt: ok ? all[key].title : "Belum terbuka",
            });
        thumb.style.cssText =
            "position:relative;flex:0 0 64px;height:64px;overflow:hidden;background:#000";
        img.style.cssText = `width:100%;height:100%;${ok ? "" : "filter:grayscale(1) blur(5px) brightness(.45)"}`;
        thumb.append(img);
        if (!ok)
            thumb.append(
                Object.assign(document.createElement("span"), {
                    textContent: "🔒",
                    style: "position:absolute;inset:0;display:grid;place-items:center;font-size:24px",
                }),
            );
        const text = document.createElement("div");
        text.append(
            Object.assign(document.createElement("strong"), {
                textContent: `${ok ? "✔" : "□"} ${all[key].title}: `,
            }),
            GUIDE[key] ?? all[key].mission,
        );
        row.append(thumb, text);
        box.append(row);
    });
    if (complete)
        box.append(
            button("Lihat pencapaian", "margin:6px", () => {
                close();
                achievement();
            }),
        );
    box.append(button("Tutup", "margin:6px", close));
}
const load = (src) =>
    new Promise((ok) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => ok(null);
        img.src = src;
    });
async function card(tall, only, ig) {
    const keys = only ? [only] : portals;
    const c = Object.assign(document.createElement("canvas"), {
        width: tall ? 1080 : 1920,
        height: tall ? 1920 : 1080,
    });
    const g = c.getContext("2d"),
        w = c.width,
        h = c.height;
    const tones = only ? colorsOf(only) : ["#4a2a6b", "#b0487a", "#f4a15b"];
    const fill = g.createLinearGradient(0, 0, w, h);
    ["#141030", tones[0], tones[1], "#141030"].forEach((color, i) =>
        fill.addColorStop(i / 3, color),
    );
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
    // bentuk abstrak: gumpalan, gelombang, dan serpihan warna lagu
    const all3 = only ? tones : portals.map((key) => colorsOf(key)[0]);
    for (let i = 0; i < 14; i++) {
        g.fillStyle = all3[i % all3.length] + "55";
        g.beginPath();
        g.ellipse(
            (i * 397) % w,
            (i * 613) % h,
            90 + (i % 4) * 60,
            60 + (i % 3) * 50,
            i,
            0,
            6.3,
        );
        g.fill();
    }
    g.lineWidth = 7;
    for (let i = 0; i < 7; i++) {
        g.strokeStyle = all3[i % all3.length] + "aa";
        g.beginPath();
        for (let x = 0; x <= w; x += 20)
            g.lineTo(x, (i * h) / 7 + 80 + Math.sin(x * 0.012 + i * 2) * 46);
        g.stroke();
    }
    for (let i = 0; i < 260; i++) {
        g.fillStyle = i % 3 ? "#fff9" : all3[i % all3.length];
        g.fillRect(
            (i * 149) % w,
            (i * 251) % h,
            6 + (i % 3) * 4,
            6 + (i % 3) * 4,
        );
    }
    const arts = await Promise.all(
        keys.map((key) => load(`${data.assets.artwork}/${key}.webp`)),
    );
    const mid = tall ? w / 2 : 1420;
    const text = (value, y, px, color = "#fff6dc", x = mid) => {
        g.font = `bold ${px}px 'Pixelify Sans', monospace`;
        g.textAlign = "center";
        g.fillStyle = "#0008";
        g.fillText(value, x + 4, y + 4, tall ? 980 : 880);
        g.fillStyle = color;
        g.fillText(value, x, y, tall ? 980 : 880);
    };
    const frame = (art, x, y, size, turn, color) => {
        g.save();
        g.translate(x, y);
        g.rotate(turn);
        g.shadowColor = color;
        g.shadowBlur = 40;
        g.fillStyle = "#fff8e8";
        g.fillRect(-size / 2 - 16, -size / 2 - 16, size + 32, size + 56);
        g.shadowBlur = 0;
        if (art) g.drawImage(art, -size / 2, -size / 2, size, size);
        g.restore();
    };
    const left = tall ? w / 2 : 520;
    if (only) {
        const cy = tall ? 760 : 540;
        // piringan hitam mengintip dari balik artwork
        [
            [340, "#0d0b16"],
            [300, "#221c34"],
            [280, "#0d0b16"],
            [220, "#221c34"],
            [200, "#0d0b16"],
            [96, tones[0]],
            [18, "#fff8e8"],
        ].forEach(([r, color]) => {
            g.fillStyle = color;
            g.beginPath();
            g.arc(left + 150, cy, r, 0, 6.3);
            g.fill();
        });
        frame(arts[0], left - 90, cy, 600, -0.05, tones[0]);
    } else
        arts.forEach((art, i) =>
            frame(
                art,
                left + ((i % 3) - 1) * (tall ? 290 : 300),
                (tall ? 450 : 240) + Math.floor(i / 3) * (tall ? 280 : 300),
                tall ? 230 : 250,
                (((i * 7) % 5) - 2) * 0.035,
                colorsOf(keys[i])[0],
            ),
        );
    text("MAP OF FEELINGS", tall ? 190 : 170, 88);
    text(
        only ? "Aku baru menjelajahi" : "Semua 9 Fragmen Rasa terkumpul",
        tall ? 265 : 250,
        40,
        "#ffd84d",
    );
    text(only ? all[only].title : "Penjelajah Perasaan", tall ? 1260 : 350, 76);
    text(
        only
            ? `${all[only].artist ?? "Whisnu Santika"} · ${all[only].place}`
            : "Whisnu Santika",
        tall ? 1325 : 420,
        36,
    );
    for (let i = 0; i < 40; i++) {
        const tallBar =
            14 + Math.abs(Math.sin(i * 1.7) + Math.sin(i * 0.43)) * 34;
        g.fillStyle = all3[i % all3.length];
        g.fillRect(
            mid - 400 + i * 20,
            (tall ? 1420 : 520) - tallBar / 2,
            12,
            tallBar,
        );
    }
    g.imageSmoothingEnabled = false;
    g.drawImage(
        hero,
        0,
        0,
        32,
        47,
        mid - (tall ? 430 : 120),
        tall ? 1470 : 580,
        224,
        329,
    );
    // tiket berisi nama Instagram
    const tx = tall ? mid + 90 : mid,
        ty = tall ? 1640 : 950;
    g.fillStyle = "#fff8e8";
    g.fillRect(tx - 310, ty - 70, 620, 140);
    g.fillStyle = tones[0];
    g.fillRect(tx - 310, ty - 70, 24, 140);
    g.fillStyle = "#201634";
    g.textAlign = "center";
    g.font = "bold 54px 'Pixelify Sans', monospace";
    g.fillText(ig ? `@${ig}` : "Penjelajah", tx, ty, 560);
    g.font = "28px 'Pixelify Sans', monospace";
    g.fillText(
        new Date().toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
        }),
        tx,
        ty + 45,
        560,
    );
    text(
        "game.mapoffeelings.com",
        tall ? 1860 : 1055,
        34,
        "#fff6dc",
        tall ? w / 2 : mid,
    );
    return c;
}
// Foto polaroid dari tampilan saat ini.
function photo(name) {
    render();
    const k = 3,
        shot = make(view.width * k + 60, view.height * k + 190, (g) => {
            g.imageSmoothingEnabled = false;
            paint(
                g,
                "#fff8e8",
                0,
                0,
                view.width * k + 60,
                view.height * k + 190,
            );
            g.drawImage(view, 30, 30, view.width * k, view.height * k);
            g.fillStyle = "#2a1c3c";
            g.textAlign = "center";
            g.font = "bold 44px 'Pixelify Sans', monospace";
            g.fillText(name, (view.width * k) / 2 + 30, view.height * k + 100);
            g.font = "26px 'Pixelify Sans', monospace";
            g.fillText(
                "Map of Feelings · game.mapoffeelings.com",
                (view.width * k) / 2 + 30,
                view.height * k + 150,
            );
        });
    const { box, close } = modal(`Foto di ${name}`);
    const img = Object.assign(new Image(), {
        src: shot.toDataURL(),
        alt: name,
    });
    img.style.cssText =
        "display:block;margin:auto;max-width:100%;max-height:55vh";
    let file = null;
    shot.toBlob((blob) => {
        file = new File([blob], "foto-map-of-feelings.png", {
            type: "image/png",
        });
    });
    const save = () =>
        file &&
        Object.assign(document.createElement("a"), {
            href: URL.createObjectURL(file),
            download: file.name,
        }).click();
    box.append(
        img,
        button("Bagikan", "margin:4px", () =>
            file && navigator.canShare?.({ files: [file] })
                ? navigator.share({ files: [file] }).catch(() => {})
                : save(),
        ),
        button("Unduh", "margin:4px", save),
        button("Tutup", "margin:4px", close),
    );
    sfx("pickup");
}
const shipArt = make(176, 110, (g) => {
    for (let y = 0; y < 30; y++)
        paint(
            g,
            y < 6 ? "#c4455a" : "#f7f1e3",
            6 + y * 0.9,
            70 + y,
            164 - y * 1.8,
            1,
        );
    paint(g, "#201634", 30, 94, 116, 4);
    paint(g, "#fffaf0", 30, 46, 112, 24);
    paint(g, "#e6dcc8", 46, 26, 80, 20);
    for (let x = 38; x < 136; x += 12) paint(g, "#ffcf6a", x, 54, 7, 8);
    for (let x = 52; x < 118; x += 11) paint(g, "#5ab0ff", x, 31, 6, 8);
    [62, 96].forEach((x) => {
        paint(g, "#c4455a", x, 6, 14, 20);
        paint(g, "#201634", x, 6, 14, 4);
    });
    for (let x = 10; x < 168; x += 9)
        paint(g, ["#ff6f9c", "#ffd84d", "#7dffa8"][x % 3], x, 66, 5, 4);
});
function dialog(title, lines, yes, onYes) {
    const { box, close } = modal(title);
    lines.forEach((text) =>
        box.append(
            Object.assign(document.createElement("p"), { textContent: text }),
        ),
    );
    box.append(
        button(
            yes,
            "margin:6px;background:#f4c56b;color:#201634;font-weight:bold",
            () => {
                close();
                onYes();
            },
        ),
        button("Nanti dulu", "margin:6px", close),
    );
    sfx("chime");
}
const invite = () =>
    dialog(
        "🚢 Undangan berlayar",
        [
            '"Kamu sudah mengumpulkan semua Fragmen Rasa!"',
            '"Ikut aku ke kota dermaga. Malam ini ada festival untuk merayakan perjalananmu."',
        ],
        "Ayo berlayar!",
        () =>
            travel(
                `${data.hubUrl}?peta=festival`,
                portals.map((key) => colorsOf(key)[0]).slice(0, 3),
            ),
    );
function artPopup(key) {
    const tone = colorsOf(key),
        song = all[key];
    const { box, close } = modal(song.title);
    box.style.cssText += `;max-width:380px;border-color:${tone[0]}`;
    const image = Object.assign(new Image(), {
        src: `${data.assets.artwork}/${key}.webp`,
        alt: `Artwork ${song.title}`,
    });
    image.style.cssText = `display:block;width:min(260px,36vh);margin:auto;box-shadow:0 0 28px ${tone[0]}`;
    const link = Object.assign(document.createElement("a"), {
        href: song.spotify,
        target: "_blank",
        rel: "noopener",
        textContent: "♫ Dengarkan lengkap di Spotify",
    });
    link.style.cssText =
        "display:block;margin:8px 0;padding:10px;background:#1db954;color:#07150c;font-weight:bold;text-decoration:none";
    const listen = button("▶ Putar cuplikan", "margin:4px", () => {
        track("play", key);
        music.src = music.src.replace(
            /[^/]+\.mp3$/,
            `${song.audio ?? "landing"}.mp3`,
        );
        music.volume = 0.8;
        play();
    });
    const back = button("Tutup", "margin:4px", () => {
        if (!music.src.endsWith("landing.mp3")) {
            music.src = music.src.replace(/[^/]+\.mp3$/, "landing.mp3");
            music.volume = 0.12;
            play();
        }
        close();
    });
    box.append(
        image,
        Object.assign(document.createElement("p"), {
            textContent: `bersama ${song.artist ?? "Whisnu Santika"}`,
        }),
        link,
        listen,
        button("◎ Buat Story Instagram", "margin:4px", () => achievement(key)),
        back,
    );
    sfx("paper");
}
// Gaya dua popup: kartu undangan (pencapaian) dan buku catatan (buku tamu).
document.head.appendChild(document.createElement("style")).textContent = `
.mof-card{box-sizing:border-box;width:100%;max-height:94vh;overflow:auto;text-align:center;font-family:'Pixelify Sans',monospace;position:relative;border-radius:14px;animation:mof-pop .45s cubic-bezier(.2,1.4,.4,1)}
@keyframes mof-pop{from{transform:scale(.7) rotate(-3deg);opacity:0}}
.mof-card h2{margin:4px 0}.mof-card small{letter-spacing:3px;text-transform:uppercase}
.mof-card button{font:inherit;cursor:pointer;margin:4px;padding:10px 16px;border-radius:999px;border:2px solid currentColor;background:transparent;color:inherit}
.mof-card button:hover{translate:0 -2px}.mof-card button:disabled{opacity:.35;cursor:default}
.mof-field{display:flex;align-items:center;gap:8px;margin:12px auto;max-width:360px;padding:4px 16px;border-radius:999px;background:#fff;border:3px solid #c9973f;box-shadow:0 4px 0 #c9973f55}
.mof-field:focus-within{border-color:#e1306c;box-shadow:0 0 0 4px #e1306c33}
.mof-field b{color:#e1306c;font-size:1.3rem}
.mof-field input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:inherit;font-size:1.1rem;color:#2a1c3c;padding:8px 0}
.mof-invite{max-width:520px;padding:22px 20px;color:#4a2a1a;background:radial-gradient(circle,#fffdf4 40%,#f3e2bd);border:10px double #c9973f;box-shadow:0 0 0 4px #4a2a3c,0 24px 60px #000a}
.mof-invite::before,.mof-invite::after{content:'❦';position:absolute;top:8px;font-size:2rem;color:#c9973f}
.mof-invite::before{left:14px}.mof-invite::after{right:14px;transform:scaleX(-1)}
.mof-seal{width:46px;height:46px;margin:-10px auto 2px;border-radius:50%;display:grid;place-items:center;font-size:1.8rem;color:#ffe9a0;background:radial-gradient(circle at 35% 30%,#e0596f,#8f1f3a);box-shadow:0 0 0 5px #b52d4a55}
.mof-invite img{display:block;margin:10px auto;max-width:100%;max-height:30vh;border:8px solid #fff;box-shadow:0 10px 24px #0005;rotate:-1.2deg}
.mof-invite .mof-main{background:linear-gradient(90deg,#833ab4,#e1306c,#f77737);border:0;color:#fff;font-weight:bold}
.mof-book{max-width:480px;padding:20px 18px 14px 40px;color:#f7ecd6;background:linear-gradient(90deg,#5a1f33 0 24px,#c9973f 24px 28px,#22304f 28px);box-shadow:0 0 0 3px #c9973f,0 24px 60px #000a}
.mof-book .mof-field{color:#2a1c3c}
.mof-book ol{list-style:none;padding:0;margin:10px 0;min-height:250px;text-align:left;background:repeating-linear-gradient(#fdf6e3 0 49px,#c9b98f 49px 50px);color:#2a1c3c;border-radius:8px;overflow:hidden}
.mof-book li{display:flex;align-items:center;gap:10px;height:50px;padding:0 10px}
.mof-stamp{width:30px;height:34px;display:grid;place-items:center;color:#fff;border:2px dashed #fff;outline:3px solid currentColor;font-size:.8rem;rotate:-6deg}
.mof-book li strong{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mof-book li time{font-size:.75rem;text-align:right;opacity:.75}
.mof-book li.mine{background:#ffe9a0}
`;
function fancy(title, theme) {
    const { box, close } = modal(title);
    box.removeAttribute("style");
    box.className = `mof-card ${theme}`;
    return { box, close };
}
const el = (tag, props) => Object.assign(document.createElement(tag), props);
function igField(placeholder) {
    const field = el("label", { className: "mof-field" }),
        input = el("input", {
            placeholder,
            maxLength: 30,
            autocomplete: "off",
            spellcheck: false,
            autocapitalize: "none",
        });
    input.setAttribute("aria-label", "Username Instagram");
    input.addEventListener("input", () => {
        input.value = input.value.toLowerCase().replace(/[^a-z0-9._]/g, "");
    });
    field.append(el("b", { textContent: "@" }), input);
    return { field, input };
}
function achievement(only) {
    const key = typeof only === "string" ? only : null;
    const { box, close } = fancy(
        key ? "Kartu Lagu Untukmu" : "Kamu Diundang!",
        "mof-invite",
    );
    box.prepend(
        el("div", { className: "mof-seal", textContent: "♫" }),
        el("small", { textContent: "Whisnu Santika mempersembahkan" }),
    );
    const { field, input } = igField("username instagram kamu");
    try {
        input.value = localStorage.getItem("mof-ig") ?? "";
    } catch {
        /* kosong */
    }
    const preview = el("img", { alt: "Pratinjau kartu" });
    let file = null,
        tall = true,
        version = 0,
        wait;
    const draw = async () => {
        const mine = ++version,
            ig = input.value;
        try {
            localStorage.setItem("mof-ig", ig);
        } catch {
            /* tidak tersimpan */
        }
        const canvas = await card(tall, key, ig);
        if (mine !== version) return;
        preview.src = canvas.toDataURL();
        canvas.toBlob((blob) => {
            file = new File(
                [blob],
                `map-of-feelings-${key ?? "semua"}-${tall ? "story" : "lanskap"}.png`,
                { type: "image/png" },
            );
        });
    };
    // kartu ikut berubah sambil mengetik
    input.addEventListener("input", () => {
        file = null;
        clearTimeout(wait);
        wait = setTimeout(draw, 250);
    });
    const save = () =>
        file &&
        el("a", {
            href: URL.createObjectURL(file),
            download: file.name,
        }).click();
    const share = () => (
        track("share", key ?? (festival ? "festival" : "hub")),
        file && navigator.canShare?.({ files: [file] })
            ? navigator.share({ files: [file] }).catch(() => {})
            : save()
    );
    const main = button("◎ Bagikan ke Story", "", share);
    main.className = "mof-main";
    box.append(
        el("p", {
            textContent: key
                ? `Ajak temanmu mendengar ${all[key].title}.`
                : "Sembilan rasa sudah kamu jelajahi. Tulis namamu di kartu ini.",
        }),
        field,
        preview,
    );
    if (!key)
        box.append(
            button("▯ Potret", "", () => {
                tall = true;
                draw();
            }),
            button("▭ Lanskap", "", () => {
                tall = false;
                draw();
            }),
            el("br", {}),
        );
    box.append(main, button("⤓ Unduh", "", save), button("Tutup", "", close));
    sfx("win");
    draw();
}
async function guestbook() {
    const { box, close } = fancy("Buku Tamu Kota Dermaga", "mof-book");
    const url = data.hubUrl.replace(/\/jelajah.*$/, "/buku-tamu");
    const { field, input } = igField("username ig kamu");
    const lead = el("p", { textContent: "Tinggalkan username IG kamu" }),
        note = el("small", { role: "status" }),
        list = el("ol", {}),
        pager = el("div", {});
    const when = new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    });
    let entries = [],
        mine = null,
        page = 0;
    const render_ = () => {
        const pages = Math.max(1, Math.ceil(entries.length / 5));
        page = Math.min(page, pages - 1);
        list.replaceChildren(
            ...entries.slice(page * 5, page * 5 + 5).map((entry, i) => {
                const number = entries.length - (page * 5 + i),
                    row = el("li", {
                        className: entry.name === mine ? "mine" : "",
                    });
                const stamp = el("span", {
                    className: "mof-stamp",
                    textContent: number,
                });
                stamp.style.cssText = `background:${colorsOf(portals[number % 9])[0]};color:#fff;outline-color:${colorsOf(portals[number % 9])[0]}`;
                row.append(
                    stamp,
                    el("strong", { textContent: `@${entry.name}` }),
                    el("time", {
                        textContent: when.format(new Date(entry.at)),
                    }),
                );
                return row;
            }),
        );
        if (!entries.length)
            list.append(
                el("li", {
                    textContent:
                        "Halaman ini masih kosong. Jadilah tamu pertama.",
                }),
            );
        const prev = button("‹", "", () => {
                page--;
                render_();
            }),
            next_ = button("›", "", () => {
                page++;
                render_();
            });
        prev.disabled = page === 0;
        next_.disabled = page === pages - 1;
        pager.replaceChildren(
            prev,
            el("span", {
                textContent: `Halaman ${page + 1} dari ${pages} · ${entries.length} tamu`,
            }),
            next_,
        );
        const signed = mine !== null;
        field.hidden = send_.hidden = signed;
        field.style.display = signed ? "none" : "";
        lead.textContent = signed
            ? `✔ Terima kasih, @${mine}. Namamu sudah tercatat.`
            : "Tinggalkan username IG kamu";
    };
    const send = async () => {
        if (!input.value || send_.disabled) return;
        send_.disabled = true;
        note.textContent = "";
        const token = decodeURIComponent(
            document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? "",
        );
        try {
            const reply = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-XSRF-TOKEN": token,
                },
                body: JSON.stringify({ name: input.value }),
            });
            const result = await reply.json();
            if (!reply.ok)
                throw new Error(
                    reply.status === 429
                        ? "Terlalu sering. Tunggu sebentar."
                        : result.message,
                );
            ({ entries, mine } = result);
            page = 0;
            sfx("pickup");
            render_();
        } catch (error) {
            note.textContent = error.message || "Belum tersimpan. Coba lagi.";
        }
        send_.disabled = false;
    };
    const send_ = button(
        "✎ Tulis namaku",
        "background:#f4c56b;color:#201634;font-weight:bold",
        send,
    );
    input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") send();
    });
    box.prepend(el("small", { textContent: "Festival Map of Feelings" }));
    box.append(
        lead,
        field,
        send_,
        note,
        list,
        pager,
        button("Tutup buku", "", close),
    );
    sfx("paper");
    try {
        ({ entries, mine } = await (
            await fetch(url, { headers: { Accept: "application/json" } })
        ).json());
        render_();
    } catch {
        note.textContent = "Daftar tamu belum bisa dimuat.";
    }
}
const label_ = (text, x, y) =>
    things.push({
        img: make(1, 1, () => {}),
        x: x * T + 8,
        y: y * T + 26,
        name: text,
    });
const atBoard = () => !slug && !festival && near(40, 38, 2.5);
view.addEventListener("click", (e) => {
    const k = innerWidth / view.width;
    if (festival && !paused)
        level.tap(e.clientX / k + cam[0], e.clientY / k + cam[1]);
    if (
        !slug &&
        !festival &&
        !paused &&
        Math.hypot(
            e.clientX / k + cam[0] - (40 * T + 8),
            e.clientY / k + cam[1] - (37 * T - 6),
        ) < 36
    )
        missionBoard();
});

const nextTarget = () => {
    if (finished) return exitAt;
    if (notes[read]) return [notes[read].x, notes[read].y];
    const left = loot
        .filter((item) => !item.thing.hidden)
        .sort(
            (a, b) =>
                Math.hypot(a.x * T - player.x, a.y * T - player.y) -
                Math.hypot(b.x * T - player.x, b.y * T - player.y),
        )[0];
    return level.target?.() ?? (left ? [left.x, left.y] : goalAt);
};
let shown = "";
function updateHud() {
    if (!slug) return;
    const [title, n, of] = finished
        ? ["Masuk portal pulang", 1, 1]
        : read < notes.length
          ? ["Cari fragmen kenangan", read, notes.length]
          : [level.task?.() ?? world.mission, count, total];
    const key = `${title}${n}${of}`;
    if (key === shown) return;
    shown = key;
    $("world-mission").textContent = title;
    $("quest-count").textContent = `${n} / ${of}`;
    $("quest-progress-bar").style.width = `${(n / of) * 100}%`;
}
let trail = [],
    trailAt = -1,
    lastState = "",
    lastProgress = 0,
    mistK = 1;
function route([tx, ty]) {
    const begin = [Math.floor(player.x / T), Math.floor(player.y / T)];
    const from = new Map([[begin.join(), null]]),
        queue = [begin];
    for (const [x, y] of queue) {
        if (x === tx && y === ty) break;
        [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ].forEach(([a, b]) => {
            const t = map[y + b]?.[x + a],
                key = `${x + a},${y + b}`;
            if (
                t &&
                t[0] !== "#" &&
                (TILE[t][2] || "cl".includes(t)) &&
                !from.has(key) &&
                !blocked((x + a) * T + 8, (y + b) * T + 12)
            ) {
                from.set(key, `${x},${y}`);
                queue.push([x + a, y + b]);
            }
        });
    }
    const path = [];
    for (let key = `${tx},${ty}`; from.get(key); key = from.get(key))
        path.unshift(key.split(",").map(Number));
    return path.length ? path : [[tx, ty]];
}
function arrow() {
    const state = `${read}-${count}-${finished}`;
    if (state !== lastState) {
        lastState = state;
        lastProgress = time;
    }
    if (time - lastProgress < 30) return;
    const target = slug ? nextTarget() : level.next;
    if (!target) return;
    if (time - trailAt > 0.4 || time < trailAt) {
        trail = route(target);
        trailAt = time;
    }
    let prev = [player.x, player.y];
    const dots = [];
    trail.slice(0, 9).forEach(([x, y]) => {
        const next = [x * T + 8, y * T + 8];
        dots.push([(prev[0] + next[0]) / 2, (prev[1] + next[1]) / 2], next);
        prev = next;
    });
    dots.slice(2).forEach(([x, y], i) => {
        const on = Math.floor(time * 7 - i) % 4 === 0;
        paint(ctx, "#3a2038", x - 2, y - 2, 4, 4);
        paint(
            ctx,
            on ? "#ffffff" : "#fff36b",
            x - 1,
            y - 1,
            on ? 3 : 2,
            on ? 3 : 2,
        );
    });
    const tip = dots.at(-1),
        back = dots.at(-2);
    if (!tip || (time * 2.5) % 1 > 0.7) return;
    ctx.save();
    ctx.translate(...tip);
    ctx.rotate(Math.atan2(tip[1] - back[1], tip[0] - back[0]));
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(1, -5);
    ctx.lineTo(1, 5);
    ctx.closePath();
    ctx.fillStyle = "#fff36b";
    ctx.strokeStyle = "#3a2038";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
}
function readNotes() {
    const note = notes[read];
    notes.forEach((n, i) => {
        n.thing.hidden = i !== read;
    });
    if (!note || !near(note.x, note.y)) return;
    note.thing.hidden = true;
    read++;
    sfx("pickup");
    say(`Kenangan ${read}/${notes.length}: ${note.text}`);
}

// Catatan anonim untuk dashboard; kegagalan tidak mengganggu game.
function track(event, key = slug ?? (festival ? "festival" : "hub")) {
    const token = decodeURIComponent(
        document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? "",
    );
    fetch(data.hubUrl.replace(/\/jelajah.*$/, "/jejak"), {
        method: "POST",
        keepalive: true,
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "X-XSRF-TOKEN": token,
        },
        body: JSON.stringify({ event, key }),
    }).catch(() => {});
}
track("view");
document.addEventListener("click", (e) => {
    const link = e.target.closest?.('a[target="_blank"]');
    if (!link) return;
    const song = Object.keys(all).find((key) =>
        link.closest(".mof-card, div")?.textContent.includes(all[key].title),
    );
    track("spotify", slug ?? song ?? "festival");
});

const worlds = {
    festival() {
        grid(56, 42, "p");
        for (let x = 0; x < W; x++) {
            const edge =
                33 +
                Math.round(Math.sin(x * 0.33) * 1.6 + Math.sin(x * 0.12) * 1.4);
            area(x, edge, 1, H - edge, "w");
        }
        for (let y = 29; y < 41; y++) {
            const w = 4 + Math.round(Math.abs(Math.sin(y * 0.8)) * 2);
            area(28 - w, y, w * 2 + 1, 1, "b");
        }
        round(14, 37, 3, "b");
        area(14, 30, 2, 8, "b");
        area(15, 37, 9, 2, "b");
        round(48, 36, 2.6, "b");
        area(47, 29, 2, 8, "b");
        [
            [0, 0, 56, 3],
            [0, 3, 3, 27],
            [53, 3, 3, 27],
        ].forEach(([x, y, w, h]) => area(x, y, w, h, "."));
        // Rumah: atap berbeda (kubah, runcing, bertingkat) dengan corak dinding warna lagu.
        const hall = (i) =>
            boxed(
                make(80, 92, (g) => {
                    const [a, b, c] = colorsOf(portals[i]),
                        roof = i % 3;
                    paint(g, "#3a2440", 8, 40, 64, 50);
                    paint(g, b, 11, 43, 58, 47);
                    for (let y = 46; y < 86; y += 7)
                        for (let x = 14; x < 66; x += 7) {
                            if (i % 2)
                                paint(g, a, x + ((y / 7) % 2) * 3, y, 3, 3);
                            else
                                paint(
                                    g,
                                    a,
                                    x,
                                    y + Math.round(Math.sin(x * 0.3 + i) * 3),
                                    7,
                                    2,
                                );
                        }
                    for (let k = 0; k < 34; k++) {
                        const w =
                            roof === 0
                                ? 72 * Math.sqrt(1 - ((33 - k) / 34) ** 2)
                                : roof === 1
                                  ? 6 + k * 2
                                  : 30 + (k % 12) * 4 + k;
                        paint(g, k % 6 < 3 ? a : c, 40 - w / 2, 8 + k, w, 1);
                    }
                    paint(g, "#ffd84d", 39, 0, 2, 9);
                    paint(g, c, 41, 1, 9, 5);
                    paint(g, "#2a1610", 33, 66, 14, 24);
                    paint(g, "#ffcf6a", 35, 69, 10, 6);
                    [16, 56].forEach((x) => {
                        paint(g, "#3a2440", x - 2, 52, 14, 14);
                        paint(g, "#ffe9a0", x, 54, 10, 10);
                        paint(g, "#3a2440", x + 4, 54, 2, 10);
                        paint(g, "#3f8f45", x - 2, 66, 14, 3);
                        paint(g, "#ff6f9c", x, 64, 3, 3);
                        paint(g, "#fff", x + 6, 64, 3, 3);
                    });
                    for (let x = 8; x < 72; x += 8)
                        paint(g, x % 16 ? "#fff1c9" : c, x, 40, 8, 6 + (x % 3));
                }),
                [0, 64, 30],
            );
        [6, 14, 22, 34, 42, 50].forEach((x, i) => add(hall(i), x, 7));
        const stands = portals.map((key, i) => {
            const x = 8 + (i % 5) * 10 + (i > 4 ? 5 : 0),
                y = i > 4 ? 23 : 15,
                tone = colorsOf(key);
            const img = boxed(
                make(48, 62, (g) => {
                    paint(g, "#5a3626", 8, 46, 4, 16);
                    paint(g, "#5a3626", 36, 46, 4, 16);
                    paint(g, tone[0], 0, 0, 48, 50);
                    paint(g, tone[1], 3, 3, 42, 44);
                }),
                [0, 34, 10],
            );
            const picture = cover(key),
                draw = () =>
                    img.getContext("2d").drawImage(picture, 5, 5, 38, 38);
            if (picture.complete && picture.naturalWidth) draw();
            else picture.addEventListener("load", draw);
            add(img, x, y);
            glow(x, y - 2, 4, rgb(tone[0]));
            return { key, x, y };
        });
        const tent = (tone) =>
            boxed(
                make(48, 40, (g) => {
                    paint(g, "#5a3626", 6, 18, 3, 22);
                    paint(g, "#5a3626", 39, 18, 3, 22);
                    for (let x = 0; x < 48; x += 8)
                        paint(
                            g,
                            x % 16 ? "#fff1c9" : tone,
                            x,
                            4 + Math.abs(x - 20) / 6,
                            8,
                            14,
                        );
                    paint(g, "#8a5a36", 6, 27, 36, 9);
                    ["#ffd84d", "#ff6f7d", "#7dffa8"].forEach((c, i) =>
                        paint(g, c, 12 + i * 10, 23, 6, 4),
                    );
                }),
                [0, 36, 10],
            );
        // Booth: piringan hitam, kaset, es, headphone, bunga, dan foto.
        const goods = [
            ["..kkk..", ".kkkkk.", "kkkykkk", ".kkkkk.", "..kkk.."],
            ["kkkkkkk", "kwwwwwk", "kwkwkwk", "kkyyykk"],
            ["...w...", "..rr...", ".yyyyy.", ".yyyyy.", "..yyy.."],
            [".kkkkk.", "k.....k", "kk...kk", "kk...kk"],
            [".r.y.r.", "rrryrrr", ".g.g.g.", "..bbb.."],
            ["kkkkkkk", "kwwkwwk", "kwkykwk", "kwwkwwk", "kkkkkkk"],
        ];
        const booth = (i) =>
            boxed(
                make(60, 60, (g) => {
                    const [a, b, c] = colorsOf(portals[i]);
                    paint(g, "#4a2a3c", 6, 24, 3, 36);
                    paint(g, "#4a2a3c", 51, 24, 3, 36);
                    paint(g, b, 6, 22, 48, 22);
                    paint(g, "#3a2440", 8, 24, 44, 18);
                    for (let x = 0; x < 60; x += 6) {
                        const top =
                            i % 2
                                ? 4 + Math.abs(x - 27) / 3
                                : 8 + Math.sin(x * 0.25 + i) * 6;
                        paint(
                            g,
                            x % 12 ? "#fff1c9" : a,
                            x,
                            top,
                            6,
                            22 - top + (x % 12 ? 2 : 5),
                        );
                    }
                    g.drawImage(
                        pix(
                            goods[i],
                            {
                                k: "#141020",
                                y: "#ffd84d",
                                w: "#fff",
                                r: "#ff6f7d",
                                g: "#3f8f45",
                                b: "#5a3626",
                            },
                            3,
                        ),
                        20,
                        26,
                    );
                    paint(g, "#8a5a36", 4, 43, 52, 14);
                    for (let x = 8; x < 54; x += 9) {
                        paint(g, c, x, 47, 5, 5);
                        paint(g, a, x + 1, 48, 3, 3);
                    }
                    for (let x = 8; x < 54; x += 7)
                        paint(g, x % 14 ? "#ffe9a0" : "#ff9fc0", x, 24, 3, 3);
                }),
                [0, 46, 14],
            );
        [
            [6, 19],
            [50, 19],
            [6, 28],
            [50, 28],
            [16, 29],
            [40, 29],
        ].forEach(([x, y], i) => {
            add(booth(i), x, y);
            lantern(x + 3, y);
        });
        add(
            boxed(
                make(56, 56, (g) => {
                    paint(g, "#4a2a1a", 6, 30, 5, 26);
                    paint(g, "#4a2a1a", 45, 30, 5, 26);
                    paint(g, "#c4455a", 0, 4, 56, 8);
                    paint(g, "#8a5a36", 3, 12, 50, 30);
                    paint(g, "#fff1c9", 8, 16, 19, 22);
                    paint(g, "#fff1c9", 29, 16, 19, 22);
                    for (let y = 19; y < 36; y += 4) {
                        paint(g, "#8a5a36", 11, y, 13, 1);
                        paint(g, "#8a5a36", 32, y, 13, 1);
                    }
                    paint(g, "#ffd84d", 24, 0, 8, 8);
                }),
                [-19, 6, 6],
                [19, 6, 6],
            ),
            28,
            27,
        );
        glow(28, 27, 4);
        add(
            boxed(
                make(96, 48, (g) => {
                    paint(g, "#5a3626", 0, 30, 96, 18);
                    paint(g, "#8a5a36", 0, 26, 96, 6);
                    paint(g, "#c4455a", 4, 0, 88, 8);
                    [6, 86].forEach((x) => paint(g, "#3d3852", x, 6, 4, 22));
                    paint(g, "#ffd84d", 42, 10, 12, 10);
                    paint(g, "#ffd84d", 46, 20, 4, 6);
                }),
                [0, 96, 16],
            ),
            28,
            11,
        );
        add(shipArt, 40, 41, false);
        const ground_ = mosaic(
            portals.map((key) => colorsOf(key)[0]),
            (g, dot) => {
                // pita warna berkelok dari dermaga ke tiap artwork
                stands.forEach((a, i) => {
                    for (let k = 0; k <= 1; k += 0.012) {
                        const x =
                                (28 + (a.x - 28) * k) * T +
                                8 +
                                Math.sin(k * 11 + i) * 18,
                            y = (31 + (a.y + 1 - 31) * k) * T + 8;
                        dot(x, y, colorsOf(a.key)[0], 5, 4);
                        dot(x + 7, y + 3, colorsOf(a.key)[1], 3, 3);
                    }
                });
            },
        );
        [
            [3, 12],
            [52, 12],
            [3, 24],
            [52, 24],
            [20, 19],
            [36, 19],
        ].forEach(([x, y], i) =>
            add(swaying(tree(trees[i % 2 ? "sakura" : "autumn"])), x, y),
        );
        start(28, 30);
        progress(fragments, portals.length);
        const people = Array.from({ length: 16 }, (_, i) => ({
            x: (5 + rnd(46)) * T,
            y: (12 + rnd(17)) * T,
            tone: colorsOf(portals[i % 9])[i % 3],
            phase: rnd(6),
        }));
        const artNear = () => stands.find((a) => near(a.x, a.y + 1, 1.8));
        const atBook = () => near(28, 28, 1.8),
            atStage = () => near(28, 12, 3),
            atShip = () => near(30, 38, 2);
        const home = () =>
            dialog(
                "🚢 Kembali berlayar?",
                ["Kapal siap mengantarmu pulang ke Peta Mula."],
                "Pulang",
                () => travel(data.hubUrl, colorsOf(portals[0])),
            );
        onAct = () => {
            const a = artNear();
            if (a) artPopup(a.key);
            else if (atBook()) guestbook();
            else if (atStage()) achievement();
            else if (atShip()) home();
        };
        let told = null,
            burst = 1;
        return {
            petals: "#ffd84d",
            tap: (x, y) => {
                const a = stands.find(
                    (a_) =>
                        Math.hypot(x - (a_.x * T + 8), y - (a_.y * T - 16)) <
                        30,
                );
                if (a) artPopup(a.key);
            },
            floor(g) {
                g.drawImage(ground_, 0, 0);
                // bianglala
                const ox = 46 * T,
                    oy = 10 * T;
                for (let i = 0; i < 10; i++) {
                    const a = time * 0.4 + i * 0.628,
                        x = ox + Math.cos(a) * 56,
                        y = oy + Math.sin(a) * 56;
                    g.strokeStyle = "#d8d0f0";
                    g.beginPath();
                    g.moveTo(ox, oy);
                    g.lineTo(x, y);
                    g.stroke();
                    paint(g, colorsOf(portals[i % 9])[0], x - 6, y - 4, 12, 10);
                }
                // umbul-umbul dan lampion
                [11, 19, 27].forEach((row) => {
                    for (let x = 4; x < 52; x += 1.5) {
                        const y = row * T + Math.sin(x * 0.8) * 6;
                        paint(g, "#4a2a3c", x * T, y - 2, 24, 1);
                        paint(
                            g,
                            colorsOf(portals[Math.floor(x) % 9])[0],
                            x * T + 4,
                            y + Math.sin(time * 3 + x),
                            6,
                            8,
                        );
                    }
                });
                people.forEach((n) => {
                    const hop = Math.abs(Math.sin(time * 3 + n.phase)) * 4;
                    paint(g, "rgb(0 0 0 / .25)", n.x - 4, n.y, 10, 3);
                    paint(g, n.tone, n.x - 3, n.y - 9 - hop, 8, 9);
                    paint(g, "#e8b48a", n.x - 2, n.y - 15 - hop, 6, 6);
                    paint(g, "#2a1c24", n.x - 2, n.y - 17 - hop, 6, 3);
                });
                g.font = "bold 9px monospace";
                g.textAlign = "center";
                g.fillStyle = "#3a2038";
                g.fillText("PANGGUNG PENCAPAIAN", 28 * T + 8, 12 * T + 10);
                g.fillText("📖 BUKU TAMU", 28 * T + 8, 28 * T + 8);
                stands.forEach((a) =>
                    g.fillText(all[a.key].title, a.x * T + 8, a.y * T + 24),
                );
            },
            update() {
                if (time > burst) {
                    burst = time + 0.8;
                    const tone = colorsOf(
                            portals[Math.floor(Math.random() * 9)],
                        ),
                        x = cam[0] + Math.random() * view.width,
                        y = cam[1] + 20 + Math.random() * view.height * 0.4;
                    for (let i = 0; i < 30; i++)
                        drops.push({
                            x,
                            y,
                            vx: Math.cos(i * 0.21) * (40 + (i % 3) * 25),
                            vy: Math.sin(i * 0.21) * (40 + (i % 3) * 25) - 40,
                            life: 0.9,
                            color: tone[i % 3],
                        });
                    sfx("pop", 0.6);
                }
                const here =
                    artNear()?.key ??
                    (atBook()
                        ? "book"
                        : atStage()
                          ? "stage"
                          : atShip()
                            ? "ship"
                            : null);
                if (here && here !== told) {
                    if (here === "ship") home();
                    else if (here === "book") {
                        keys.clear();
                        guestbook();
                    } else
                        say(
                            here === "stage"
                                ? "Panggung: tekan AKSI untuk kartu pencapaian."
                                : `${all[here].title}: tekan AKSI atau ketuk untuk melihat.`,
                        );
                }
                told = here;
            },
        };
    },
    hub() {
        grid(72, 74, "w");
        const cx = 34,
            cy = 33;
        round(cx, cy, 30, ".");
        round(cx, cy + 2, 10, "p");
        const list = complete
            ? [...portals, ...Object.keys(data.bonus)]
            : portals;
        const deco = make(W * T, H * T, () => {}),
            d = deco.getContext("2d");
        const gates = list.map((key, i) => {
            const a = (i / list.length) * 6.283 + 0.35,
                x = Math.round(cx + Math.sin(a) * 21),
                y = Math.round(cy + Math.cos(a) * 18),
                tone = colorsOf(key);
            const bend = i % 2 ? 4 : -4,
                mid = [
                    Math.round((cx + x) / 2 + Math.cos(a) * bend),
                    Math.round((cy + y) / 2 - Math.sin(a) * bend),
                ];
            const points = [[cx, cy + 2], mid, [x, y + 2]];
            brush(points, 1.4, "p");
            round(x, y + 1, 3.6, "p");
            // mozaik, bunga, dan kristal di sepanjang jalan sesuai warna artwork
            points.slice(1).forEach(([x2, y2], part) => {
                const [x1, y1] = points[part];
                for (let k = 0.25; k < 1; k += 0.08) {
                    const px = (x1 + (x2 - x1) * k) * T + 8,
                        py = (y1 + (y2 - y1) * k) * T + 8,
                        color = tone[Math.floor(rnd(3))];
                    paint(d, color, px + rnd(30) - 15, py + rnd(30) - 15, 5, 4);
                    const side = rnd() < 0.5 ? -1 : 1,
                        fx = px + side * (26 + rnd(10)),
                        fy = py + rnd(20) - 10;
                    paint(d, "#2f6b3a", fx + 1, fy + 3, 1, 5);
                    paint(d, color, fx - 1, fy, 5, 4);
                    paint(d, "#fff", fx + 1, fy + 1, 1, 1);
                }
            });
            for (let k = 0; k < 40; k++) {
                const t = k * 0.157;
                paint(
                    d,
                    tone[k % 3],
                    x * T + 8 + Math.cos(t) * 48 - 2,
                    (y + 1) * T + Math.sin(t) * 26 - 2,
                    4,
                    4,
                );
            }
            const door = add(gate(tone), x, y, false);
            door.name = `${done.includes(key) ? "✔ " : ""}${all[key].title}`;
            door.spark = tone;
            glows.push({ x: x * T + 8, y: y * T, r: 40, color: rgb(tone[0]) });
            return { key, x, y };
        });

        // ---- spot foto di pinggir pulau ----
        const art = (w, h, draw) => make(w, h, draw);
        const SPOTS = [
            [
                "Dermaga Senja",
                8,
                33,
                art(64, 44, (g) => {
                    for (let x = 0; x < 64; x += 8)
                        paint(g, x % 16 ? "#a8693a" : "#8a5a36", x, 30, 7, 12);
                    paint(g, "#5a3626", 6, 8, 3, 26);
                    paint(g, "#ffcf6a", 3, 2, 9, 9);
                    paint(g, "#f7ead0", 34, 6, 18, 14);
                    paint(g, "#3a2018", 32, 4, 2, 28);
                    paint(g, "#8a5a36", 24, 24, 32, 7);
                }),
            ],
            [
                "Ayunan Sakura",
                14,
                14,
                art(56, 60, (g) => {
                    paint(g, "#5a3626", 6, 14, 5, 46);
                    paint(g, "#5a3626", 45, 14, 5, 46);
                    paint(g, "#5a3626", 4, 12, 48, 5);
                    paint(g, "#e8d8b0", 20, 17, 2, 28);
                    paint(g, "#e8d8b0", 34, 17, 2, 28);
                    paint(g, "#a8693a", 17, 44, 22, 5);
                    for (let i = 0; i < 70; i++)
                        paint(
                            g,
                            ["#d0487f", "#f282a8", "#8e2f63"][i % 3],
                            4 + rnd(46),
                            rnd(12),
                            6,
                            5,
                        );
                }),
            ],
            [
                "Gerbang Hati",
                54,
                14,
                art(60, 56, (g) => {
                    for (let a = 0; a < 6.28; a += 0.09) {
                        const x = 16 * Math.sin(a) ** 3,
                            y =
                                13 * Math.cos(a) -
                                5 * Math.cos(2 * a) -
                                2 * Math.cos(3 * a) -
                                Math.cos(4 * a);
                        paint(
                            g,
                            a % 0.3 < 0.15 ? "#ff6f9c" : "#ffd1dc",
                            27 + x * 1.7,
                            24 - y * 1.6,
                            6,
                            6,
                        );
                    }
                }),
            ],
            [
                "Ladang Bunga",
                60,
                33,
                art(72, 40, (g) => {
                    for (let i = 0; i < 90; i++) {
                        const x = rnd(68),
                            y = 8 + rnd(28);
                        paint(g, "#3f8f45", x + 1, y + 2, 1, 5);
                        paint(
                            g,
                            [
                                "#ffd84d",
                                "#ff8fb0",
                                "#b58cff",
                                "#fff",
                                "#ff7a45",
                            ][i % 5],
                            x - 1,
                            y,
                            4,
                            3,
                        );
                    }
                }),
            ],
            [
                "Piringan Raksasa",
                52,
                53,
                art(56, 56, (g) => {
                    [
                        [27, "#141020"],
                        [22, "#2c2640"],
                        [20, "#141020"],
                        [15, "#2c2640"],
                        [13, "#141020"],
                        [8, "#f4c56b"],
                        [2, "#141020"],
                    ].forEach(([r, c]) => {
                        g.fillStyle = c;
                        g.beginPath();
                        g.arc(28, 28, r, 0, 6.3);
                        g.fill();
                    });
                    paint(g, "#fff6", 14, 12, 10, 3);
                }),
            ],
            [
                "Bulan Sabit",
                16,
                53,
                art(56, 60, (g) => {
                    g.fillStyle = "#ffe9a0";
                    g.beginPath();
                    g.arc(28, 28, 24, 0, 6.3);
                    g.fill();
                    g.globalCompositeOperation = "destination-out";
                    g.beginPath();
                    g.arc(40, 20, 21, 0, 6.3);
                    g.fill();
                    g.globalCompositeOperation = "source-over";
                    paint(g, "#8a7ad0", 8, 52, 40, 6);
                }),
            ],
        ].map(([name, x, y, img]) => {
            brush(
                [
                    [cx, cy + 2],
                    [
                        Math.round((cx + x) / 2) + (y > cy ? 3 : -3),
                        Math.round((cy + y) / 2) + (x > cx ? 3 : -3),
                    ],
                    [x, y + 2],
                ],
                0.9,
                "p",
            );
            round(x, y + 1, 3.5, ".");
            round(x, y + 2, 1.8, "p");
            add(boxed(img, [0, 20, 6]), x, y, true);
            glow(x, y - 1, 3, "255 200 230");
            return { name, x, y };
        });

        // ---- mercusuar ----
        const beacon = boxed(
            make(112, 208, (g) => {
                for (let y = 56; y < 200; y += 2) {
                    const w = 44 + (y - 56) * 0.3;
                    paint(
                        g,
                        Math.floor(y / 20) % 2 ? "#c4555a" : "#f0e8da",
                        56 - w / 2,
                        y,
                        w,
                        2,
                    );
                    paint(g, "rgb(0 0 0 / .18)", 56 + w / 2 - 9, y, 9, 2);
                }
                paint(g, "#3d3852", 28, 50, 56, 8);
                paint(g, complete ? "#fff6b0" : "#77705f", 38, 24, 36, 26);
                [46, 55, 64].forEach((x) => paint(g, "#3d3852", x, 24, 3, 26));
                paint(g, "#3d3852", 34, 18, 44, 7);
                paint(g, "#c4555a", 42, 8, 28, 10);
                paint(g, "#ffd84d", 54, 0, 4, 9);
                [
                    [52, 76],
                    [50, 112],
                    [58, 140],
                ].forEach(([x, y]) => {
                    paint(g, "#3d3852", x, y, 10, 14);
                    paint(g, "#ffcf6a", x + 2, y + 2, 6, 10);
                });
                paint(g, "#6b6478", 30, 198, 52, 10);
                paint(g, "#3a2018", 44, 170, 24, 30);
                paint(g, complete ? "#ffcf6a" : "#5a3626", 47, 174, 18, 26);
            }),
            [0, 84, 30],
        );
        add(beacon, cx, cy - 3);
        glow(cx, cy - 12, complete ? 9 : 4);
        label_("MERCUSUAR", cx, cy - 2);

        [
            [cx - 6, cy - 1],
            [cx + 6, cy - 1],
            [cx - 7, cy + 7],
            [cx + 7, cy + 7],
        ].forEach(([x, y]) => lantern(x, y));
        add(
            boxed(
                make(52, 40, (g) => {
                    paint(g, "#4a2a1a", 5, 22, 5, 18);
                    paint(g, "#4a2a1a", 42, 22, 5, 18);
                    paint(g, "#8a5a36", 0, 2, 52, 26);
                    paint(g, "#b5793f", 3, 5, 46, 20);
                    [8, 13, 18].forEach((y, i) => {
                        paint(g, "#fff1c9", 7 + i, y, 6, 3);
                        paint(g, "#fff1c9", 17 + i, y, 26 - i * 3, 3);
                    });
                }),
                [-18, 6, 6],
                [18, 6, 6],
            ),
            cx + 6,
            cy + 4,
        );
        glow(cx + 6, cy + 4, 3);
        forest(110, "sakura");
        scatter(8, () => crate);
        scatter(30, () => shroom, ".", false);
        scatter(14, () => stump);
        scatter(20, () => rock);
        scatter(90, () => bush, ".", false);
        // ---- dermaga selatan, kapal pesiar muncul setelah semua selesai ----
        brush(
            [
                [cx, cy + 2],
                [cx - 3, 46],
                [cx, 55],
            ],
            1.2,
            "p",
        );
        for (let y = 53; y < 67; y++) {
            const w = 3 + Math.round(Math.abs(Math.sin(y * 0.9)) * 1.4);
            area(cx - w, y, w * 2 + 1, 1, "b");
        }
        round(cx - 8, 61, 2.6, "b");
        round(cx + 8, 57, 2.6, "b");
        area(cx - 6, 60, 3, 2, "b");
        area(cx + 4, 56, 3, 2, "b");
        if (complete) {
            add(shipArt, cx, 70, false);
            glow(cx, 68, 6, "255 230 150");
            label_("KAPAL PESIAR", cx, 63);
        }
        // koridor menuju kapal dikosongkan, hiasan hanya di tepi
        things.forEach((t) => {
            const x = t.x / T,
                y = t.y / T;
            if (
                y > 45 &&
                Math.abs(x - cx - 0.5) < 7 &&
                (t.img.sway ||
                    [crate, stump, rock, shroom, bush].includes(t.img))
            )
                t.hidden = true;
        });
        boxes = boxes.filter(
            ([a, b, c, d]) =>
                !(
                    (a + c) / 2 > (cx - 4) * T &&
                    (a + c) / 2 < (cx + 5) * T &&
                    d > 45 * T
                ),
        );
        [54, 58, 62, 66].forEach((y) => {
            lantern(cx - 5, y);
            lantern(cx + 5, y);
        });
        add(crate, cx - 9, 61, false);
        add(stump, cx + 9, 57, false);
        add(crate, cx + 8, 56, false);
        const ground_ = mosaic([...portals.map((key) => colorsOf(key)[0])]);
        start(cx, cy + 3);
        progress(fragments, portals.length);

        const spotNear = () => SPOTS.find((s_) => near(s_.x, s_.y + 2, 2.2));
        const atShip = () => complete && near(cx, 64, 2);
        let told = null;
        onAct = () => {
            if (atShip()) return invite();
            const spot = spotNear();
            if (spot) photo(spot.name);
        };
        const todo = gates.find((g) => !done.includes(g.key));
        return {
            petals: "#f7a8c4",
            next: todo ? [todo.x, todo.y] : complete ? [cx, 64] : null,
            doors: Object.fromEntries(gates.map((g) => [g.key, g])),
            floor(g) {
                g.drawImage(ground_, 0, 0);
                g.drawImage(deco, 0, 0);
                if (complete)
                    for (let i = 0; i < 2; i++) {
                        const a = time * 0.7 + i * 3.14,
                            ox = cx * T + 8,
                            oy = (cy - 3) * T - 160;
                        g.fillStyle = "rgb(255 246 176 / .16)";
                        g.beginPath();
                        g.moveTo(ox, oy);
                        g.lineTo(
                            ox + Math.cos(a - 0.14) * 420,
                            oy + Math.sin(a - 0.14) * 190,
                        );
                        g.lineTo(
                            ox + Math.cos(a + 0.14) * 420,
                            oy + Math.sin(a + 0.14) * 190,
                        );
                        g.fill();
                    }
                g.font = "8px monospace";
                g.textAlign = "center";
                g.fillStyle = "#3a2038";
                g.fillText(
                    "PAPAN MISI · AKSI / ketuk",
                    (cx + 6) * T + 8,
                    (cy + 4) * T + 24,
                );
                SPOTS.forEach((s_) =>
                    g.fillText(
                        `📷 ${s_.name}`,
                        s_.x * T + 8,
                        (s_.y + 3) * T + 6,
                    ),
                );
            },
            update() {
                const hit = gates.find((g) => near(g.x, g.y));
                if (hit) travel(`${data.hubUrl}/${hit.key}`, colorsOf(hit.key));
                const here = atShip() ? "ship" : (spotNear()?.name ?? null);
                if (here && here !== told) {
                    if (here === "ship") invite();
                    else say(`${here}: tekan AKSI untuk berfoto.`);
                }
                told = here;
            },
        };
    },
    "aku-harus-pergi"() {
        grid(41, 80, "w");
        const lane = (y) => 20 + Math.round(Math.sin(y * 0.3) * 2);
        for (let y = 2; y < 77; y++)
            for (let x = 15; x <= 25; x++) {
                const edge = Math.abs(x - 20) < 4 + rnd(2);
                const main = Math.abs(x - lane(y)) <= 1;
                if (main || (edge && rnd() > 0.28)) map[y][x] = "b";
            }
        area(17, 3, 7, 8, "b");
        area(18, 70, 5, 7, "b");
        const boat = make(40, 24, (g) => {
            paint(g, "#5a3626", 4, 12, 32, 9);
            paint(g, "#8a5a36", 0, 10, 40, 4);
            paint(g, "#f7ead0", 20, 0, 12, 9);
            paint(g, "#3a2018", 18, 0, 2, 12);
        });
        for (let y = 8; y < 74; y += 6) {
            add(lamp, lane(y) - 1, y, false);
            add(boat, y % 4 ? 10 : 30, y + 2, false);
            if (y % 12 === 8) add(crate, lane(y) + 1, y + 3, false);
        }
        const debris = [],
            whole = map.map((row) => [...row]);
        let front = null;
        start(20, 74);
        progress(0, 1);
        const goal = fragment(20, 6);
        return {
            tint: "rgb(255 130 60 / .18)",
            petals: "#ffd58a",
            fall: true,
            restore() {
                map.forEach((row, y) => row.splice(0, row.length, ...whole[y]));
                front = null;
            },
            floor(g) {
                debris.forEach((d) => {
                    d.y += 0.5;
                    d.life--;
                    if (d.life > 0)
                        paint(
                            g,
                            "#8a4f2c",
                            d.x,
                            d.y + Math.sin(d.life) * 1.5,
                            d.w,
                            3,
                        );
                });
            },
            update(dt) {
                if (front === null && player.walk) front = 80;
                if (front !== null && !finished) {
                    front -= 1.7 * dt;
                    for (let y = Math.max(9, Math.floor(front)); y < H; y++)
                        for (let x = 15; x <= 25; x++)
                            if (
                                map[y][x] === "b" &&
                                rnd() < dt * (0.25 + (y - front) * 0.3)
                            ) {
                                map[y][x] = "w";
                                splash(x * T + 8, y * T + 8, 3);
                                sfx("crack", 0.25);
                                debris.push({
                                    x: x * T + rnd(6),
                                    y: y * T,
                                    w: 4 + rnd(9),
                                    life: 90,
                                });
                            }
                }
                debris.splice(0, Math.max(0, debris.length - 90));
                if (under() === "w")
                    drown("Byur! Tercebur. Coba lagi dari awal dermaga.");
                goal();
            },
        };
    },
    "tak-peka"() {
        const N = 19;
        const maze = Array.from({ length: N }, () => Array(N).fill("#"));
        const stack = [[1, 1]];
        maze[1][1] = ".";
        while (stack.length) {
            const [x, y] = stack.at(-1);
            const next = [
                [2, 0],
                [-2, 0],
                [0, 2],
                [0, -2],
            ].filter(
                ([a, b]) =>
                    maze[y + b]?.[x + a] === "#" && x + a > 0 && x + a < N - 1,
            );
            if (!next.length) {
                stack.pop();
                continue;
            }
            const [a, b] = next[Math.floor(rnd(next.length))];
            maze[y + b / 2][x + a / 2] = maze[y + b][x + a] = ".";
            stack.push([x + a, y + b]);
        }
        grid(N * 3, N * 3, "d");
        const ends = [];
        maze.forEach((row, j) =>
            row.forEach((c, i) => {
                if (c === "#") return area(i * 3, j * 3, 3, 3, "#");
                const exits = [
                    maze[j][i - 1],
                    maze[j][i + 1],
                    maze[j - 1]?.[i],
                    maze[j + 1]?.[i],
                ].filter((v) => v === ".").length;
                if (exits === 1 && !(i === 1 && j === 1))
                    ends.push([i * 3 + 1, j * 3 + 1]);
                if ((i * 5 + j * 3) % 17 === 0)
                    glow(i * 3 + 1, j * 3 + 1, 4, "255 80 200");
                if ((i + j * 7) % 13 === 0) add(crate, i * 3, j * 3, false);
            }),
        );
        start(4, 4);
        progress(0, 1);
        const goal = fragment(28, 28);
        return {
            tint: "rgb(60 20 120 / .2)",
            petals: "#ff9be0",
            spots: [0, 1, 2, 3].map(
                (i) => ends[Math.floor((i * ends.length) / 4)],
            ),
            speed: () => 1 + read * 0.18,
            boost: () => read,
            indoor: true,
            update: goal,
        };
    },
    "tak-mendua"() {
        grid(41, 90, "v");
        const lane = (y) => 20 + Math.round(Math.sin((y - 8) * 0.12) * 6);
        for (let y = 4; y < 86; y++) area(lane(y) - 4, y, 10, 1, "r");
        for (let y = 14; y < 78; y += 4)
            area(lane(y) + ((y >> 2) % 2 ? -4 : 4), y, 2, 2, "v");
        [70, 52, 34, 20].forEach((y, i) => {
            const side = i % 2 ? -1 : 1;
            area(side > 0 ? lane(y) : lane(y) - 11, y, 12, 2, "r");
            add(
                pix(
                    [
                        ".cc.cc.",
                        "cwccccc",
                        "ccccccc",
                        ".ccccc.",
                        "..ccc..",
                        "...c...",
                    ],
                    { c: "#ff7d9c", w: "#fff" },
                ),
                lane(y) + side * 10,
                y,
                false,
            ).name = "Hati lain?";
        });
        for (let y = 10; y < 84; y += 7) {
            lantern(lane(y) - 4, y);
            add(rock, lane(y + 3) + 5, y + 3, false);
        }
        start(lane(83), 83);
        progress(0, 1);
        const whole = map.map((row) => [...row]);
        let shaky = 0;
        const goal = fragment(20, 8);
        let wind = 0;
        return {
            tint: "rgb(30 40 80 / .15)",
            fall: true,
            deep: true,
            lean: () => wind * 0.22,
            restore() {
                map.forEach((row, y) => row.splice(0, row.length, ...whole[y]));
                shaky = 0;
            },
            floor(g) {
                const blow = Math.sign(wind) || 1,
                    from = Math.max(5, Math.floor(cam[1] / T)),
                    to = Math.min(85, from + Math.ceil(view.height / T) + 2);
                for (let y = from; y < to; y++) {
                    const mid = lane(y) * T + 8,
                        py = y * T;
                    // pagar tali di kedua tepi, dengan bendera yang menunjukkan arah angin
                    [
                        [-4, 0],
                        [5, 1],
                    ].forEach(([edge, side]) => {
                        const x = (lane(y) + edge) * T + (side ? 13 : 1),
                            next = (lane(y + 1) + edge) * T + (side ? 13 : 1);
                        g.strokeStyle = "#c9a26a";
                        g.lineWidth = 1;
                        g.beginPath();
                        g.moveTo(x, py - 6);
                        g.quadraticCurveTo(
                            (x + next) / 2 + wind * 5,
                            py + 5,
                            next,
                            py + 10,
                        );
                        g.stroke();
                        if (y % 3 === 0) {
                            paint(g, "#4a2f2a", x - 1, py - 9, 3, 16);
                            paint(g, "#ffd84d", x - 1, py - 11, 3, 2);
                        }
                        if (y % 9 === 0)
                            for (let k = 0; k < 8; k++)
                                paint(
                                    g,
                                    colorsOf(slug)[side],
                                    x + blow * (2 + k * 2),
                                    py - 9 + Math.sin(time * 9 + k * 0.8) * 2,
                                    2,
                                    7 - k / 2,
                                );
                    });
                    // mozaik hati sebagai penanda jalur utama, retakan, dan lumut
                    if (y % 4 === 0) {
                        const glowing =
                            (Math.floor(time * 5) + y / 4) % 5 === 0
                                ? "#fff0f4"
                                : "#ff7d9c";
                        [
                            [-4, 0, 3, 3],
                            [1, 0, 3, 3],
                            [-4, 2, 8, 2],
                            [-2, 4, 4, 2],
                            [-1, 6, 2, 1],
                        ].forEach(([dx, dy, a, b]) =>
                            paint(g, glowing, mid + dx, py + 4 + dy, a, b),
                        );
                    }
                    if (y % 5 === 2) {
                        paint(g, "#4a4458", mid - 30, py + 3, 9, 1);
                        paint(g, "#4a4458", mid - 23, py + 4, 1, 6);
                        paint(g, "#6f9a5a", mid + 34, py + 9, 7, 3);
                        paint(g, "#8fba6a", mid + 36, py + 8, 3, 2);
                    }
                }
                // kelopak terbang dan penunjuk angin
                for (let i = 0; i < 26; i++)
                    paint(
                        g,
                        i % 2 ? "#ff9fbb" : "#fff0f4",
                        cam[0] +
                            ((((i * 83 + time * 90 * wind) % view.width) +
                                view.width) %
                                view.width),
                        cam[1] + ((i * 61 + time * 14) % view.height),
                        3,
                        2,
                    );
                g.font = "bold 9px monospace";
                g.textAlign = "center";
                g.fillStyle = "#fff0b0";
                g.fillText(
                    Math.abs(wind) < 0.25
                        ? "ANGIN TENANG"
                        : `ANGIN ${(wind > 0 ? "▶" : "◀").repeat(Math.ceil(Math.abs(wind) * 3))}`,
                    player.x,
                    player.y - 52,
                );
                for (let i = 0; i < 30; i++)
                    paint(
                        g,
                        "rgb(220 235 255 / .5)",
                        player.x -
                            200 +
                            ((((i * 67 + time * 220 * (Math.sign(wind) || 1)) %
                                400) +
                                400) %
                                400),
                        player.y - 120 + ((i * 41) % 240),
                        6 + Math.abs(wind) * 18,
                        1,
                    );
            },
            update(dt) {
                wind = Math.sin(time * 0.7);
                if (!finished && player.y < 80 * T) player.x += wind * 20 * dt;
                // Cabang di luar jembatan utama runtuh kalau diinjak.
                const px = Math.floor(player.x / T),
                    py = Math.floor(player.y / T);
                if (
                    under() === "r" &&
                    (px < lane(py) - 5 || px > lane(py) + 6)
                ) {
                    if (!shaky) {
                        say("Jalan itu rapuh! Kembali ke jembatan utama.");
                        sfx("crack");
                    }
                    shaky += dt;
                    if (shaky > 0.45) {
                        for (let y = py - 1; y <= py + 1; y++)
                            for (let x = px - 1; x <= px + 1; x++)
                                if (map[y]?.[x] === "r") map[y][x] = "v";
                        splash(player.x, player.y, 24, "#b9b2cf");
                        sfx("crack");
                        shaky = 0.01;
                    }
                } else shaky = 0;
                if (under() === "v")
                    drown(
                        "Terdorong angin dan jatuh. Condongkan jalanmu melawan arah angin.",
                        "fall",
                    );
                goal();
            },
        };
    },
    "hilang-warasnya"() {
        grid(62, 56, "l");
        const isle = (x, y, r) => {
            round(x, y, r, "r");
            lantern(x - 2, y - 1);
            add(rock, x + 2, y + 2);
            add(crate, x + 2, y - 2);
        };
        [
            [31, 48, 5],
            [31, 31, 5],
            [9, 43, 4],
            [52, 43, 4],
            [9, 17, 4],
            [52, 17, 4],
            [30, 9, 6],
        ].forEach(([x, y, r]) => isle(x, y, r));
        [
            [
                [31, 48],
                [30, 31],
            ],
            [
                [30, 31],
                [32, 9],
            ],
            [
                [31, 48],
                [21, 46],
                [9, 43],
            ],
            [
                [31, 48],
                [42, 39],
                [52, 43],
            ],
            [
                [9, 43],
                [13, 30],
                [9, 17],
            ],
            [
                [52, 43],
                [47, 30],
                [52, 17],
            ],
            [
                [9, 17],
                [19, 14],
                [30, 11],
            ],
            [
                [52, 17],
                [41, 20],
                [31, 11],
            ],
        ].forEach((path) => brush(path, 1.3, "r"));
        // Retakan lava yang harus dilompati.
        [
            [27, 39, 9, 1],
            [27, 21, 9, 1],
            [19, 41, 1, 10],
            [43, 35, 1, 10],
            [6, 29, 12, 1],
            [43, 29, 12, 1],
        ].forEach(([x, y, w, h]) => area(x, y, w, h, "l"));
        add(
            make(96, 72, (g) => {
                for (let i = 0; i < 240; i++)
                    paint(
                        g,
                        ["#1c1826", "#322b40", "#4a4058"][i % 3],
                        20 + rnd(56),
                        14 + rnd(50),
                        4 + rnd(8),
                        4 + rnd(8),
                    );
                [18, 66].forEach((x) => paint(g, "#8a7d92", x, 2, 8, 22));
                [34, 56].forEach((x) => paint(g, "#ff2d2d", x, 32, 7, 4));
            }),
            31,
            5,
            false,
        );
        start(31, 50);
        progress(0, 1);
        onAct = () => {
            if (!jump) {
                jump = 0.75;
                sfx("jump");
            }
        };
        const goal = fragment(30, 10);
        return {
            tint: "rgb(120 10 30 / .2)",
            petals: "#ff8a3c",
            fall: true,
            spots: [
                [9, 43],
                [52, 43],
                [9, 17],
                [52, 17],
            ],
            update() {
                if (!jump && under() === "l")
                    drown(
                        "Tercebur ke lava. Tekan Space atau AKSI sebelum celah.",
                        "lava",
                    );
                goal();
            },
        };
    },
    "pesan-rindu"() {
        grid(56, 46, ".");
        const river = (x) => 24 + Math.round(Math.sin(x * 0.2) * 5);
        const road = (y) => 22 + Math.round(Math.sin(y * 0.25) * 4);
        for (let x = 0; x < W; x++) area(x, river(x), 1, 4, "w");
        for (let y = 2; y < H; y++) area(road(y), y, 3, 1, "p");
        for (let x = 4; x < 52; x++) {
            area(x, 12 + Math.round(Math.sin(x * 0.3) * 3), 1, 2, "p");
            area(x, 38 + Math.round(Math.cos(x * 0.22) * 3), 1, 2, "p");
        }
        for (const x of [10, road(26), 44]) area(x, river(x) - 6, 3, 16, "b");
        const home = (x, y, c) => {
            add(boxed(house(c), [0, 64, 30]), x, y);
            glow(x, y - 1);
            add(crate, x + 3, y);
            add(stump, x - 3, y);
        };
        [
            [8, 8, "#8a4b5c"],
            [36, 8, "#4f5f8f"],
            [14, 43, "#7a5a3a"],
            [46, 43, "#8a4b5c"],
            [50, 16, "#4f5f8f"],
        ].forEach(([x, y, c]) => home(x, y, c));
        add(
            boxed(
                make(40, 80, (g) => {
                    paint(g, "#8a6a58", 10, 20, 20, 60);
                    paint(g, "#c4555a", 4, 6, 32, 16);
                    paint(g, "#ffcf6a", 15, 30, 10, 12);
                }),
                [0, 20, 20],
            ),
            22,
            3,
        );
        forest(70, "autumn");
        scatter(70, () => bush, ".", false);
        scatter(20, () => shroom, ".", false);
        scatter(12, () => stump);
        start(road(43), 43);
        let goal = null,
            ready = false;
        const collect = pickups(
            [
                [5, 12],
                [50, 9],
                [6, 38],
                [48, 36],
                [32, 15],
            ],
            () => {
                ready = true;
                say("Bawa lentera ke Menara Pos di utara.");
            },
        );
        for (let i = 0; i < 40; i++)
            glows.push({
                x: rnd(W * T),
                y: rnd(H * T),
                r: 7,
                color: "220 255 120",
                fly: i + 1,
            });
        return {
            tint: "rgb(30 30 90 / .35)",
            petals: "#eaff8a",
            target: () => (ready ? [22, 5] : null),
            update() {
                collect();
                if (ready && near(22, 5, 2)) {
                    ready = false;
                    glow(22, 1, 6);
                    goal = fragment(22, 8);
                }
                goal?.();
            },
        };
    },
    ytta() {
        grid(44, 20, "#");
        round(10, 10, 7, "f");
        round(33, 10, 7, "d");
        area(5, 4, 11, 4, "f");
        area(28, 5, 11, 11, "d");
        brush(
            [
                [6, 14],
                [3, 11],
                [5, 6],
            ],
            1.2,
            "f",
        );
        brush(
            [
                [36, 4],
                [41, 9],
                [37, 15],
            ],
            1.2,
            "d",
        );
        for (let x = 5; x < 16; x++) add(shelf, x, 4);
        [
            [5, 8],
            [15, 9],
            [6, 14],
            [13, 15],
        ].forEach(([x, y]) => lantern(x, y));
        const table = boxed(
            make(30, 22, (g) => {
                paint(g, "#5a3626", 3, 10, 4, 12);
                paint(g, "#5a3626", 23, 10, 4, 12);
                paint(g, "#a8693a", 0, 6, 30, 7);
                paint(g, "#fff1c9", 6, 3, 7, 4);
                paint(g, "#fff1c9", 14, 3, 7, 4);
                paint(g, "#b0453f", 13, 3, 1, 4);
                paint(g, "#ffcf6a", 24, 0, 2, 6);
            }),
            [0, 26, 9],
        );
        const chair = boxed(
            make(18, 20, (g) => {
                paint(g, "#7a2f4a", 2, 0, 14, 14);
                paint(g, "#a8435f", 0, 9, 18, 7);
                paint(g, "#3a2018", 2, 16, 3, 4);
                paint(g, "#3a2018", 13, 16, 3, 4);
            }),
            [0, 14, 8],
        );
        const globe = boxed(
            make(16, 24, (g) => {
                paint(g, "#3fb8d0", 3, 1, 10, 12);
                paint(g, "#3fb8d0", 1, 3, 14, 8);
                paint(g, "#4f9a45", 4, 3, 5, 4);
                paint(g, "#4f9a45", 9, 8, 4, 3);
                paint(g, "#d0a23c", 7, 13, 2, 8);
                paint(g, "#5a3626", 2, 21, 12, 3);
            }),
            [0, 12, 6],
        );
        const speaker = boxed(
            make(18, 30, (g) => {
                paint(g, "#17132a", 0, 0, 18, 30);
                paint(g, "#8a7ad0", 4, 4, 10, 8);
                paint(g, "#17132a", 7, 6, 4, 4);
                paint(g, "#8a7ad0", 3, 15, 12, 12);
                paint(g, "#17132a", 7, 19, 4, 4);
            }),
            [0, 16, 10],
        );
        [
            [5, 7],
            [5, 12],
            [15, 7],
            [15, 12],
        ].forEach(([x, y]) => add(shelf, x, y));
        add(table, 8, 9);
        add(table, 13, 11);
        add(chair, 7, 11);
        add(chair, 12, 9);
        add(globe, 7, 7);
        add(speaker, 27, 9);
        add(speaker, 39, 9);
        add(speaker, 27, 13);
        add(speaker, 39, 13);
        const sign = (g, text, x, y) => {
            g.font = "bold 8px monospace";
            g.textAlign = "center";
            paint(g, "#3a2018", x * T - 38, y * T - 9, 76, 13);
            paint(g, "#d0a23c", x * T - 36, y * T - 7, 72, 9);
            g.fillStyle = "#201634";
            g.fillText(text, x * T, y * T);
        };
        const secret = add(gem("#d98cff"), 12, 4, false);
        secret.y += 1;
        const tiles = [];
        for (let x = 28; x < 39; x += 2)
            for (let y = 5; y < 16; y += 2) tiles.push([x, y]);
        let open = false,
            lit = 0,
            hit = false;
        onAct = () => {
            if (open || !near(12, 5, 2)) return say("Cari rak yang berkedip.");
            open = true;
            start(33, 15);
            reset("Injak ubin yang menyala.");
        };
        start(10, 14);
        progress(0, 10);
        const goal = fragment(33, 5);
        return {
            indoor: "room",
            floor(g) {
                // karpet, papan nama, dan lampu disko
                paint(g, "#7a2f4a", 8 * T, 10 * T, 6 * T, 4 * T);
                paint(g, "#d0a23c", 8 * T + 3, 10 * T + 3, 6 * T - 6, 2);
                paint(g, "#d0a23c", 8 * T + 3, 14 * T - 5, 6 * T - 6, 2);
                sign(g, "PERPUSTAKAAN", 10, 6);
                sign(g, "RUANG DANSA", 33, 7);
                for (let i = 0; i < 10; i++) {
                    const a = time * 0.8 + i * 0.63;
                    paint(
                        g,
                        `hsl(${(i * 36 + time * 60) % 360} 90% 65% / .35)`,
                        33 * T + Math.cos(a) * (30 + i * 7),
                        10 * T + Math.sin(a) * (20 + i * 4),
                        8,
                        6,
                    );
                }
                if (!open) return;
                const next = Math.floor(time / 1.6);
                if (next !== lit) {
                    lit = next;
                    hit = false;
                }
                const [x, y] = tiles[(lit * 7 + 3) % tiles.length];
                paint(g, hit ? "#39ff8f" : accent, x * T, y * T, T, T);
                if (!hit && count < 10 && near(x, y)) {
                    hit = true;
                    progress(count + 1, 10);
                }
            },
            update() {
                secret.hidden = open || time % 1 > 0.6;
                if (count >= 10) goal();
            },
        };
    },
    "sedih-harus-kau-buang"() {
        grid(44, 80, ".");
        const lane = (y) => 12 + Math.round(Math.sin(y * 0.16) * 5);
        for (let y = 20; y < 78; y++) area(lane(y) - 2, y, 5, 1, "p");
        area(4, 4, 36, 17, ".");
        const ledges = [66, 54, 42, 30];
        ledges.forEach((y) => area(0, y, 26, 1, "c"));
        area(25, 21, 1, 59, "#");
        const chute = (y) => 32 + Math.round(Math.sin(y * 0.2) * 3);
        for (let y = 20; y < 72; y++)
            area(chute(y) - 2 - (y % 7 === 0), y, 5 + (y % 5 === 0), 1, "i");
        round(32, 74, 6, "w");
        brush(
            [
                [chute(71), 70],
                [32, 75],
            ],
            2,
            "i",
        );
        const dead = tree(trees.dead);
        for (let y = 24; y < 76; y += 3)
            if (!ledges.some((l) => Math.abs(l - y) < 3))
                [-4, 4].forEach((d) => add(dead, lane(y) + d, y));
        for (let y = 30; y < 70; y += 5) add(rock, chute(y) - 1 + (y % 3), y);
        forest(30, "autumn");
        scatter(120, () => bush, ".", false);
        scatter(20, () => shroom, ".", false);
        brush(
            [
                [12, 20],
                [20, 15],
                [14, 8],
                [26, 6],
                [36, 11],
                [32, 19],
            ],
            1.1,
            "p",
        );
        brush(
            [
                [20, 15],
                [30, 13],
                [36, 11],
            ],
            0.9,
            "p",
        );
        round(7, 8, 2.6, "w");
        round(22, 10, 2.2, "w");
        const mill = make(56, 72, () => {}),
            turn = () => {
                const g = mill.getContext("2d");
                g.clearRect(0, 0, 56, 72);
                for (let y = 26; y < 72; y++)
                    paint(
                        g,
                        y % 12 < 6 ? "#f0e8da" : "#d8c8b0",
                        28 - 8 - (y - 26) / 8,
                        y,
                        16 + (y - 26) / 4,
                        1,
                    );
                paint(g, "#c4555a", 18, 18, 20, 10);
                paint(g, "#5a3626", 24, 58, 9, 14);
                for (let k = 0; k < 4; k++) {
                    const a = time * 1.5 + k * 1.57;
                    for (let r = 4; r < 26; r += 2)
                        paint(
                            g,
                            r % 8 < 4 ? "#8a5a36" : "#fff1c9",
                            26 + Math.cos(a) * r,
                            22 + Math.sin(a) * r,
                            5,
                            5,
                        );
                }
            };
        mill.box = [[0, 20, 8]];
        [
            [10, 16],
            [36, 7],
            [26, 18],
        ].forEach(([x, y]) => add(mill, x, y));
        [
            [16, 6],
            [30, 8],
            [24, 14],
            [38, 17],
            [6, 18],
        ].forEach(([x, y], i) => {
            add(swaying(tree(trees[i % 2 ? "sakura" : "autumn"])), x, y);
            glow(x, y - 2, 2, "255 230 160");
        });
        const meadow = mosaic(["#ff8fb0", "#ffd84d", "#9be7ff", "#b58cff"]);
        const blooms = Array.from({ length: 420 }, () => [
            (4 + rnd(36)) * T,
            (4 + rnd(17)) * T,
            Math.floor(rnd(4)),
        ]);
        start(lane(76), 76);
        progress(0, 1);
        onAct = () => {
            if (!jump) {
                jump = 0.75;
                sfx("jump");
            }
        };
        const goal = fragment(32, 75);
        let wet = false;
        const high = () => player.y < 22 * T || player.x > 27 * T;
        return {
            petals: "#f7a8c4",
            get fog() {
                return !high();
            },
            floor(g) {
                turn();
                g.drawImage(meadow, 0, 0);
                blooms.forEach(([x, y, c]) => {
                    if (map[Math.floor(y / T)][Math.floor(x / T)] !== ".")
                        return;
                    const bob = Math.sin(time * 2 + x) * 1.5;
                    paint(g, "#2f7a45", x + 1, y, 1, 5);
                    paint(
                        g,
                        ["#ff8fb0", "#ffd84d", "#fff", "#b58cff"][c],
                        x - 1 + bob,
                        y - 2,
                        5,
                        4,
                    );
                });
                // pelangi dan layang-layang
                [
                    "#ff6f7d",
                    "#ffb04a",
                    "#ffe36b",
                    "#7de08a",
                    "#6bc2ff",
                    "#b58cff",
                ].forEach((color, i) => {
                    g.strokeStyle = color + "88";
                    g.lineWidth = 4;
                    g.beginPath();
                    g.arc(22 * T, 17 * T, 230 - i * 5, 3.6, 5.8);
                    g.stroke();
                });
                [
                    [8, 6],
                    [18, 12],
                    [33, 5],
                    [28, 16],
                ].forEach(([x, y], i) => {
                    const kx = x * T + Math.sin(time + i) * 22,
                        ky = y * T - 34 + Math.cos(time * 1.4 + i) * 9;
                    g.fillStyle = ["#ff6f7d", "#ffd84d", "#6bc2ff", "#b58cff"][
                        i
                    ];
                    g.beginPath();
                    g.moveTo(kx, ky - 11);
                    g.lineTo(kx + 8, ky);
                    g.lineTo(kx, ky + 13);
                    g.lineTo(kx - 8, ky);
                    g.fill();
                    for (let t = 0; t < 7; t++)
                        paint(
                            g,
                            "#fff",
                            kx + Math.sin(time * 5 + t) * 3,
                            ky + 13 + t * 5,
                            2,
                            2,
                        );
                });
            },
            target: () =>
                under() === "i"
                    ? [32, 75]
                    : player.y < 24 * T
                      ? [chute(22), 22]
                      : [12, 10],
            task: () =>
                under() === "i"
                    ? "Meluncur sampai kolam"
                    : player.y < 24 * T || player.x > 26 * T
                      ? "Ke jalur air di timur"
                      : "Daki: tekan AKSI di tiap tebing",
            update(dt) {
                const sliding = under() === "i" && player.y < 72 * T;
                if (sliding) {
                    if (open(player.x, player.y + 150 * dt))
                        player.y += 150 * dt;
                    player.x +=
                        (chute(Math.floor(player.y / T)) * T + 8 - player.x) *
                        dt *
                        1.5;
                    splash(player.x, player.y + 2, 2);
                }
                if (!wet && player.x > 26 * T && player.y > 71 * T) {
                    wet = true;
                    splash(player.x, player.y, 60);
                    say("Byur! Kamu mendarat di kolam.");
                }
                goal();
            },
        };
    },
    fatamorgana() {
        grid(48, 40, "s");
        const cactus = make(20, 34, (g) => {
            paint(g, "#2f8a55", 8, 4, 6, 30);
            paint(g, "#2f8a55", 2, 12, 4, 10);
            paint(g, "#2f8a55", 2, 20, 8, 4);
            paint(g, "#2f8a55", 16, 8, 4, 10);
            paint(g, "#8fdc8a", 10, 6, 1, 26);
        });
        scatter(60, () => rock, "s", false);
        scatter(20, () => stump, "s");
        scatter(30, () => cactus, "s", false);
        const palm = (g, x, y) => {
            for (let i = 0; i < 9; i++)
                paint(
                    g,
                    i % 2 ? "#8a5a36" : "#a8713f",
                    x + Math.round(Math.sin(i / 5) * 4),
                    y - i * 4,
                    5,
                    4,
                );
            [
                [-1, -0.5],
                [1, -0.5],
                [-1, 0.2],
                [1, 0.2],
                [-0.3, -1],
                [0.4, -0.9],
            ].forEach(([dx, dy], k) => {
                for (let i = 1; i < 14; i++)
                    paint(
                        g,
                        k % 2 ? "#2f9e5b" : "#1f7a4a",
                        x + 5 + dx * i,
                        y - 36 + dy * i + (i * i) / 14,
                        4,
                        Math.max(1, 5 - i / 3),
                    );
            });
            paint(g, "#6b4330", x + 3, y - 34, 4, 4);
            paint(g, "#6b4330", x + 7, y - 33, 4, 4);
        };
        const oasis = make(112, 88, (g) => {
            [
                ["#f7e3b0", 108],
                ["#7fdbe0", 98],
                ["#3fb8d0", 82],
                ["#2a93b8", 56],
            ].forEach(([color, wide], ring) => {
                for (let i = 0; i < 36 - ring * 7; i++) {
                    const w =
                        wide *
                            Math.sin(
                                ((i + 0.7) / (36.4 - ring * 7)) * Math.PI,
                            ) **
                                0.6 +
                        Math.sin(i * 1.7 + ring) * 4;
                    paint(g, color, 56 - w / 2, 50 + ring * 3 + i, w, 1);
                }
            });
            [
                [30, 62],
                [68, 74],
                [74, 60],
            ].forEach(([x, y]) => {
                paint(g, "#4f9a45", x, y, 9, 4);
                paint(g, "#ff9fc0", x + 3, y - 2, 3, 3);
            });
            paint(g, "#e8ffff", 44, 68, 16, 1);
            paint(g, "#e8ffff", 56, 78, 10, 1);
            palm(g, 14, 54);
            palm(g, 84, 50);
        });
        add(oasis, 40, 36, false);
        const mirages = [
            [10, 9],
            [38, 28],
            [36, 7],
        ].map(([x, y]) => ({ x, y, thing: add(oasis, x, y, false) }));
        const route = [
            [36, 14],
            [10, 30],
            [8, 7],
        ];
        const crystal = add(gem("#ffffff"), ...route[0], false);
        let goal = null;
        start(24, 22);
        progress(0, 3);
        return {
            petals: "#f6d08a",
            target: () => (goal ? [40, 34] : route[count]),
            floor(g) {
                if (count >= 3 || goal) return;
                // pilar cahaya di atas kristal, bukan penunjuk arah
                const [x, y] = route[count];
                paint(
                    g,
                    `rgb(255 246 160 / ${0.3 + Math.sin(time * 4) * 0.12})`,
                    x * T + 3,
                    y * T - 90,
                    10,
                    100,
                );
            },
            update() {
                mirages.forEach((m) => {
                    const d =
                        Math.hypot(player.x - m.thing.x, player.y - m.thing.y) /
                        T;
                    m.thing.alpha =
                        Math.max(0, Math.min(0.85, (d - 4) / 6)) *
                        (0.85 + Math.sin(time * 5) * 0.15);
                    if (d < 6 && !m.seen) {
                        m.seen = true;
                        say(
                            "Oasis itu cuma fatamorgana. Ia menguap saat didekati.",
                        );
                    }
                });
                if (!goal && near(...route[count])) {
                    progress(count + 1, 3);
                    if (count < 3)
                        Object.assign(crystal, {
                            x: route[count][0] * T + 8,
                            y: route[count][1] * T + 14,
                        });
                    else {
                        crystal.hidden = true;
                        goal = fragment(40, 34);
                        say("Oasis yang nyata ada di tenggara.");
                    }
                }
                goal?.();
            },
        };
    },
    "sorak-sepi"() {
        grid(30, 44, "v");
        [
            [
                [14, 41],
                [15, 33],
                [6, 33],
            ],
            [
                [6, 33],
                [7, 23],
            ],
            [
                [7, 23],
                [16, 21],
                [22, 23],
            ],
            [
                [22, 23],
                [21, 15],
            ],
            [
                [21, 15],
                [13, 15],
            ],
            [
                [13, 15],
                [14, 8],
            ],
        ].forEach((path) => brush(path, 1.4, "r"));
        area(8, 3, 12, 6, "f");
        [
            [9, 4],
            [19, 4],
        ].forEach(([x, y]) => lantern(x, y));
        add(
            make(16, 28, (g) => {
                paint(g, "#aab", 7, 8, 2, 20);
                paint(g, "#eee", 4, 0, 8, 10);
            }),
            14,
            4,
        );
        start(14, 40);
        progress(0, 1);
        let pulse = 0;
        onAct = () => {
            pulse = time;
        };
        const goal = fragment(14, 6);
        return {
            eye: () => {
                const phase = (time % 4.5) / 0.8;
                const blink =
                    phase < 1 ? (1 + Math.cos(phase * Math.PI * 2)) / 2 : 1;
                return Math.max(
                    0.12,
                    blink * (1 - Math.min(0.7, (time - pulse) * 0.25)),
                );
            },
            update() {
                if (time - pulse > 4) onAct();
                goal();
            },
        };
    },
};
worlds["sumpah-percuma"] = worlds["pesan-rindu"];

const level = (worlds[festival ? "festival" : (slug ?? "hub")] ?? worlds.hub)();
Object.assign(player, spawn);
const ENDS = {
    "aku-harus-pergi": [20, 8],
    "tak-peka": [28, 28],
    "tak-mendua": [20, 8],
    "hilang-warasnya": [30, 10],
    "pesan-rindu": [22, 6],
    ytta: [12, 6],
    "sedih-harus-kau-buang": [12, 10],
    fatamorgana: [36, 14],
    "sorak-sepi": [14, 7],
    "sumpah-percuma": [22, 6],
};
if (!slug && !festival) papers = [{ thing: add(paper, 31, 40, false) }];
if (ENDS[slug]) story(...ENDS[slug]);
if (!slug)
    trophies = [...portals, ...Object.keys(data.bonus)]
        .filter((key) => done.includes(key) && level.doors?.[key])
        .map((key) => ({ ...level.doors[key], key, small: true }));
else if (cleared)
    trophies = [
        {
            x: Math.floor(spawn.x / T),
            y: Math.floor(spawn.y / T) - 1,
            key: slug,
        },
    ];
if (cleared)
    scatter(
        90,
        () =>
            pix([".a.", "aya", ".a.", ".g.", ".g."], {
                a: colorsOf(slug ?? "ytta")[Math.floor(rnd(3))],
                y: "#fff6b0",
                g: "#3f8f45",
            }),
        ".pfsrdb",
        false,
    );
const foot = (x, y) => {
    const t = map[Math.floor(y / T)]?.[Math.floor(x / T)];
    return (
        Boolean(t) &&
        t[0] !== "#" &&
        (TILE[t][2] || Boolean(level.fall) || (t === "c" && jump > 0))
    );
};
const open = (x, y) =>
    [
        [-5, 0],
        [5, 0],
        [-5, 5],
        [5, 5],
    ].every(([dx, dy]) => foot(x + dx, y + dy)) && !blocked(x, y + 5);
function abyss(x, y) {
    const px = x * T,
        py = y * T,
        n = (x * 73 + y * 151) % 97;
    paint(ctx, "#0b0a18", px, py, T, T);
    if (n % 31 === 0) paint(ctx, "#2a2850", px + 5, py + 7, 2, 2);
    // Tebing batu di bawah pijakan, makin gelap ke bawah.
    for (let depth = 1; depth <= 5; depth++) {
        const above = map[y - depth]?.[x];
        if (!above || above === "v") continue;
        const shade = 92 - depth * 15;
        paint(
            ctx,
            `rgb(${shade} ${shade - 8} ${shade + 18})`,
            px,
            py,
            T,
            depth === 5 ? 6 + (n % 10) : T,
        );
        paint(ctx, "rgb(0 0 0 / .45)", px + (n % 9) + 2, py, 2, T - 3);
        if (depth === 1) paint(ctx, "#b9b2cf", px, py, T, 2);
        break;
    }
}
function roomWall(x, y) {
    const px = x * T,
        py = y * T,
        below = map[y + 1]?.[x];
    paint(ctx, "#100c1e", px, py, T, T);
    if (!below || below[0] === "#") return;
    paint(ctx, x < 22 ? "#6b2f3a" : "#2b1e55", px, py - 10, T, T + 10);
    paint(ctx, x < 22 ? "#843c46" : "#3c2a72", px + 3, py - 10, 4, T + 8);
    paint(ctx, "#d0a23c", px, py - 10, T, 2);
    paint(ctx, "#3a2018", px, py + 12, T, 4);
}
// Kabut bergerak lebih lambat dari jembatan supaya jurangnya terasa dalam.
function mist(cx, cy) {
    for (let layer = 1; layer <= 3; layer++)
        for (let i = 0; i < 6; i++) {
            const x =
                    (i * 190 + time * layer * 9 - cx * layer * 0.15) %
                    (view.width + 260),
                y =
                    (i * 137 + layer * 60 - cy * layer * 0.15) %
                    (view.height + 120);
            ctx.fillStyle = `rgb(150 150 210 / ${0.035 * layer})`;
            ctx.beginPath();
            ctx.ellipse(
                cx + ((x + view.width + 260) % (view.width + 260)) - 130,
                cy + ((y + view.height + 120) % (view.height + 120)) - 60,
                70 + layer * 18,
                16 + layer * 4,
                0,
                0,
                6.3,
            );
            ctx.fill();
        }
}
function render() {
    const focus = level.focus?.() ?? player;
    const cx = Math.round(
        W * T < view.width
            ? (W * T - view.width) / 2
            : Math.max(
                  0,
                  Math.min(W * T - view.width, focus.x - view.width / 2),
              ),
    );
    const cy = Math.round(
        Math.max(0, Math.min(H * T - view.height, focus.y - view.height / 2)),
    );
    paint(ctx, sky, 0, 0, view.width, view.height);
    cam = [cx, cy];
    ctx.save();
    ctx.translate(-cx, -cy);
    for (let y = Math.floor(cy / T); y <= (cy + view.height) / T; y++) {
        for (let x = Math.floor(cx / T); x <= (cx + view.width) / T; x++) {
            let t = map[y]?.[x];
            if (!t) continue;
            const wall = t === "#";
            if (t.length > 1) t = t.slice(1);
            if (t === "v") {
                abyss(x, y);
                continue;
            }
            if (wall && level.indoor === "room") {
                roomWall(x, y);
                continue;
            }
            const [base, dot] = TILE[t],
                px = x * T,
                py = y * T,
                n = (x * 73 + y * 151) % 97;
            paint(ctx, base, px, py, T, T);
            if ("wl".includes(t)) {
                paint(
                    ctx,
                    dot,
                    px + 4 + Math.sin(time * 2 + x + y * 2) * 4,
                    py + (n % 12),
                    6,
                    1,
                );
                if (n % 13 === 0)
                    paint(
                        ctx,
                        t === "w" ? "#7fb04a" : "#ffd36b",
                        px + 4,
                        py + 6,
                        6,
                        3,
                    );
            } else if ("bf".includes(t)) {
                paint(ctx, dot, px, py + 7, T, 1);
                paint(ctx, dot, px, py + 15, T, 1);
                paint(ctx, dot, px + (n % 14), py, 1, 7);
            } else if ("prd".includes(t)) {
                paint(ctx, dot, px, py + 15, T, 1);
                paint(ctx, dot, px + (y % 2 ? 4 : 11), py, 1, 15);
                paint(ctx, "rgb(255 255 255 / .18)", px + 1, py + 1, 8, 1);
            } else
                for (let i = 0; i < 5; i++)
                    paint(
                        ctx,
                        dot,
                        px + ((n * (i + 3)) % 14),
                        py + ((n * (i + 7)) % 13),
                        1,
                        3,
                    );
            // Tepi dan bayangan supaya daratan terasa bertingkat.
            const below = map[y + 1]?.[x];
            if (TILE[t][2] && below && "wvl".includes(below)) {
                paint(ctx, "#5a3a34", px, py + T, T, 7);
                paint(ctx, "rgb(0 0 0 / .3)", px, py + T + 7, T, 4);
            }
            if (TILE[t][2] && n % 11 === 0 && !wall) {
                if (t === ".") {
                    paint(
                        ctx,
                        ["#fff", "#ffd84d", "#ff8fb0"][n % 3],
                        px + 6,
                        py + 6,
                        3,
                        3,
                    );
                    paint(ctx, "#2f6b3a", px + 7, py + 9, 1, 4);
                } else if (t === "s") {
                    paint(ctx, "#f7ead0", px + 3, py + 9, 8, 2);
                    paint(ctx, "#b9894a", px + 9, py + 4, 4, 3);
                } else {
                    paint(ctx, "rgb(0 0 0 / .25)", px + 4, py + 5, 1, 5);
                    paint(ctx, "rgb(0 0 0 / .25)", px + 5, py + 9, 5, 1);
                    paint(ctx, "#7fa86a", px + 11, py + 11, 3, 2);
                }
            }
            if (t === "w" && n % 17 === 3)
                for (let i = 0; i < 4; i++)
                    paint(
                        ctx,
                        "#2f7a52",
                        px + 2 + i * 3,
                        py + 3 + (i % 2) * 2,
                        1,
                        9,
                    );
            if (wall) {
                paint(ctx, dot, px, py, T, 4);
                paint(ctx, "rgb(0 0 0 / .25)", px, py + 12, T, 4);
            }
        }
    }
    if (level.deep) mist(cx, cy);
    level.floor?.(ctx);
    pedestals();
    [...things, { y: player.y + 5, hero: true }]
        .sort((a, b) => a.y - b.y)
        .forEach((t) => {
            if (t.hidden) return;
            ctx.globalAlpha = t.alpha ?? 1;
            if (
                !t.hero &&
                t.img.height > 30 &&
                t.y > player.y + 6 &&
                t.y - t.img.height < player.y - 14 &&
                Math.abs(t.x - player.x) < t.img.width / 2
            )
                ctx.globalAlpha *= 0.45;
            if (t.locked) ctx.globalAlpha = 0.25;
            if (t.hero) {
                if (sink) {
                    const k = Math.max(0, sink - 0.2) / 0.7;
                    ctx.save();
                    ctx.translate(player.x, player.y - 10);
                    ctx.rotate((1 - k) * 5);
                    ctx.scale(k, k);
                    ctx.drawImage(hero, 0, 0, 32, 47, -16, -24, 32, 47);
                    ctx.restore();
                    return;
                }
                const boost = level.boost?.() ?? 0;
                if (boost) {
                    for (let i = 1; i <= boost; i++)
                        paint(
                            ctx,
                            `rgb(255 243 107 / ${0.5 - i * 0.09})`,
                            player.x + (player.left ? 8 + i * 7 : -14 - i * 7),
                            player.y - 8 - i * 4,
                            7,
                            2,
                        );
                    ctx.font = "8px monospace";
                    ctx.textAlign = "center";
                    ctx.fillStyle = "#fff36b";
                    ctx.fillText(
                        "»".repeat(boost) + " cepat",
                        player.x,
                        player.y - 46,
                    );
                }
                const lift = jump ? Math.sin((jump / 0.75) * Math.PI) * 18 : 0;
                paint(
                    ctx,
                    "rgb(0 0 0 / .3)",
                    player.x - 8,
                    player.y + 1,
                    16,
                    4,
                );
                ctx.save();
                ctx.translate(player.x, player.y);
                ctx.rotate(level.lean?.() ?? 0);
                ctx.translate(-player.x, -player.y);
                ctx.drawImage(
                    hero,
                    player.walk
                        ? ((Math.floor(player.walk * 8) % 2) + 1) * 32
                        : 0,
                    player.left ? 48 : 0,
                    32,
                    47,
                    Math.round(player.x - 16),
                    Math.round(player.y - 42 - lift),
                    32,
                    47,
                );
                ctx.restore();
            } else {
                const solidThing = t.img.box;
                if (solidThing && t.img.height > 12) {
                    ctx.fillStyle = "rgb(10 5 30 / .25)";
                    ctx.beginPath();
                    ctx.ellipse(
                        t.x + DAY[3],
                        t.y - 1,
                        t.img.width * 0.28 * DAY[4],
                        4,
                        0,
                        0,
                        6.3,
                    );
                    ctx.fill();
                }
                const bob =
                    !solidThing && t.img.height <= 24
                        ? Math.sin(time * 4 + t.x) * 2 - 1
                        : 0;
                ctx.save();
                ctx.translate(Math.round(t.x), Math.round(t.y + bob));
                if (t.img.sway)
                    ctx.transform(
                        1,
                        0,
                        Math.sin(time * 1.4 + t.x) * 0.03,
                        1,
                        0,
                        0,
                    );
                ctx.drawImage(
                    t.img,
                    -Math.round(t.img.width / 2),
                    -t.img.height,
                );
                if (bob && (time + t.x) % 1.2 < 0.3)
                    paint(ctx, "#fff", 6, -t.img.height - 2, 2, 2);
                ctx.restore();
            }
            ctx.globalAlpha = 1;
            t.spark?.forEach((color, i) => {
                for (let k = 0; k < 4; k++) {
                    const a = time * 2 + k * 1.57 + i;
                    paint(
                        ctx,
                        color,
                        t.x + Math.cos(a) * (6 + i * 5),
                        t.y - 18 + Math.sin(a) * (10 + i * 5),
                        2,
                        2,
                    );
                }
            });
            if (t.name) {
                ctx.font = "8px monospace";
                ctx.textAlign = "center";
                paint(
                    ctx,
                    "#17132fcc",
                    t.x - t.name.length * 2.6,
                    t.y - 58,
                    t.name.length * 5.2,
                    11,
                );
                ctx.fillStyle = "#fff";
                ctx.fillText(t.name, t.x, t.y - 50);
            }
        });
    drops.forEach((d) => paint(ctx, d.color, d.x, d.y, 3, 3));
    dust.forEach((d) =>
        paint(
            ctx,
            `rgb(255 240 210 / ${d.life})`,
            d.x,
            d.y - (0.5 - d.life) * 10,
            3,
            3,
        ),
    );
    if (cleared)
        for (let i = 0; i < 60; i++) {
            const x = cx + ((i * 131) % view.width),
                y =
                    cy +
                    ((((i * 83 - time * 18) % view.height) + view.height) %
                        view.height);
            if ((time * 3 + i) % 4 < 2) {
                paint(ctx, "#fff6b0", x - 2, y, 5, 1);
                paint(ctx, "#fff6b0", x, y - 2, 1, 5);
            }
        }
    arrow();
    if (level.tint) paint(ctx, level.tint, cx, cy, view.width, view.height);
    paint(ctx, DAY[1], cx, cy, view.width, view.height);
    monuments();
    ctx.globalCompositeOperation = "lighter";
    glows.forEach(({ x: gx, y: gy, r, color, fly }) => {
        const x = gx + (fly ? Math.sin(time + fly) * 14 : 0),
            y = gy + (fly ? Math.cos(time * 0.7 + fly) * 10 : 0);
        const light = ctx.createRadialGradient(x, y, 0, x, y, r);
        light.addColorStop(
            0,
            `rgb(${color} / ${Math.min(0.75, 0.3 * DAY[2] * (0.92 + Math.sin(time * 7 + gx) * 0.08))})`,
        );
        light.addColorStop(1, `rgb(${color} / 0)`);
        ctx.fillStyle = light;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
    ctx.restore();
    flyers();
    aurora();
    if (level.petals)
        for (let i = 0; i < 45; i++)
            paint(
                ctx,
                level.petals,
                (i * 97 + time * (12 + (i % 5) * 4)) % view.width,
                (i * 53 + time * (9 + (i % 7) * 3)) % view.height,
                2,
                2,
            );
    if (level.eye) {
        const open_ = level.eye(),
            cx2 = player.x - cx,
            cy2 = player.y - cy - 16,
            w = 170,
            h = 120 * open_;
        const almond = () => {
            ctx.moveTo(cx2 - w, cy2);
            ctx.quadraticCurveTo(cx2, cy2 - h * 2, cx2 + w, cy2);
            ctx.quadraticCurveTo(cx2, cy2 + h * 2, cx2 - w, cy2);
        };
        ctx.fillStyle = "rgb(4 4 12 / .97)";
        ctx.beginPath();
        ctx.rect(0, 0, view.width, view.height);
        almond();
        ctx.fill("evenodd");
        ctx.strokeStyle = "#6b5a9a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        almond();
        ctx.stroke();
        for (let i = 0; i < 9; i++) {
            const k = i / 8,
                x = cx2 - w + k * w * 2;
            paint(ctx, "#6b5a9a", x, cy2 - h * 4 * k * (1 - k) - 9, 2, 8);
        }
        for (let i = 0; i < 12; i++) {
            const x = (i * 131) % view.width,
                y = (i * 89) % view.height;
            if ((time + i * 0.7) % 3 > 0.25 && Math.abs(y - cy2) > h + 12) {
                paint(ctx, "#e8e0ff", x, y, 4, 2);
                paint(ctx, "#e8e0ff", x + 9, y, 4, 2);
            }
        }
    }
    const misty = "fog" in level;
    if (misty)
        mistK = level.fog
            ? Math.min(1, mistK + 0.015)
            : Math.max(0, mistK - 0.005);
    const radius =
        level.dark?.() ??
        (misty && mistK > 0 ? 70 + (1 - mistK) ** 2 * 520 : 0);
    if (misty && mistK > 0)
        for (let i = 0; i < 14; i++) {
            ctx.fillStyle = `rgb(225 235 240 / ${0.16 * mistK})`;
            ctx.beginPath();
            ctx.ellipse(
                ((i * 137 +
                    time * (8 + (i % 4) * 5) +
                    (1 - mistK) * 400 * (i % 2 ? 1 : -1)) %
                    (view.width + 200)) -
                    100,
                (i * 71) % view.height,
                80,
                20,
                0,
                0,
                6.3,
            );
            ctx.fill();
        }
    if (radius) {
        const color = misty ? "150 165 170" : "4 5 14";
        const shade = ctx.createRadialGradient(
            player.x - cx,
            player.y - cy - 16,
            radius * 0.4,
            player.x - cx,
            player.y - cy - 16,
            radius * 1.4,
        );
        shade.addColorStop(0, `rgb(${color} / 0)`);
        shade.addColorStop(1, `rgb(${color} / ${misty ? 0.96 * mistK : 0.96})`);
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, view.width, view.height);
    }
}

const keys = new Set();
$("next-world-button").hidden = true;
$("replay-button").addEventListener("click", () => location.reload());
$("return-hub-button").addEventListener("click", () =>
    travel(data.hubUrl, colorsOf(slug)),
);
const stick = { x: 0, z: 0 };
addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    const key = e.key.toLowerCase();
    if (key.startsWith("arrow") || key === " ") e.preventDefault();
    if ((key === "e" || key === " ") && !e.repeat && !paused) {
        if (atBoard()) missionBoard();
        else onAct();
    }
    keys.add(key);
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());

const pad = $("joystick"),
    knob = $("joystick-knob");
function drag(e) {
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const box = pad.getBoundingClientRect(),
        r = box.width / 2;
    let x = (e.clientX - box.left - r) / r,
        z = (e.clientY - box.top - r) / r;
    const length = Math.max(1, Math.hypot(x, z));
    stick.x = x /= length;
    stick.z = z /= length;
    knob.style.translate = `${x * r * 0.5}px ${z * r * 0.5}px`;
}
pad.addEventListener("pointerdown", (e) => {
    pad.setPointerCapture(e.pointerId);
    drag(e);
});
pad.addEventListener("pointermove", drag);
["pointerup", "pointercancel"].forEach((type) =>
    pad.addEventListener(type, () => {
        stick.x = stick.z = 0;
        knob.style.translate = "0 0";
    }),
);
$("action-button").addEventListener("click", () => {
    if (paused) return;
    if (atBoard()) missionBoard();
    else onAct();
});

const show = (id, open) => {
    $(id).hidden = !open;
    paused = open;
    keys.clear();
};
const button = (text, style, onClick) => {
    const el = Object.assign(document.createElement("button"), {
        type: "button",
        textContent: text,
        className: "hud-button",
    });
    el.style.cssText = style;
    el.addEventListener("click", onClick);
    return el;
};
const music = Object.assign(
    new Audio(`${data.assets.island.replace("island", "audio")}/landing.mp3`),
    { loop: true, preload: "none" },
);
// Lagu tema samar di belakang efek suara selama misi.
music.volume = 0.12;
function play() {
    if (!muted) music.play().catch(() => {});
}
function playSong() {
    track("play", slug);
    const [a, b, c] = colorsOf(slug);
    const { box, close } = modal(world.title);
    box.style.cssText += `;max-width:380px;border-color:${a};background:linear-gradient(rgb(14 11 32 / .72), rgb(14 11 32 / .94)), linear-gradient(135deg, ${a}, ${b}, ${c})`;
    const art = Object.assign(new Image(), {
        src: `${data.assets.artwork}/${slug}.webp`,
        alt: `Artwork ${world.title}`,
    });
    art.style.cssText = `display:block;width:min(220px,30vh);margin:4px auto;border:3px solid ${a};box-shadow:0 0 28px ${a}`;
    box.append(
        Object.assign(document.createElement("small"), {
            textContent: `✔ DUNIA SELESAI · ${world.artist ?? "Whisnu Santika"}`,
        }),
        art,
        Object.assign(document.createElement("p"), {
            textContent: world.ending,
        }),
    );
    const wide =
        "display:block;box-sizing:border-box;width:100%;margin-top:8px;padding:10px;font:inherit;font-weight:bold;cursor:pointer;text-decoration:none;";
    const link = Object.assign(document.createElement("a"), {
        href: world.spotify,
        target: "_blank",
        rel: "noopener",
        textContent: "♫ Dengarkan lengkap di Spotify",
    });
    link.style.cssText = `${wide}background:#1db954;color:#07150c;border:2px solid #1db954`;
    box.append(
        link,
        button(
            "↻ Jelajahi lagi",
            `${wide}background:transparent;color:#f7ecd6;border:2px solid #f7ecd6`,
            () => location.reload(),
        ),
        button(
            "◎ Buat Story Instagram",
            `${wide}background:#e1306c;color:#fff;border:2px solid #e1306c`,
            () => achievement(slug),
        ),
        button(
            "⌂ Kembali ke base",
            `${wide}background:#f4c56b;color:#201634;border:2px solid #f4c56b`,
            () => {
                close();
                travel(data.hubUrl, colorsOf(slug));
            },
        ),
    );
    music.src = music.src.replace(
        /[^/]+\.mp3$/,
        `${world.audio ?? "landing"}.mp3`,
    );
    music.volume = 0.8;
    play();
}

// Portal menutup layar sebelum pindah, lalu membuka di halaman berikutnya.
const veil = document.body.appendChild(document.createElement("div"));
veil.style.cssText =
    "position:fixed;inset:0;z-index:999;pointer-events:none;clip-path:circle(0)";
const swirl = ([a, b, c]) =>
    `repeating-radial-gradient(circle, transparent 0 34px, #fff3 34px 40px), conic-gradient(${a}, ${b}, ${c}, ${a}, ${b}, ${c}, ${a})`;
const iris = (from, to) =>
    veil.animate(
        [
            { clipPath: `circle(${from})`, filter: "hue-rotate(-25deg)" },
            { clipPath: `circle(${to})`, filter: "none" },
        ],
        { duration: 900, easing: "ease-in-out", fill: "forwards" },
    );
let leaving = false;
function travel(url, colors) {
    if (leaving) return;
    leaving = paused = true;
    sfx("portal");
    keys.clear();
    player.walk = 0;
    music.pause();
    try {
        sessionStorage.setItem("mof-portal", JSON.stringify(colors));
    } catch {
        /* tanpa animasi buka */
    }
    veil.style.background = swirl(colors);
    iris("0%", "150%").onfinish = () => location.assign(url);
}
try {
    const colors = JSON.parse(sessionStorage.getItem("mof-portal"));
    sessionStorage.removeItem("mof-portal");
    if (colors) {
        veil.style.background = swirl(colors);
        iris("150%", "0%");
    }
} catch {
    /* tanpa animasi buka */
}
addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
});

const sound = button(
    muted ? "🔇" : "🔊",
    "position:absolute;right:18px;top:166px;z-index:40;width:42px;height:42px",
    () => {
        muted = !muted;
        sound.textContent = muted ? "🔇" : "🔊";
        sound.setAttribute(
            "aria-label",
            muted ? "Nyalakan suara" : "Matikan suara",
        );
        try {
            localStorage.setItem("mof-mute", muted ? "1" : "0");
        } catch {
            /* tidak tersimpan */
        }
        if (muted) music.pause();
        else play();
    },
);
$("game-shell").append(sound);
$("story-close").addEventListener("click", () => {
    show("story-panel", false);
    audio ??= new AudioContext();
    if (!muted) play();
    if (!slug && complete && !festival)
        say("Kapal pesiar sudah sandar di dermaga selatan. Ikuti jejak titik!");
});
$("map-button").addEventListener("click", () => show("map-panel", true));
$("map-close").addEventListener("click", () => show("map-panel", false));
(complete ? [...portals, ...Object.keys(data.bonus)] : portals).forEach(
    (key) => {
        const item = Object.assign(document.createElement("button"), {
            type: "button",
            className: "map-item",
        });
        const text = document.createElement("span");
        text.append(
            Object.assign(document.createElement("strong"), {
                textContent: all[key].title,
            }),
            Object.assign(document.createElement("small"), {
                textContent: done.includes(key)
                    ? "Fragmen didapat"
                    : all[key].place,
            }),
        );
        item.append(
            Object.assign(new Image(), {
                src: `${data.assets.island}/${key}.webp`,
                alt: "",
                loading: "lazy",
            }),
            text,
        );
        // Selesai: berwarna artwork dengan lencana. Belum: abu-abu, garis putus, dan gembok.
        const ok = done.includes(key),
            tone = colorsOf(key);
        text.lastChild.textContent = ok
            ? "★ Selesai · Fragmen didapat"
            : "🔒 Belum selesai";
        text.lastChild.style.color = ok ? "#ffd84d" : "#a9a3c4";
        if (ok) {
            item.style.cssText = `border:2px solid ${tone[0]};background:linear-gradient(90deg, ${tone[0]}55, ${tone[1]}22);box-shadow:0 0 12px ${tone[0]}88`;
            item.querySelector("img").src =
                `${data.assets.artwork}/${key}.webp`;
        } else {
            item.style.cssText = "border:2px dashed #6b6488;background:#0d0b1c";
            item.querySelector("img").style.filter =
                "grayscale(1) brightness(.5)";
            text.firstChild.style.color = "#a9a3c4";
        }
        item.addEventListener("click", () =>
            location.assign(`${data.hubUrl}/${key}`),
        );
        $("map-list").append(item);
    },
);
$("bonus-lock").hidden = complete;
$("world-emotion").textContent =
    `${world.emotion ?? "EPILOG"} · ${DAY[0]}${slug && cleared ? " · ✔ SUDAH SELESAI" : ""}`;
$("world-title").textContent = world.place;
$("world-mission").textContent = world.mission;
{
    const icon_ = Object.assign(document.createElement("canvas"), {
            width: 32,
            height: 32,
        }),
        g = icon_.getContext("2d");
    const list = slug
        ? colorsOf(slug)
        : portals.slice(0, 4).map((key) => colorsOf(key)[0]);
    list.forEach((color, i) =>
        paint(g, color, 2 + i * 3, 2 + i * 3, 28 - i * 6, 28 - i * 6),
    );
    paint(g, "#fff", 14, 14, 4, 4);
    const link =
        document.querySelector('link[rel="icon"]') ??
        document.head.appendChild(
            Object.assign(document.createElement("link"), { rel: "icon" }),
        );
    link.href = icon_.toDataURL();
}
$("story-title").textContent = world.place;
$("story-text").style.whiteSpace = "pre-line";
if (festival)
    Object.assign(world, {
        place: "Kota Dermaga",
        mission: "Nikmati festival dan lihat semua artwork",
        story: "Kapal bersandar. Seluruh kota merayakan perjalananmu. Dekati artwork lalu tekan AKSI, atau ketuk gambarnya.",
    });
$("world-title").textContent = world.place;
$("world-mission").textContent = world.mission;
if (festival) $("world-emotion").textContent = `FESTIVAL · ${DAY[0]}`;
$("story-title").textContent = world.place;
$("story-text").textContent = festival
    ? world.story
    : slug
      ? `${world.story}\n\nCara main: kumpulkan 4 kenangan, lalu misi utama. ${GUIDE[slug] ?? GUIDE["pesan-rindu"]} Kertas panduan menunjukkan arah.`
      : `${world.story}\n\n${GUIDE.hub}`;
$("story-panel").hidden = false;

let zoom = 1;
const canZoom =
    !slug ||
    [
        "tak-peka",
        "pesan-rindu",
        "fatamorgana",
        "sedih-harus-kau-buang",
        "sumpah-percuma",
    ].includes(slug);
// Skala dasar per ukuran layar, dan skala terkecil agar peta tetap menutupi seluruh layar.
const scales = () => {
    const base = Math.max(
        1,
        Math.round(Math.min(innerWidth / 480, innerHeight / 290)),
    );
    return {
        base,
        cover: Math.max(innerWidth / (W * T), innerHeight / (H * T)),
    };
};
const setZoom = (value) => {
    if (!canZoom) return;
    const { base, cover } = scales();
    const min = cover / base;
    zoom = Math.min(Math.max(1.8, min), Math.max(min, value));
    resize();
};
view.addEventListener(
    "wheel",
    (e) => {
        e.preventDefault();
        setZoom(zoom * (e.deltaY < 0 ? 1.1 : 0.9));
    },
    { passive: false },
);
const touches = new Map();
view.addEventListener("pointerdown", (e) => touches.set(e.pointerId, e));
view.addEventListener("pointermove", (e) => {
    if (!touches.has(e.pointerId)) return;
    const gap = () => {
        const [a, b] = [...touches.values()];
        return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    const before = touches.size === 2 && gap();
    touches.set(e.pointerId, e);
    if (before) setZoom((zoom * gap()) / before);
});
["pointerup", "pointercancel", "pointerleave"].forEach((type) =>
    view.addEventListener(type, (e) => touches.delete(e.pointerId)),
);
if (canZoom)
    [
        ["+", 70, 1.2],
        ["−", 118, 0.8],
    ].forEach(([text, top, by]) =>
        $("game-shell").append(
            button(
                text,
                `position:absolute;right:18px;top:${top}px;z-index:4;width:42px`,
                () => setZoom(zoom * by),
            ),
        ),
    );

function resize() {
    const { base, cover } = scales();
    const scale = Math.max(base * zoom, cover);
    view.width = Math.ceil(innerWidth / scale);
    view.height = Math.ceil(innerHeight / scale);
    ctx.imageSmoothingEnabled = false;
}
addEventListener("resize", resize);
resize();

let last = performance.now();
function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const pressed = (...names) => Number(names.some((n) => keys.has(n)));
    if (!paused) {
        time += dt;
        const x =
            stick.x + pressed("d", "arrowright") - pressed("a", "arrowleft");
        const y = stick.z + pressed("s", "arrowdown") - pressed("w", "arrowup");
        const step = sink
            ? 0
            : (90 * dt * (level.speed?.(y) ?? 1)) /
              Math.max(1, Math.hypot(x, y));
        const from = { x: player.x, y: player.y },
            wasUp = jump > 0;
        if (open(player.x + x * step, player.y)) player.x += x * step;
        if (open(player.x, player.y + y * step)) player.y += y * step;
        if (x) player.left = x < 0;
        player.walk = x || y ? player.walk + dt : 0;
        jump = Math.max(0, jump - dt);
        if (wasUp && !jump) sfx("land");
        const moved = player.x !== from.x || player.y !== from.y;
        if (!sink && (x || y) && !moved) sfx("bump", 0.4);
        if (moved && !jump) {
            const tile =
                map[Math.floor(player.y / T)]?.[Math.floor(player.x / T)];
            sfx(
                "bf".includes(tile) ? "wood" : tile === "." ? "grass" : "step",
                0.27,
            );
        }
        if (sink) {
            sink = Math.max(0, sink - dt);
            if (!sink) {
                level.restore?.();
                Object.assign(player, spawn);
                jump = 0;
            }
        }
        drops = drops.filter((d) => (d.life -= dt) > 0);
        drops.forEach((d) => {
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.vy += 260 * dt;
        });
        readNotes();
        readPapers();
        ambient(dt);
        updateHud();
        level.update(dt);
    }
    render();
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
$("loading-screen").classList.add("is-hidden");
