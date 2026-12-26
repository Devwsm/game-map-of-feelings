import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const $ = (id) => document.getElementById(id);
const data = JSON.parse($("game-data").textContent);
const slug = data.currentSlug;
const all = { ...data.songs, ...data.bonus };
const mains = Object.keys(data.songs).sort(
    (a, b) => data.songs[a].order - data.songs[b].order,
);
const KEY = "mof-progress";
let done = [];
try {
    done = JSON.parse(localStorage.getItem(KEY)) || [];
} catch {
    done = [];
}
const unlocked = mains.every((key) => done.includes(key));
const world = all[slug] ?? {
    place: "Kepulauan Mula",
    emotion: "PETA MULA",
    mission: "Pilih satu gerbang lalu masuk",
    mechanic: "hub",
    biome: "archipelago",
    seed: 7,
    palette: {
        sky: "#25204b",
        ground: "#655b91",
        accent: "#f4c56b",
        water: "#252d67",
        light: "#fff0c4",
    },
    story: "Setiap gerbang cahaya menuju satu cerita. Dekati gerbang, lalu tekan AKSI.",
    objectives: [],
};
const colors = world.palette;
let seed = world.seed;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

const renderer = new THREE.WebGLRenderer({
    canvas: $("world"),
    antialias: true,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const scene = new THREE.Scene();
scene.background = new THREE.Color(colors.sky);
scene.fog = new THREE.Fog(colors.sky, 30, 65);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
const sun = new THREE.DirectionalLight(colors.light, 1.8);
sun.position.set(6, 12, 4);
scene.add(sun, new THREE.HemisphereLight(colors.light, colors.water, 1.4));

// Semua bentuk dasar berupa kubus supaya dunia dan karakter bergaya voxel.
const box = (w, h = w, d = w) => new THREE.BoxGeometry(w, h, d);
const G = {
    box: box(1),
    ball: box(1.7),
    tube: box(1.6, 1, 1.6),
    pill: box(1.6, 3, 1.6),
    cone: new THREE.ConeGeometry(1.1, 1, 4),
    ring: new THREE.TorusGeometry(1, 0.14, 4, 4),
};
const materials = {};
const mat = (color) =>
    (materials[color] ??= new THREE.MeshStandardMaterial({
        color,
        roughness: 0.75,
    }));
function part(parent, shape, color, [x, y, z], [sx, sy = sx, sz = sx]) {
    const mesh = new THREE.Mesh(G[shape], mat(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}
function group(x, z, parent = scene) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    parent.add(g);
    return g;
}

renderer.shadowMap.enabled = true;
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {
    left: -18,
    right: 18,
    top: 18,
    bottom: -18,
});

// Medan voxel: alun-alun, parit berjembatan, teras, lalu tebing di tepi.
const SIZE = 22;
function cell(x, z) {
    const r = Math.hypot(x, z);
    const bridge = Math.abs(x) <= 1 || Math.abs(z) <= 1;
    if (r > 9 && r <= 11)
        return bridge ? { h: 0, bridge: true } : { h: -0.75, water: true };
    if (r <= 9) return { h: 0 };
    if (r <= 14) return { h: 0.5 };
    return {
        h:
            1 +
            Math.floor(Math.abs(Math.sin(x * 0.45) + Math.cos(z * 0.38)) * 2.5),
    };
}
const blocks = [];
for (let x = -SIZE; x <= SIZE; x++) {
    for (let z = -SIZE; z <= SIZE; z++) {
        const r = Math.hypot(x, z);
        if (r > SIZE) continue;
        const { h, water, bridge } = cell(x, z);
        const path = !water && r <= 9 && (Math.abs(x) <= 1 || Math.abs(z) <= 1);
        const top = water
            ? colors.water
            : bridge
              ? "#b8793f"
              : path
                ? colors.accent
                : colors.ground;
        const shade = 0.9 + random() * 0.2;
        blocks.push({
            x,
            z,
            y: h - 0.25,
            height: 0.5,
            color: new THREE.Color(top).multiplyScalar(
                bridge && (x + z) % 2
                    ? shade * 0.8
                    : path
                      ? shade * 0.75
                      : shade,
            ),
        });
        // Dinding tanah di bawah permukaan.
        blocks.push({
            x,
            z,
            y: (h - 0.5 - 3) / 2,
            height: h + 2.5,
            color: new THREE.Color(colors.ground).multiplyScalar(
                0.4 + random() * 0.12,
            ),
        });
    }
}
const terrain = new THREE.InstancedMesh(
    G.box,
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    blocks.length,
);
const dummy = new THREE.Object3D();
blocks.forEach((block, i) => {
    dummy.position.set(block.x, block.y, block.z);
    dummy.scale.set(1, block.height, 1);
    dummy.updateMatrix();
    terrain.setMatrixAt(i, dummy.matrix);
    terrain.setColorAt(i, block.color);
});
terrain.receiveShadow = true;
scene.add(terrain);

// Lentera di empat sisi alun-alun.
const flame = new THREE.MeshBasicMaterial({ color: "#ffc45e" });
[
    [2, 8],
    [-8, 2],
    [8, -2],
    [-2, -8],
].forEach(([x, z]) => {
    const post = group(x, z);
    part(post, "box", "#3a2c3f", [0, 0.6, 0], [0.2, 1.2, 0.2]);
    part(post, "box", "#ffc45e", [0, 1.4, 0], [0.4]).material = flame;
    const light = new THREE.PointLight("#ff9a3c", 12, 7);
    light.position.y = 1.8;
    post.add(light);
});

// Dekorasi khas tiap biome.
const decor = {
    archipelago: (g) => {
        part(g, "ball", colors.ground, [0, 0, 0], [1, 0.6, 1]);
        part(g, "cone", colors.accent, [0, 1, 0], [0.25, 1.2, 0.25]);
    },
    harbor: (g) => {
        part(g, "tube", "#5b4636", [0, 0.6, 0], [0.18, 1.2, 0.18]);
        part(g, "ball", colors.accent, [0, 1.35, 0], [0.2]);
    },
    city: (g) => {
        const h = 1 + random() * 3;
        part(g, "box", colors.water, [0, h / 2, 0], [1.1, h, 1.1]);
        part(g, "box", colors.accent, [0, h * 0.7, 0.57], [0.6, 0.25, 0.05]);
    },
    coast: (g) => {
        part(g, "tube", "#8a5a36", [0, 1, 0], [0.14, 2, 0.14]);
        part(g, "ball", "#2f9e6b", [0, 2.1, 0], [1, 0.3, 1]);
    },
    canyon: (g) => {
        const h = 0.6 + random() * 2;
        part(g, "cone", "#6b2f28", [0, h / 2, 0], [0.8, h, 0.8]);
        part(g, "ball", "#ff7a32", [0.7, 0.05, 0], [0.25, 0.08, 0.25]);
    },
    station: (g) => {
        part(g, "box", "#6d4a3c", [0, 0.3, 0], [1.4, 0.15, 0.5]);
        part(g, "tube", "#3a3358", [0.8, 0.9, 0], [0.07, 1.8, 0.07]);
        part(g, "ball", colors.accent, [0.8, 1.9, 0], [0.18]);
    },
    garden: (g) => {
        ["#ff8fab", "#fff0bd", "#b58cff"].forEach((c, i) => {
            part(
                g,
                "tube",
                "#3f8f4a",
                [i * 0.4 - 0.4, 0.3, 0],
                [0.04, 0.6, 0.04],
            );
            part(g, "ball", c, [i * 0.4 - 0.4, 0.65, 0], [0.18]);
        });
    },
    forest: (g) => {
        part(g, "tube", "#5a3b28", [0, 0.6, 0], [0.2, 1.2, 0.2]);
        part(g, "ball", "#2f7d4f", [0, 1.8, 0], [0.9, 1, 0.9]);
    },
    desert: (g) => {
        part(g, "pill", "#2f8a55", [0, 0.8, 0], [0.22, 0.9, 0.22]);
        part(g, "pill", "#2f8a55", [0.4, 1, 0], [0.13, 0.4, 0.13]);
    },
    marsh: (g) => {
        [0, 0.3, -0.3].forEach((x) => {
            part(g, "tube", "#4f7a55", [x, 0.6, x / 2], [0.04, 1.2, 0.04]);
            part(g, "pill", "#7a5a38", [x, 1.25, x / 2], [0.09, 0.2, 0.09]);
        });
    },
};
for (let i = 0; i < 46; i++) {
    const angle = random() * Math.PI * 2,
        radius = 8.5 + random() * 5.5;
    const x = Math.round(Math.cos(angle) * radius * 1.3),
        z = Math.round(Math.sin(angle) * radius * 1.3);
    const spot = cell(x, z);
    if (spot.water || spot.bridge || Math.hypot(x, z) > SIZE) continue;
    const item = group(x, z);
    item.position.y = spot.h;
    (decor[world.biome] ?? decor.archipelago)(item);
}

function character(x, z, shirt, hair, glasses) {
    const g = group(x, z);
    const legs = [-0.17, 0.17].map((side) =>
        part(g, "pill", "#2b2942", [side, 0.3, 0], [0.13, 0.25, 0.13]),
    );
    part(g, "pill", shirt, [0, 0.85, 0], [0.34, 0.35, 0.3]);
    [-0.42, 0.42].forEach((side) =>
        part(g, "pill", "#d49a72", [side, 0.82, 0], [0.09, 0.28, 0.09]),
    );
    part(g, "ball", "#d49a72", [0, 1.62, 0], [0.42]);
    part(g, "ball", hair, [0, 1.8, -0.08], [0.46, 0.34, 0.46]);
    if (glasses) {
        part(g, "ball", hair, [0, 2.16, -0.1], [0.22]);
        [-0.15, 0.15].forEach((side) =>
            part(g, "ball", "#14101c", [side, 1.63, 0.39], [0.13, 0.1, 0.05]),
        );
    } else
        [-0.14, 0.14].forEach((side) =>
            part(g, "ball", "#14101c", [side, 1.63, 0.4], [0.05]),
        );
    return { g, legs };
}
const hero = character(0, 6, "#2f7fd6", "#222034", true);
const npc = slug ? character(0, -1.5, colors.accent, "#2b1d1a", false) : null;

const goals = [];
function goal(x, z, info) {
    const g = group(x, z);
    const ring = part(g, "ring", colors.accent, [0, 0.08, 0], [0.9]);
    ring.rotation.x = Math.PI / 2;
    const core = part(
        g,
        slug ? "ball" : "pill",
        colors.light,
        [0, 1, 0],
        [0.32],
    );
    goals.push({ g, core, info, x, z, state: 0, done: false });
}
if (slug) {
    [
        [-6, 1],
        [6, -2],
        [1, -7],
    ].forEach(([x, z], i) => goal(x, z, world.objectives[i]));
} else {
    const gates = unlocked ? [...mains, ...Object.keys(data.bonus)] : mains;
    gates.forEach((key, i) => {
        const a = (i / gates.length) * Math.PI * 2;
        goal(Math.sin(a) * 7.5, -Math.cos(a) * 7.5, {
            name: all[key].title,
            detail: all[key].place,
            key,
        });
    });
}

const mechanic = world.mechanic;
const HELP = {
    sequence: "Nyalakan sesuai urutan misi.",
    sound: "Ikuti penanda yang berdenyut.",
    rhythm: "Tekan AKSI saat penanda membesar.",
    delivery: "Ambil, lalu antar ke penjaga.",
    align: "Putar tiap pemantul tiga kali.",
    reflect: "Renungkan tiap janji tiga kali.",
    hidden: "Penanda baru tampak dari dekat.",
    discover: "Fatamorgana: penanda hilang dari jauh.",
    plant: "Tanam, tunggu tumbuh, lalu petik.",
};
const order = mechanic === "sound" ? [2, 0, 1] : [0, 1, 2];
let count = 0,
    carrying = null,
    paused = true,
    time = 0;
const say = (text) => {
    $("interaction-hint").textContent = text;
};

function hud() {
    $("quest-progress-bar").style.width =
        `${slug ? (count / 3) * 100 : (mains.filter((k) => done.includes(k)).length / mains.length) * 100}%`;
    $("quest-count").textContent = slug
        ? `${count} / 3: ${goals.find((o) => !o.done)?.info.name ?? "selesai"}`
        : `${mains.filter((k) => done.includes(k)).length} / ${mains.length} dunia`;
}

function finish(target) {
    target.done = true;
    target.g.visible = false;
    count++;
    say(`${target.info.name}: ${target.info.detail}`);
    hud();
    if (count < 3) return;
    if (!done.includes(slug)) done.push(slug);
    try {
        localStorage.setItem(KEY, JSON.stringify(done));
    } catch {
        /* progres tidak tersimpan */
    }
    paused = true;
    $("complete-title").textContent = world.place;
    $("complete-text").textContent = world.ending;
    const cover = $("complete-art");
    cover.hidden = false;
    cover.onerror = () => {
        cover.hidden = true;
    };
    cover.src = `${data.assets.artwork}/${world.artwork}.webp`;
    $("complete-panel").hidden = false;
}

const distance = (x, z) =>
    Math.hypot(hero.g.position.x - x, hero.g.position.z - z);

function act() {
    if (paused) return;
    if (carrying && distance(npc.g.position.x, npc.g.position.z) < 2) {
        const item = carrying;
        carrying = null;
        return finish(item);
    }
    const target = goals.find(
        (o) => !o.done && o !== carrying && distance(o.x, o.z) < 1.8,
    );
    if (!target)
        return say(HELP[mechanic] ?? "Dekati penanda, lalu tekan AKSI.");
    if (!slug) return location.assign(`${data.hubUrl}/${target.info.key}`);
    if (
        (mechanic === "sequence" || mechanic === "sound") &&
        goals.indexOf(target) !== order[count]
    )
        return say("Belum giliran penanda ini.");
    if (mechanic === "rhythm" && Math.sin(time * 3) < 0.5)
        return say("Belum pas. Tunggu sampai membesar.");
    if (mechanic === "delivery") {
        if (carrying) return say("Antar dulu yang sedang dibawa.");
        carrying = target;
        return say(`${target.info.name} dibawa. Antar ke penjaga.`);
    }
    if ((mechanic === "align" || mechanic === "reflect") && ++target.state < 3)
        return say(`${target.info.name}: ${target.state} / 3`);
    if (mechanic === "plant") {
        if (!target.state) {
            target.state = time;
            return say("Benih ditanam. Tunggu sebentar.");
        }
        if (time - target.state < 4) return say("Masih tumbuh.");
    }
    finish(target);
}

const keys = new Set();
const stick = { x: 0, z: 0 };

// Klik kanan lalu geser (di layar sentuh: geser layar) untuk memutar kamera.
let yaw = 0,
    pitch = 0.85;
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
addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key.startsWith("arrow") || key === " ") e.preventDefault();
    if ((key === "e" || key === " ") && !e.repeat) act();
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
$("action-button").addEventListener("click", act);

const show = (id, open) => {
    $(id).hidden = !open;
    paused = open;
    keys.clear();
};
$("story-close").addEventListener("click", () => show("story-panel", false));
$("map-button").addEventListener("click", () => show("map-panel", true));
$("map-close").addEventListener("click", () => show("map-panel", false));
$("replay-button").addEventListener("click", () => location.reload());
$("return-hub-button").addEventListener("click", () =>
    location.assign(data.hubUrl),
);
const next = mains[mains.indexOf(slug) + 1];
$("next-world-button").hidden = !next;
$("next-world-button").addEventListener("click", () =>
    location.assign(`${data.hubUrl}/${next}`),
);

(unlocked ? [...mains, ...Object.keys(data.bonus)] : mains).forEach((key) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "map-item";
    const img = Object.assign(new Image(), {
        src: `${data.assets.island}/${key}.webp`,
        alt: "",
        loading: "lazy",
    });
    const label = document.createElement("span");
    label.append(
        Object.assign(document.createElement("strong"), {
            textContent: all[key].title,
        }),
    );
    label.append(
        Object.assign(document.createElement("small"), {
            textContent: done.includes(key) ? "Selesai" : all[key].place,
        }),
    );
    item.append(img, label);
    item.addEventListener("click", () =>
        location.assign(`${data.hubUrl}/${key}`),
    );
    $("map-list").append(item);
});
$("bonus-lock").hidden = unlocked;

