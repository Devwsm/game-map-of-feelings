import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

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

const renderer = new THREE.WebGLRenderer({
    canvas: $("world"),
    antialias: true,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color(sky);
scene.fog = new THREE.Fog(sky, 25, 70);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
const hemi = new THREE.HemisphereLight(light, ground, 1.6);
const sun = new THREE.DirectionalLight(light, 1.6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {
    left: -18,
    right: 18,
    top: 18,
    bottom: -18,
});
scene.add(hemi, sun, sun.target);

const geometry = new THREE.BoxGeometry(1, 1, 1);
const materials = {};
const mat = (color, glow = false, opacity = 1) =>
    (materials[`${color}${glow}${opacity}`] ??= new (
        glow ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial
    )({ color, opacity, transparent: opacity < 1 }));
// Kubus yang bisa bergerak atau berubah.
function cube(x, y, z, w, h, d, color, glow, opacity) {
    const mesh = new THREE.Mesh(geometry, mat(color, glow, opacity));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = !glow;
    scene.add(mesh);
    return mesh;
}
// Kubus diam digabung jadi satu draw call.
const still = [];
const solid = (x, y, z, w, h, d, color) =>
    still.push([x, y, z, w, h, d, color]);
function terrain(x1, x2, z1, z2, floor, color = ground) {
    for (let x = x1; x <= x2; x++) {
        for (let z = z1; z <= z2; z++) {
            const h = floor(x, z);
            if (h === null) continue;
            solid(
                x,
                h - 1.5,
                z,
                1,
                3,
                1,
                new THREE.Color(color).multiplyScalar(
                    0.85 + ((((x * 7 + z * 13) % 5) + 5) % 5) * 0.06,
                ),
            );
        }
    }
}
const scatter = (n, range, fn) => {
    for (let i = 0; i < n; i++)
        fn((Math.random() - 0.5) * range, (Math.random() - 0.5) * range, i);
};

function label(text, x, y, z) {
    const canvas = Object.assign(document.createElement("canvas"), {
        width: 512,
        height: 64,
    });
    const g = canvas.getContext("2d");
    g.font = "bold 36px monospace";
    g.textAlign = "center";
    g.lineWidth = 6;
    g.strokeText(text, 256, 44);
    g.fillStyle = "#fff";
    g.fillText(text, 256, 44);
    const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas) }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.set(5, 0.62, 1);
    scene.add(sprite);
}
function gate(x, z, color, title) {
    [-1.3, 1.3].forEach((dx) =>
        solid(x + dx, 1.6, z, 0.6, 3.2, 0.8, "#4a4560"),
    );
    solid(x, 3.4, z, 3.4, 0.5, 1, color);
    cube(x, 1.5, z, 2, 3, 0.15, color, true, 0.55);
    label(title, x, 4.4, z);
}

// Karakter voxel.
const hero = new THREE.Group();
const legs = [-0.17, 0.17].map((x) =>
    cube(x, 0.3, 0, 0.26, 0.6, 0.3, "#2b2942"),
);
hero.add(
    ...legs,
    cube(0, 0.95, 0, 0.66, 0.75, 0.42, "#2f7fd6"),
    cube(0, 1.65, 0, 0.7, 0.65, 0.65, "#d49a72"),
    cube(0, 2.02, -0.05, 0.76, 0.25, 0.74, "#222034"),
    cube(0, 2.25, -0.1, 0.32, 0.25, 0.32, "#222034"),
    cube(0, 1.7, 0.34, 0.56, 0.14, 0.05, "#14101c"),
);
scene.add(hero);
const p = hero.position;

