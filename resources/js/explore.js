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
    const set = [0, 1, 2].map(() => tree(trees[kind]));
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
    hub: "Masuk portal mana saja, kumpulkan 9 Fragmen Rasa.",
    "aku-harus-pergi":
        "Jalan ke utara lewat papan yang utuh. Hindari lubang. Papan di belakangmu runtuh.",
    "tak-peka":
        "Cari 4 kenangan di ujung-ujung labirin, termasuk jalan buntu. Lalu ke pusat.",
    "tak-mendua":
        "Ikuti jembatan berkelok ke utara. Lawan dorongan angin dan abaikan jalan bercabang.",
    "hilang-warasnya":
        "Ambil kenangan di 4 pulau cabang. Lompati celah dengan Space atau AKSI. Inti ada di utara.",
    "pesan-rindu":
        "Kumpulkan kenangan dan 5 lentera, seberangi jembatan, lalu ke Menara Pos di utara.",
    ytta: "Ambil 4 kenangan di perpustakaan. Dekati rak berkedip, tekan AKSI. Di ruang dansa, injak 10 ubin menyala satu per satu.",
    "sedih-harus-kau-buang":
        "Daki ke utara: di tiap tebing tekan Space atau AKSI untuk memanjat. Di puncak, ke timur lalu meluncur turun sambil menghindari batu.",
    fatamorgana:
        "Titik kuning menunjuk kristal. Datangi 3 kristal, lalu oasis asli di tenggara. Oasis lain palsu.",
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
            item.hidden = true;
            if (!done.includes(slug)) done.push(slug);
            try {
                localStorage.setItem(KEY, JSON.stringify(done));
            } catch {
                /* progres tidak tersimpan */
            }
            progress(total, total);
            add(gate(colorsOf(slug)), x, y - 2, false).spark = colorsOf(slug);
            exit = true;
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
            show("complete-panel", true);
            playSong();
        }
    };
}
Object.assign(lamp, { box: [[0, 6, 5]] });
function pickups(spots, then) {
    const items = spots.map(([x, y]) => ({
        x,
        y,
        thing: add(gem(accent), x, y, false),
    }));
    progress(0, spots.length);
    return () =>
        items.forEach((item) => {
            if (item.thing.hidden || !near(item.x, item.y)) return;
            item.thing.hidden = true;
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
            `PANDUAN: ${GUIDE[slug] ?? GUIDE["pesan-rindu"]}${aim ? ` Tujuan berikutnya: ${compass(aim)}.` : ""}`,
        );
    }
    reading = hit;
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
function readNotes() {
    const note = notes[read];
    notes.forEach((n, i) => {
        n.thing.hidden = i !== read;
    });
    if (!note || !near(note.x, note.y)) return;
    note.thing.hidden = true;
    read++;
    say(`Kenangan ${read}/${notes.length}: ${note.text}`);
}

const worlds = {
    hub() {
        grid(34, 30, "w");
        round(17, 15, 15, ".");
        round(17, 15, 6, "p");
        area(16, 3, 3, 24, "p");
        area(3, 14, 28, 3, "p");
        const list = complete
            ? [...portals, ...Object.keys(data.bonus)]
            : portals;
        const gates = list.map((key, i) => {
            const a = (i / list.length) * 6.283 + 0.35,
                x = Math.round(17 + Math.sin(a) * 11),
                y = Math.round(15 + Math.cos(a) * 9);
            area(x - 1, y - 1, 3, 3, "p");
            const door = add(gate(colorsOf(key)), x, y, false);
            door.name = all[key].title;
            door.spark = colorsOf(key);
            glows.push({
                x: x * T + 8,
                y: y * T,
                r: 40,
                color: rgb(colorsOf(key)[0]),
            });
            if (done.includes(key)) glow(x, y, 4);
            return { key, x, y };
        });
        add(
            boxed(
                make(48, 96, (g) => {
                    for (let i = 0; i < 9; i++)
                        paint(
                            g,
                            i % 2 ? "#c4555a" : "#f0e8da",
                            10 + i / 2,
                            86 - i * 8,
                            28 - i,
                            9,
                        );
                    paint(g, complete ? "#fff6b0" : "#77705f", 14, 4, 20, 14);
                    paint(g, "#3d3852", 12, 0, 24, 5);
                }),
                [0, 30, 26],
            ),
            17,
            13,
        );
        if (fragments) glow(17, 8, 2 + fragments / 2);
        [
            [14, 12],
            [20, 12],
            [14, 18],
            [20, 18],
        ].forEach(([x, y]) => lantern(x, y));
        forest(34, "sakura");
        scatter(6, () => crate);
        scatter(10, () => shroom, ".", false);
        scatter(30, () => bush, ".", false);
        start(17, 17);
        progress(fragments, portals.length);
        return {
            petals: "#f7a8c4",
            update() {
                const hit = gates.find((g) => near(g.x, g.y));
                if (hit) travel(`${data.hubUrl}/${hit.key}`, colorsOf(hit.key));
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
        const debris = [];
        start(20, 74);
        progress(0, 1);
        const goal = fragment(20, 6);
        return {
            tint: "rgb(255 130 60 / .18)",
            petals: "#ffd58a",
            speed: (dy) => (dy > 0 ? 0.35 : 1),
            floor(g) {
                debris.forEach((d) => {
                    d.y += 1.2;
                    d.life--;
                    if (d.life > 0) paint(g, "#8a4f2c", d.x, d.y, d.w, 3);
                });
            },
            update() {
                const row = Math.floor(player.y / T) + 4;
                for (let y = row; y < H; y++)
                    for (let x = 15; x <= 25; x++)
                        if (
                            map[y][x] === "b" &&
                            y > row + ((x * 7) % 4) &&
                            rnd() < 0.08
                        ) {
                            map[y][x] = "w";
                            debris.push({
                                x: x * T,
                                y: y * T,
                                w: 4 + rnd(10),
                                life: 40,
                            });
                        }
                debris.splice(0, Math.max(0, debris.length - 80));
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
            update: goal,
        };
    },
    "tak-mendua"() {
        grid(41, 90, "v");
        const lane = (y) => 20 + Math.round(Math.sin((y - 8) * 0.17) * 8);
        for (let y = 4; y < 86; y++) area(lane(y) - 1, y, 4, 1, "r");
        [70, 52, 34, 20].forEach((y, i) => {
            const side = i % 2 ? -1 : 1;
            area(side > 0 ? lane(y) : lane(y) - 9, y, 10, 2, "r");
            add(gate(colorsOf(slug)), lane(y) + side * 9, y, false).name =
                "Jalan mudah?";
        });
        for (let y = 10; y < 84; y += 7) {
            lantern(lane(y) - 1, y);
            add(rock, lane(y + 3) + 2, y + 3);
        }
        start(lane(83), 83);
        progress(0, 1);
        const goal = fragment(20, 8);
        let wind = 0;
        return {
            tint: "rgb(30 40 80 / .3)",
            fall: true,
            lean: () => wind * 0.22,
            floor(g) {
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
                if (!finished && player.y < 80 * T) player.x += wind * 30 * dt;
                if (under() === "v")
                    reset(
                        "Terdorong angin dan jatuh. Condongkan jalanmu melawan arah angin.",
                    );
                goal();
            },
        };
    },
    "hilang-warasnya"() {
        grid(62, 56, "l");
        const isle = (x, y, w, h) => {
            area(x, y, w, h, "r");
            lantern(x, y);
            add(rock, x + w - 1, y + h - 1);
            add(crate, x + w - 1, y);
        };
        // Jalur dengan satu celah lava yang harus dilompati.
        const link = (x, y, w, h) => {
            area(x, y, w, h, "r");
            if (w > h) area(x + (w >> 1), y, 1, h, "l");
            else area(x, y + (h >> 1), w, 1, "l");
        };
        [
            [27, 45, 8, 8],
            [27, 28, 8, 8],
            [6, 40, 7, 7],
            [49, 40, 7, 7],
            [6, 14, 7, 7],
            [49, 14, 7, 7],
            [26, 4, 10, 10],
        ].forEach((r) => isle(...r));
        link(30, 36, 2, 9);
        link(30, 14, 2, 14);
        link(13, 43, 14, 2);
        link(35, 43, 14, 2);
        link(9, 21, 2, 19);
        link(52, 21, 2, 19);
        link(13, 17, 17, 2);
        link(32, 17, 17, 2);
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
            if (!jump) jump = 0.75;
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
                    reset("Tercebur. Tekan Space atau AKSI sebelum celah.");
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
        area(3, 3, 14, 14, "f");
        area(26, 3, 14, 14, "d");
        for (let x = 4; x < 16; x++) add(shelf, x, 4);
        [
            [4, 9],
            [15, 9],
            [4, 15],
            [15, 15],
        ].forEach(([x, y]) => lantern(x, y));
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
            floor(g) {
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
        area(26, 21, 1, 59, "#");
        area(29, 20, 7, 57, "i");
        const dead = tree(trees.dead);
        for (let y = 24; y < 76; y += 3)
            if (!ledges.some((l) => Math.abs(l - y) < 3))
                [-4, 4].forEach((d) => add(dead, lane(y) + d, y));
        for (let y = 30; y < 70; y += 5) add(rock, 30 + ((y * 3) % 5), y);
        forest(30, "autumn");
        scatter(120, () => bush, ".", false);
        scatter(20, () => shroom, ".", false);
        start(lane(76), 76);
        progress(0, 1);
        onAct = () => {
            if (!jump) jump = 0.75;
        };
        const goal = fragment(32, 75);
        const high = () => player.y < 22 * T || player.x > 27 * T;
        return {
            petals: "#f7a8c4",
            get fog() {
                return !high();
            },
            target: () =>
                under() === "i"
                    ? [32, 75]
                    : player.y < 24 * T
                      ? [32, 22]
                      : [12, 10],
            update(dt) {
                if (
                    under() === "i" &&
                    player.y < 71 * T &&
                    open(player.x, player.y + 150 * dt)
                )
                    player.y += 150 * dt;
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
        const oasis = make(96, 72, (g) => {
            for (let i = 0; i < 26; i++) {
                const w = 88 * Math.sin(((i + 1) / 27) * Math.PI);
                paint(
                    g,
                    i < 3 || i > 22 ? "#f7e3b0" : "#4ad0e8",
                    48 - w / 2,
                    44 + i,
                    w,
                    1,
                );
            }
            [18, 74].forEach((x) => {
                paint(g, "#8a5a36", x, 16, 4, 36);
                [
                    [-14, 14],
                    [-8, 8],
                    [2, 8],
                    [6, 14],
                ].forEach(([dx, dy]) => paint(g, "#2f9e5b", x + dx, dy, 12, 5));
            });
            paint(g, "#fff", 34, 54, 14, 1);
            paint(g, "#fff", 52, 62, 10, 1);
        });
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
            floor(g) {
                if (count >= 3 || goal) return;
                const [x, y] = route[count],
                    a = Math.atan2(y * T - player.y, x * T - player.x);
                for (let i = 1; i < 6; i++)
                    paint(
                        g,
                        "#fff6a0",
                        player.x + Math.cos(a) * i * 9,
                        player.y + Math.sin(a) * i * 9,
                        3,
                        3,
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
            [13, 32, 4, 10],
            [5, 32, 12, 3],
            [5, 22, 3, 13],
            [5, 22, 19, 3],
            [21, 14, 3, 11],
            [12, 14, 12, 3],
            [12, 8, 4, 9],
        ].forEach((r) => area(...r, "r"));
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
                const blink =
                    time % 4 > 3.7 ? Math.abs((time % 4) - 3.85) / 0.15 : 1;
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

const level = (worlds[slug ?? "hub"] ?? worlds.hub)();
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
if (!slug) papers = [{ thing: add(paper, 18, 18, false) }];
if (ENDS[slug]) story(...ENDS[slug]);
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
function render() {
    const cx = Math.round(
        W * T < view.width
            ? (W * T - view.width) / 2
            : Math.max(
                  0,
                  Math.min(W * T - view.width, player.x - view.width / 2),
              ),
    );
    const cy = Math.round(
        Math.max(0, Math.min(H * T - view.height, player.y - view.height / 2)),
    );
    paint(ctx, sky, 0, 0, view.width, view.height);
    ctx.save();
    ctx.translate(-cx, -cy);
    for (let y = Math.floor(cy / T); y <= (cy + view.height) / T; y++) {
        for (let x = Math.floor(cx / T); x <= (cx + view.width) / T; x++) {
            let t = map[y]?.[x];
            if (!t) continue;
            const wall = t === "#";
            if (t.length > 1) t = t.slice(1);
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
    level.floor?.(ctx);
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
            } else
                ctx.drawImage(
                    t.img,
                    Math.round(t.x - t.img.width / 2),
                    Math.round(t.y - t.img.height),
                );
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
    if (level.tint) paint(ctx, level.tint, cx, cy, view.width, view.height);
    ctx.globalCompositeOperation = "lighter";
    glows.forEach(({ x: gx, y: gy, r, color, fly }) => {
        const x = gx + (fly ? Math.sin(time + fly) * 14 : 0),
            y = gy + (fly ? Math.cos(time * 0.7 + fly) * 10 : 0);
        const light = ctx.createRadialGradient(x, y, 0, x, y, r);
        light.addColorStop(0, `rgb(${color} / .35)`);
        light.addColorStop(1, `rgb(${color} / 0)`);
        ctx.fillStyle = light;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
    ctx.restore();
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
    const radius = level.dark?.() ?? (level.fog ? 70 : 0);
    if (radius) {
        const color = level.fog ? "150 165 170" : "4 5 14";
        const shade = ctx.createRadialGradient(
            player.x - cx,
            player.y - cy - 16,
            radius * 0.4,
            player.x - cx,
            player.y - cy - 16,
            radius * 1.4,
        );
        shade.addColorStop(0, `rgb(${color} / 0)`);
        shade.addColorStop(1, `rgb(${color} / .96)`);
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
    const key = e.key.toLowerCase();
    if (key.startsWith("arrow") || key === " ") e.preventDefault();
    if ((key === "e" || key === " ") && !e.repeat && !paused) onAct();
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
    if (!paused) onAct();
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
const toggle = button("Jeda lagu", "margin:8px", () =>
    music.paused ? play() : music.pause(),
);
music.onplay = () => {
    toggle.textContent = "Jeda lagu";
};
music.onpause = () => {
    toggle.textContent = "Putar lagu";
};
function play() {
    music.play().catch(() => {
        toggle.textContent = "Putar lagu";
    });
}
function playSong() {
    const [a, b, c] = colorsOf(slug);
    const panel = $("complete-panel");
    panel.style.background = `linear-gradient(rgb(12 10 28 / .55), rgb(12 10 28 / .8)), linear-gradient(135deg, ${a}, ${b}, ${c})`;
    panel.style.border = `3px solid ${a}`;
    panel.style.maxHeight = "92vh";
    panel.style.overflowY = "auto";
    $("complete-art").width = $("complete-art").height = 220;
    const link = Object.assign(document.createElement("a"), {
        href: world.spotify,
        target: "_blank",
        rel: "noopener",
        textContent: "Dengarkan versi lengkap di Spotify",
        className: "panel-button",
    });
    link.style.cssText = `display:inline-block;margin:8px;background:${a};color:#110e20;text-decoration:none;text-shadow:none`;
    $("complete-text").after(toggle, link);
    music.src = music.src.replace(
        /[^/]+\.mp3$/,
        `${world.audio ?? "landing"}.mp3`,
    );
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

$("story-close").addEventListener("click", () => {
    show("story-panel", false);
    play();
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
        item.addEventListener("click", () =>
            location.assign(`${data.hubUrl}/${key}`),
        );
        $("map-list").append(item);
    },
);
$("bonus-lock").hidden = complete;
$("world-emotion").textContent = world.emotion ?? "EPILOG";
$("world-title").textContent = world.place;
$("world-mission").textContent = world.mission;
$("story-title").textContent = world.place;
$("story-text").style.whiteSpace = "pre-line";
$("story-text").textContent = slug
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
        const step =
            (90 * dt * (level.speed?.(y) ?? 1)) / Math.max(1, Math.hypot(x, y));
        if (open(player.x + x * step, player.y)) player.x += x * step;
        if (open(player.x, player.y + y * step)) player.y += y * step;
        if (x) player.left = x < 0;
        player.walk = x || y ? player.walk + dt : 0;
        jump = Math.max(0, jump - dt);
        readNotes();
        readPapers();
        level.update(dt);
    }
    render();
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
$("loading-screen").classList.add("is-hidden");