$("world-emotion").textContent = world.emotion ?? "EPILOG";
$("world-title").textContent = world.place;
$("world-mission").textContent = `${world.mission}. ${HELP[mechanic] ?? ""}`;
$("story-title").textContent = world.place;
$("story-text").textContent = world.story;
$("story-panel").hidden = false;
hud();

function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

const clock = new THREE.Clock();
const eye = new THREE.Vector3();
const velocity = new THREE.Vector2();
renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    const pressed = (...names) => Number(names.some((n) => keys.has(n)));
    let x = stick.x + pressed("d", "arrowright") - pressed("a", "arrowleft");
    let z = stick.z + pressed("s", "arrowdown") - pressed("w", "arrowup");
    const length = Math.max(1, Math.hypot(x, z));
    if (paused) x = z = 0;
    // Arah gerak mengikuti arah pandang kamera.
    const sin = Math.sin(yaw),
        cos = Math.cos(yaw);
    velocity.lerp(
        {
            x: ((x * cos + z * sin) / length) * 5.5,
            y: ((z * cos - x * sin) / length) * 5.5,
        },
        1 - Math.exp(-12 * dt),
    );
    const p = hero.g.position;
    const open = (nx, nz) =>
        !cell(Math.round(nx), Math.round(nz)).water &&
        Math.hypot(nx, nz) <= 13.8;
    if (open(p.x + velocity.x * dt, p.z)) p.x += velocity.x * dt;
    if (open(p.x, p.z + velocity.y * dt)) p.z += velocity.y * dt;
    p.y +=
        (cell(Math.round(p.x), Math.round(p.z)).h - p.y) *
        (1 - Math.exp(-15 * dt));
    const speed = velocity.length();
    if (speed > 0.3) hero.g.rotation.y = Math.atan2(velocity.x, velocity.y);
    hero.legs.forEach((leg, i) => {
        leg.rotation.x =
            Math.sin(time * 11 + i * Math.PI) * Math.min(speed / 5, 1) * 0.7;
    });
    if (npc) npc.g.position.y = Math.sin(time * 2) * 0.05;

    goals.forEach((o, i) => {
        const near = distance(o.x, o.z);
        o.core.visible = !(
            (mechanic === "hidden" && near > 4) ||
            (mechanic === "discover" && near > 6)
        );
        let size = 0.32;
        if (mechanic === "rhythm") size += Math.sin(time * 3) * 0.14;
        if (mechanic === "sound" && i === order[count])
            size += Math.abs(Math.sin(time * 5)) * 0.2;
        if (mechanic === "plant" && o.state)
            size += Math.min(time - o.state, 4) * 0.08;
        o.core.scale.setScalar(size);
        o.core.position.y = 1 + Math.sin(time * 2 + i) * 0.15;
        if (o === carrying) o.g.position.set(p.x, p.y + 1.6, p.z);
    });

    const flat = Math.cos(pitch) * 16;
    eye.set(
        p.x + Math.sin(yaw) * flat,
        p.y + Math.sin(pitch) * 16,
        p.z + Math.cos(yaw) * flat,
    );
    camera.position.lerp(eye, 1 - Math.exp(-8 * dt));
    camera.lookAt(p.x, p.y + 0.8, p.z);
    renderer.render(scene, camera);
});
$("loading-screen").classList.add("is-hidden");