const near = (x, z, r = 1.3) => Math.hypot(p.x - x, p.z - z) < r;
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
const spawn = new THREE.Vector3();
const reset = (text) => {
    p.copy(spawn);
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
// Fragmen Rasa, lalu portal pulang.
function fragment(x, z, y = 0) {
    const gem = cube(x, y + 1.2, z, 0.6, 0.6, 0.6, accent, true);
    let exit = false;
    return () => {
        gem.rotation.x = gem.rotation.y = time * 2;
        if (!finished && near(x, z)) {
            finished = true;
            gem.visible = false;
            if (!done.includes(slug)) done.push(slug);
            try {
                localStorage.setItem(KEY, JSON.stringify(done));
            } catch {
                /* progres tidak tersimpan */
            }
            progress(total, total);
            gate(x, z - 3, accent, "Pulang");
            exit = true;
            say(`Fragmen Rasa didapat. ${world.ending} Masuki portal pulang.`);
        }
        if (exit && near(x, z - 3, 1)) {
            exit = false;
            // Popup album sebelum pulang.
            const cover = $("complete-art");
            cover.hidden = false;
            cover.onerror = () => {
                cover.hidden = true;
            };
            cover.src = `${data.assets.artwork}/${slug}.webp`;
            $("complete-title").textContent = world.title;
            $("complete-text").textContent = world.ending;
            show("complete-panel", true);
        }
    };
}
// Benda yang diambil dengan menyentuhnya.
function pickups(spots, then) {
    const items = spots.map(([x, z, y = 0]) => ({
        x,
        z,
        mesh: cube(x, y + 1, z, 0.5, 0.7, 0.5, accent, true),
    }));
    progress(0, items.length);
    return () =>
        items.forEach((item) => {
            item.mesh.position.y += Math.sin(time * 2 + item.x) * 0.004;
            if (!item.mesh.visible || !near(item.x, item.z)) return;
            item.mesh.visible = false;
            progress(count + 1, total);
            if (count === total) then();
        });
}

// Tiap dunia mengembalikan { floor, update, speed }.
const worlds = {
    hub() {
        const floor = (x, z) =>
            Math.hypot(x, z) <= 14 && Math.hypot(x, z) > 1.8 ? 0 : null;
        terrain(-14, 14, -14, 14, (x, z) =>
            Math.hypot(x, z) <= 14 ? 0 : null,
        );
        for (let i = -5; i <= 5; i++) {
            solid(i, 0.02, 0, 0.9, 0.05, 0.3, accent);
            solid(0, 0.02, i, 0.3, 0.05, 0.9, accent);
        }
        scatter(140, 90, (x, z) =>
            cube(x, -5 - Math.random() * 3, z, 5, 1, 4, "#e8eef8", true, 0.8),
        );
        for (let y = 0; y < 8; y++)
            solid(
                0,
                y + 0.5,
                0,
                2.2 - y * 0.12,
                1,
                2.2 - y * 0.12,
                y % 2 ? "#c4555a" : "#eee6d8",
            );
        cube(0, 8.6, 0, 1.2, 1.1, 1.2, complete ? "#fff6c8" : "#8a8570", true);
        const list = complete
            ? [...portals, ...Object.keys(data.bonus)]
            : portals;
        const gates = list.map((key, i) => {
            const a = (i / list.length) * Math.PI * 2 + 0.35;
            const x = Math.sin(a) * 11,
                z = Math.cos(a) * 11;
            gate(x, z, all[key].palette.accent, all[key].title);
            if (done.includes(key)) {
                const beam = cube(
                    x / 2,
                    6,
                    z / 2,
                    0.15,
                    0.15,
                    11,
                    all[key].palette.accent,
                    true,
                    0.7,
                );
                beam.lookAt(0, 8.6, 0);
            }
            return { key, x, z };
        });
        spawn.set(0, 0, 4);
        progress(fragments, portals.length);
        return {
            floor,
            update() {
                const hit = gates.find((g) => near(g.x, g.z, 1));
                if (hit) location.assign(`${data.hubUrl}/${hit.key}`);
                if (complete) {
                    scene.fog.far = 200;
                    scene.background.setHSL((time * 0.04) % 1, 0.55, 0.3);
                }
            },
        };
    },
    "aku-harus-pergi"() {
        const planks = [];
        for (let z = 6; z >= -48; z--)
            planks.push(cube(0, -0.2, z, 5, 0.4, 0.9, ground));
        [-1.2, 1.2].forEach((x) =>
            solid(x, 0.05, -21, 0.15, 0.1, 55, "#55505c"),
        );
        for (let z = 6; z >= -48; z -= 6)
            [-2.7, 2.7].forEach((x) => solid(x, 0, z, 0.4, 2, 0.4, "#5b3d2a"));
        solid(0, -3, -20, 90, 1, 120, "#3f5f8a");
        cube(0, 6, -75, 14, 14, 1, "#ffd58a", true);
        scene.fog.far = 100;
        progress(0, 1);
        const gem = fragment(0, -42);
        return {
            floor: (x, z) =>
                Math.abs(x) <= 2.2 &&
                z >= -48 &&
                z <= 6 &&
                planks[6 - Math.round(z)].visible
                    ? 0
                    : null,
            speed: (vz) => (vz > 0 ? 0.3 : 1),
            update() {
                planks.forEach((plank) => {
                    if (plank.visible && plank.position.z > p.z + 4) {
                        plank.visible = false;
                        cube(
                            plank.position.x,
                            0.3,
                            plank.position.z,
                            0.2,
                            0.2,
                            0.2,
                            "#ffd58a",
                            true,
                        );
                    }
                });
                gem();
            },
        };
    },
    "tak-peka"() {
        const maze = [
            "#############",
            "#.....#.....#",
            "#.###.#.###.#",
            "#.#...#...#.#",
            "#.#.#####.#.#",
            "#...#...#...#",
            "###.#.G.#.###",
            "#...#...#...#",
            "#.#####.#.#.#",
            "#.....#...#.#",
            "#.###.###.#.#",
            "#...#..S..#.#",
            "#############",
        ];
        const at = (x, z) =>
            maze[Math.round(z / 2) + 6]?.[Math.round(x / 2) + 6] ?? "#";
        const cells = [];
        maze.forEach((row, j) =>
            [...row].forEach((c, i) => {
                const x = (i - 6) * 2,
                    z = (j - 6) * 2;
                if (c === "#")
                    cube(
                        x,
                        0.9,
                        z,
                        2,
                        1.8,
                        2,
                        (i + j) % 4 ? "#52e0ff" : accent,
                        false,
                        0.28,
                    );
                else cells.push([i, j]);
                if (c === "S") spawn.set(x, 0, z);
            }),
        );
        terrain(-13, 13, -13, 13, () => 0);
        // Jalur benar dicari dari pusat, lalu berdenyut mengikuti ketukan.
        const from = new Map([["6,6", null]]),
            queue = [[6, 6]];
        for (const [i, j] of queue) {
            [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
            ].forEach(([a, b]) => {
                const next = [i + a, j + b],
                    key = next.join();
                if (maze[next[1]][next[0]] !== "#" && !from.has(key)) {
                    from.set(key, [i, j]);
                    queue.push(next);
                }
            });
        }
        const trail = [];
        for (let c = [7, 11]; c; c = from.get(c.join()))
            trail.push(
                cube(
                    (c[0] - 6) * 2,
                    0.05,
                    (c[1] - 6) * 2,
                    0.6,
                    0.05,
                    0.6,
                    "#fff",
                    true,
                ),
            );
        cells
            .filter((_, i) => i % 7 === 3)
            .forEach(
                ([i, j]) =>
                    (cube(
                        (i - 6) * 2,
                        2.6,
                        (j - 6) * 2,
                        1.1,
                        0.25,
                        0.25,
                        accent,
                        true,
                    ).rotation.y = i * 1.6),
            );
        progress(0, 1);
        const gem = fragment(0, 0);
        return {
            floor: (x, z) => (at(x, z) === "#" ? null : 0),
            update() {
                trail.forEach((t) => {
                    t.visible = time % 1.6 < 0.35;
                });
                gem();
            },
        };
    },
    "tak-mendua"() {
        const fakes = [
            [-12, 1],
            [-24, -1],
            [-34, 1],
        ];
        const fake = (x, z) =>
            fakes.some(
                ([fz, side]) =>
                    Math.abs(z - fz) <= 1 && x * side > 0 && Math.abs(x) <= 9,
            );
        const floor = (x, z) =>
            z >= -44 && z <= 6 && (Math.abs(x) <= 1.3 || fake(x, z)) ? 0 : null;
        terrain(-9, 9, -44, 6, floor);
        fakes.forEach(([z, side]) =>
            gate(side * 8, z, "#d8c6ff", "Jalan mudah?"),
        );
        scatter(60, 70, (x, z) => cube(x, -9, z - 20, 6, 1, 5, "#2c3142"));
        cube(0, 3, -52, 6, 6, 1, accent, true);
        spawn.set(0, 0, 4);
        progress(0, 1);
        const gem = fragment(0, -38);
        return {
            // Berjalan bebas: di luar jembatan berarti jatuh.
            floor: () => 0,
            update(dt) {
                if (!finished && p.z < 2)
                    p.x += Math.sin(time * 0.9) * 1.4 * dt;
                if (floor(Math.round(p.x), Math.round(p.z)) === null)
                    reset("Kamu jatuh. Tetap di jalur utama.");
                if (Math.abs(p.x) > 6)
                    reset("Itu hanya bayangan. Kembali ke jalanmu.");
                hemi.intensity = time % 7 < 0.12 ? 6 : 1.4;
                gem();
            },
        };
    },
    "hilang-warasnya"() {
        const rocks = [
            [0, 0, 3, 0],
            [0, -7, 2, 0.6],
            [5, -11, 2, 1.2],
            [1, -17, 2, 0.4],
            [-5, -20, 2, 1.4],
            [-1, -26, 3, 0.8],
        ];
        const floor = (x, z) =>
            rocks.find(
                ([a, b, r]) =>
                    Math.abs(x - a) <= r + 0.3 && Math.abs(z - b) <= r + 0.3,
            )?.[3] ?? null;
        rocks.forEach(([x, z, r, h]) => {
            solid(x, h - 0.5, z, r * 2 + 0.6, 1, r * 2 + 0.6, ground);
            solid(x, h - 1.6, z, r, 1.4, r, "#3a2c38");
        });
        scatter(40, 50, (x, z, i) =>
            cube(
                x + (x < 0 ? -9 : 9),
                3 + (i % 9),
                z - 12,
                2,
                3 + (i % 5),
                2,
                i % 3 ? "#4a3a52" : "#6b2f3a",
            ),
        );
        const clocks = [-8, 9].map((x) => {
            const c = cube(x, 4, -16, 4, 4, 0.3, "#cbb58a");
            c.add(new THREE.Mesh(geometry, mat("#222")));
            c.children[0].scale.set(0.05, 0.4, 2);
            return c;
        });
        onAct = () => {
            if (!jump && p.y - (floor(p.x, p.z) ?? -9) < 0.1) jump = 8;
        };
        progress(0, 1);
        const gem = fragment(-1, -26, 0.8);
        return {
            floor,
            air: true,
            update() {
                const flipped = time % 12 > 8;
                camera.up.set(0, flipped ? -1 : 1, 0);
                clocks.forEach((c) => {
                    c.rotation.z = time * 0.4;
                });
                gem();
            },
        };
    },
    "pesan-rindu"() {
        const floor = (x, z) =>
            Math.hypot(x, z) <= 20 && Math.hypot(x, z) > 2
                ? Math.round((Math.sin(x * 0.3) + Math.cos(z * 0.25)) * 2) / 4
                : null;
        terrain(-20, 20, -20, 20, (x, z) =>
            Math.hypot(x, z) <= 20 ? (floor(x, z) ?? 1) : null,
        );
        for (let y = 1; y < 9; y++)
            solid(0, y, 0, 2.4, 1, 2.4, y % 3 ? "#8a6a58" : "#c4555a");
        label("Menara Pos", 0, 10.5, 0);
        scatter(350, 120, (x, z) =>
            cube(x, 18 + Math.random() * 20, z, 0.15, 0.15, 0.15, "#fff", true),
        );
        const flies = [];
        scatter(50, 36, (x, z) =>
            flies.push(
                cube(
                    x,
                    1 + Math.random() * 2,
                    z,
                    0.08,
                    0.08,
                    0.08,
                    "#eaff7a",
                    true,
                ),
            ),
        );
        spawn.set(0, 0.5, 6);
        let ready = false,
            gem = null;
        const collect = pickups(
            [
                [12, 4],
                [-13, 7],
                [6, -14],
                [-8, -11],
                [2, 15],
            ],
            () => {
                ready = true;
                say("Bawa lentera ke Menara Pos.");
            },
        );
        const sent = [];
        return {
            floor,
            update(dt) {
                collect();
                flies.forEach((f, i) => {
                    f.position.x += Math.sin(time + i) * 0.01;
                });
                if (ready && near(0, 0, 3.4)) {
                    ready = false;
                    for (let i = 0; i < 5; i++)
                        sent.push(
                            cube(
                                i - 2,
                                6 + i,
                                1.5,
                                0.5,
                                0.7,
                                0.5,
                                accent,
                                true,
                            ),
                        );
                    gem = fragment(0, 5, floor(0, 5));
                }
                sent.forEach((s) => {
                    s.position.y += dt * 1.5;
                });
                gem?.();
            },
        };
    },
    ytta() {
        const inside = (x, z) => Math.abs(x) <= 7 && Math.abs(z) <= 7;
        const club = (x, z) => Math.abs(x - 40) <= 6 && Math.abs(z) <= 6;
        terrain(-7, 7, -7, 7, () => 0);
        for (let x = -6; x <= 6; x += 3)
            for (let y = 0; y < 3; y++) {
                solid(x, y + 0.5, -8, 2.6, 0.9, 0.8, "#4a2e1e");
                solid(
                    x,
                    y + 0.6,
                    -7.55,
                    2.2,
                    0.6,
                    0.1,
                    ["#8c3b3b", "#3b6b5a", "#a8843b"][(y + x + 9) % 3],
                );
            }
        const secret = cube(3, 1.5, -7.45, 0.3, 0.3, 0.1, accent, true);
        const tiles = [];
        for (let x = -5; x <= 5; x += 2)
            for (let z = -5; z <= 5; z += 2)
                tiles.push(cube(40 + x, -0.2, z, 1.9, 0.4, 1.9, "#2a1f45"));
        let open = false,
            lit = tiles[0],
            beat = 0;
        onAct = () => {
            if (open || !near(3, -7, 2)) return say("Cari rak yang berkedip.");
            open = true;
            scene.background.set("#07030f");
            scene.fog.color.set("#07030f");
            spawn.set(40, 0, 5);
            reset("Injak ubin yang menyala.");
        };
        const lasers = [0, 1, 2, 3].map((i) =>
            cube(
                34 + i * 4,
                5,
                0,
                0.08,
                0.08,
                16,
                i % 2 ? "#39ff8f" : accent,
                true,
            ),
        );
        progress(0, 10);
        const gem = fragment(40, -5);
        gem();
        return {
            floor: (x, z) => (inside(x, z) || (open && club(x, z)) ? 0 : null),
            update() {
                secret.visible = time % 1 < 0.6;
                lasers.forEach((l, i) => {
                    l.rotation.y = Math.sin(time + i);
                });
                if (!open) return;
                if (Math.floor(time / 1.6) !== beat) {
                    beat = Math.floor(time / 1.6);
                    lit.material = mat("#2a1f45");
                    lit = tiles[(beat * 7 + 3) % tiles.length];
                    lit.material = mat(accent, true);
                }
                if (
                    count < 10 &&
                    lit.material !== mat("#39ff8f", true) &&
                    near(lit.position.x, lit.position.z, 1.1)
                ) {
                    lit.material = mat("#39ff8f", true);
                    progress(count + 1, 10);
                }
                if (count >= 10) gem();
            },
        };
    },
    "sedih-harus-kau-buang"() {
        const height = (z) => Math.min(8, Math.max(0, -z * 0.27));
        const floor = (x, z) => {
            if (z < -30) return Math.abs(x) <= 14 && z >= -62 ? 8 : null;
            return z <= 6 && Math.abs(x - Math.sin(z * 0.22) * 4) <= 2.5
                ? height(z)
                : null;
        };
        terrain(-14, 14, -62, 6, floor);
        scatter(90, 30, (x, z) => {
            const tz = z - 14;
            const tx = Math.sin(tz * 0.22) * 4 + (x < 0 ? -5 : 5) + x / 4;
            solid(tx, height(tz) + 1, tz, 0.5, 3, 0.5, "#2c211c");
            solid(tx, height(tz) + 3, tz, 2, 2, 2, "#1d3327");
        });
        scatter(120, 26, (x, z) =>
            cube(x, 8.2, z - 46, 0.2, 0.4, 0.2, "#fff3a0", true),
        );
        scene.fog.near = 4;
        scene.fog.far = 24;
        spawn.set(0, 0, 4);
        progress(0, 1);
        const gem = fragment(0, -54, 8);
        let clear = false;
        return {
            floor,
            speed: () => (clear ? 2.2 : 0.9),
            update() {
                if (!clear && p.z < -30) {
                    clear = true;
                    say("Kabut tersapu. Meluncurlah.");
                    scene.background.set("#86c8ff");
                    scene.fog.color.set("#86c8ff");
                }
                if (clear) {
                    scene.fog.near += 0.3;
                    scene.fog.far = Math.min(90, scene.fog.far + 0.6);
                }
                gem();
            },
        };
    },
    fatamorgana() {
        const floor = (x, z) =>
            Math.hypot(x, z) <= 24
                ? Math.round(Math.sin(x * 0.25) * Math.cos(z * 0.2) * 4) / 4
                : null;
        terrain(-24, 24, -24, 24, floor);
        const mirages = [
            [-13, -6],
            [11, 9],
            [3, -17],
        ].map(([x, z]) => ({
            x,
            z,
            parts: [
                cube(x, 0.6, z, 6, 0.3, 5, accent, true, 0.7),
                cube(x, 3, z - 2, 2, 5, 2, "#bfefff", true, 0.5),
                cube(x + 2.5, 2, z - 2, 1, 3, 1, "#bfefff", true, 0.5),
            ],
        }));
        const route = [
            [9, -5],
            [-7, 12],
            [-15, -14],
        ];
        const crystal = cube(
            route[0][0],
            2,
            route[0][1],
            0.6,
            1.4,
            0.6,
            "#fff",
            true,
        );
        const beam = cube(0, 3, 0, 0.12, 0.12, 4, "#fff6a0", true, 0.8);
        let gem = null;
        progress(0, route.length);
        return {
            floor,
            update() {
                mirages.forEach((m) =>
                    m.parts.forEach((part) => {
                        part.visible = !near(m.x, m.z, 7);
                    }),
                );
                if (count < route.length) {
                    const [x, z] = route[count];
                    crystal.position.set(x, floor(x, z) + 1.5, z);
                    beam.position.set(p.x, p.y + 3, p.z);
                    beam.lookAt(x, p.y + 3, z);
                    beam.translateZ(3);
                    if (near(x, z)) {
                        progress(count + 1, route.length);
                        if (count === route.length) {
                            crystal.visible = beam.visible = false;
                            gem = fragment(14, -12, floor(14, -12));
                            say("Oasis yang nyata bersinar di timur.");
                        }
                    }
                }
                gem?.();
            },
        };
    },
    "sorak-sepi"() {
        // Ruas jalan: [x1, x2, z1, z2].
        const runs = [
            [-1, 1, 8, 17],
            [-9, 1, 8, 10],
            [-9, -7, -2, 10],
            [-9, 7, -2, 0],
            [5, 7, -10, 0],
            [-1, 7, -10, -8],
            [-1, 1, -16, -8],
        ];
        const floor = (x, z) =>
            runs.some(
                ([a, b, c, d]) =>
                    x >= a - 0.4 &&
                    x <= b + 0.4 &&
                    z >= c - 0.4 &&
                    z <= d + 0.4,
            )
                ? 0
                : null;
        const tiles = [];
        for (let x = -9; x <= 7; x++)
            for (let z = -16; z <= 17; z++)
                if (floor(x, z) !== null)
                    tiles.push({
                        mesh: cube(x, -0.5, z, 0.95, 1, 0.95, ground),
                        seen: -9,
                    });
        for (let a = 0; a < 6.28; a += 0.12)
            for (let t = 0; t < 4; t++)
                solid(
                    Math.sin(a) * (22 + t * 2),
                    t * 1.4,
                    Math.cos(a) * (22 + t * 2),
                    2.4,
                    1.2,
                    2,
                    t % 2 ? "#1b1d33" : "#262944",
                );
        solid(0, -1, -19, 10, 2, 6, "#3a2f4a");
        solid(0, 1.2, -19, 0.15, 2.4, 0.15, "#aaa");
        cube(0, 2.6, -19, 0.4, 0.6, 0.4, "#eee", true);
        cube(0, 8, -19, 3, 14, 3, "#cfd8ff", true, 0.12);
        cube(-14, 18, -35, 5, 5, 1, "#e8ecff", true);
        hemi.intensity = 0.5;
        spawn.set(0, 0, 15);
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.92, 1, 48),
            mat(accent, true, 0.6),
        );
        ring.rotation.x = -Math.PI / 2;
        scene.add(ring);
        let pulse = 0;
        onAct = () => {
            pulse = time;
            ring.position.set(p.x, 0.06, p.z);
        };
        progress(0, 1);
        const gem = fragment(0, -15);
        return {
            floor,
            update() {
                if (time - pulse > 1.4) onAct();
                const radius = (time - pulse) * 8;
                ring.scale.setScalar(radius + 0.1);
                tiles.forEach((t) => {
                    if (
                        near(
                            t.mesh.position.x,
                            t.mesh.position.z,
                            Math.min(radius, 8),
                        )
                    )
                        t.seen = time;
                    t.mesh.visible = time - t.seen < 2.5;
                });
                gem();
            },
        };
    },
};
worlds["sumpah-percuma"] = worlds["pesan-rindu"];

const level = (worlds[slug ?? "hub"] ?? worlds.hub)();
p.copy(spawn);
const merged = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    still.length,
);
const dummy = new THREE.Object3D();
still.forEach(([x, y, z, w, h, d, color], i) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    merged.setMatrixAt(i, dummy.matrix);
    merged.setColorAt(i, new THREE.Color(color));
});
merged.receiveShadow = true;
merged.frustumCulled = false;
scene.add(merged);

const keys = new Set();
$("next-world-button").hidden = true;
$("replay-button").addEventListener("click", () => location.reload());
$("return-hub-button").addEventListener("click", () =>
    location.assign(data.hubUrl),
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

// Klik kanan lalu geser (layar sentuh: geser layar) untuk memutar kamera.
let yaw = 0,
    pitch = 0.65;
const view = $("world");
view.style.touchAction = "none";
view.addEventListener("contextmenu", (e) => e.preventDefault());
view.addEventListener("pointerdown", (e) => {
    if (e.button === 2 || e.pointerType === "touch")
        view.setPointerCapture(e.pointerId);
});
view.addEventListener("pointermove", (e) => {
    if (!view.hasPointerCapture(e.pointerId)) return;
    yaw -= e.movementX * 0.006;
    pitch = THREE.MathUtils.clamp(pitch + e.movementY * 0.004, 0.35, 1.3);
});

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
$("story-close").addEventListener("click", () => show("story-panel", false));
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
$("story-text").textContent = world.story;
$("story-panel").hidden = false;

function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

const clock = new THREE.Clock();
const eye = new THREE.Vector3();
camera.position.set(p.x, p.y + 10, p.z + 12);
renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const pressed = (...names) => Number(names.some((n) => keys.has(n)));
    if (!paused) {
        time += dt;
        const flip = camera.up.y;
        const x =
            (stick.x + pressed("d", "arrowright") - pressed("a", "arrowleft")) *
            flip;
        const z = stick.z + pressed("s", "arrowdown") - pressed("w", "arrowup");
        const length = Math.max(1, Math.hypot(x, z));
        const sin = Math.sin(yaw),
            cos = Math.cos(yaw);
        let vx = ((x * cos + z * sin) / length) * 5.5,
            vz = ((z * cos - x * sin) / length) * 5.5;
        const factor = level.speed?.(vz) ?? 1;
        vx *= factor;
        vz *= factor;
        const open = (nx, nz) => {
            const h = level.floor(Math.round(nx), Math.round(nz));
            return level.air ? h === null || h <= p.y + 0.6 : h !== null;
        };
        if (open(p.x + vx * dt, p.z)) p.x += vx * dt;
        if (open(p.x, p.z + vz * dt)) p.z += vz * dt;
        const h = level.floor(Math.round(p.x), Math.round(p.z));
        if (level.air) {
            jump -= 20 * dt;
            p.y += jump * dt;
            if (h !== null && p.y <= h && p.y > h - 0.8) {
                p.y = h;
                jump = 0;
            }
            if (p.y < -7) reset("Terjatuh. Coba lompat lagi.");
        } else if (h !== null) p.y += (h - p.y) * Math.min(1, 15 * dt);
        if (vx || vz) hero.rotation.y = Math.atan2(vx, vz);
        legs.forEach((leg, i) => {
            leg.rotation.x =
                vx || vz ? Math.sin(time * 11 + i * Math.PI) * 0.7 : 0;
        });
        level.update(dt);
    }
    sun.position.set(p.x + 6, p.y + 14, p.z + 5);
    sun.target.position.copy(p);
    const flat = Math.cos(pitch) * 15;
    eye.set(
        p.x + Math.sin(yaw) * flat,
        p.y + Math.sin(pitch) * 15,
        p.z + Math.cos(yaw) * flat,
    );
    camera.position.lerp(eye, 1 - Math.exp(-8 * dt));
    camera.lookAt(p.x, p.y + 1, p.z);
    renderer.render(scene, camera);
});
$("loading-screen").classList.add("is-hidden");
