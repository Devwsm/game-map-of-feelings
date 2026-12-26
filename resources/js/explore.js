const canvas = document.querySelector("#world");
const hint = document.querySelector("#hint");
const ctx = canvas.getContext("2d");
const N = 20,
    W = 8,
    T = 4,
    OX = 128,
    OY = 30,
    SPEED = 5;
const keys = new Set();
const player = { x: 9, y: 16 };
const goal = { x: 9, y: 5 };
let tiles,
    ground,
    pointer,
    frame,
    last,
    found = false;

const tileAt = (x, y) => {
    const i = Math.round(x),
        j = Math.round(y);
    return i >= 0 && j >= 0 && i < N && j < N ? tiles[j * N + i] : null;
};
const screen = (x, y, h) => [
    Math.round(OX + (x - y) * W),
    Math.round(OY + (x + y) * T + T - h),
];

function face(g, color, shade, points) {
    g.beginPath();
    points.forEach(([x, y]) => g.lineTo(x, y));
    g.fillStyle = color;
    g.fill();
    g.fillStyle = `rgb(0 0 0 / ${shade})`;
    g.fill();
}

function block(g, x, y) {
    const [color, h, d] = tileAt(x, y);
    const [px, cy] = screen(x, y, h);
    const low = cy + h + 10 + d;
    face(g, color, 0.45, [
        [px - W, cy],
        [px, cy + T],
        [px, low + T],
        [px - W, low],
    ]);
    face(g, color, 0.65, [
        [px + W, cy],
        [px, cy + T],
        [px, low + T],
        [px + W, low],
    ]);
    face(g, color, 0, [
        [px, cy - T],
        [px + W, cy],
        [px, cy + T],
        [px - W, cy],
    ]);
}

// Dari belakang ke depan.
function eachTile(draw) {
    for (let s = 0; s <= 2 * N - 2; s++) {
        for (let x = 0; x < N; x++) {
            if (tileAt(x, s - x)) draw(x, s - x);
        }
    }
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(ground, 0, 0);

    const [gx, gy] = screen(goal.x, goal.y, tileAt(goal.x, goal.y)[1]);
    ctx.fillStyle = "rgb(255 246 200 / .45)";
    ctx.fillRect(gx - 3, gy - 40, 6, 40);
    ctx.fillStyle = "#fff6c8";
    ctx.fillRect(gx - 1, gy - 40, 2, 40);

    const [px, py] = screen(player.x, player.y, tileAt(player.x, player.y)[1]);
    ctx.fillStyle = "#17133a";
    ctx.fillRect(px - 4, py - 15, 8, 16);
    ctx.fillStyle = "#f7ecd6";
    ctx.fillRect(px - 3, py - 14, 6, 5);
    ctx.fillStyle = "#ffb65c";
    ctx.fillRect(px - 3, py - 9, 6, 6);
    ctx.fillStyle = "#f7ecd6";
    ctx.fillRect(px - 3, py - 3, 2, 3);
    ctx.fillRect(px + 1, py - 3, 2, 3);

    // Gambar ulang blok di depan yang lebih tinggi agar karakter tertutup dengan benar.
    const depth = Math.round(player.x) + Math.round(player.y);
    const height = tileAt(player.x, player.y)[1];
    eachTile((x, y) => {
        if (
            x + y > depth &&
            tileAt(x, y)[1] > height + 3 &&
            Math.abs(screen(x, y, 0)[0] - px) < W * 2
        )
            block(ctx, x, y);
    });
}

function direction() {
    let dx = 0,
        dy = 0;
    if (keys.has("arrowleft") || keys.has("a")) dx--;
    if (keys.has("arrowright") || keys.has("d")) dx++;
    if (keys.has("arrowup") || keys.has("w")) dy--;
    if (keys.has("arrowdown") || keys.has("s")) dy++;
    if (!dx && !dy && pointer) {
        const [px, py] = screen(
            player.x,
            player.y,
            tileAt(player.x, player.y)[1],
        );
        if (Math.hypot(pointer[0] - px, pointer[1] - py) > 4) {
            dx = (pointer[0] - px) / W;
            dy = (pointer[1] - py) / T;
        }
    }
    const u = dx + dy,
        v = dy - dx,
        length = Math.hypot(u, v);
    return length ? [u / length, v / length] : null;
}

// Loop hanya berjalan selama ada input.
function step(time) {
    const move = direction();
    if (!move) {
        frame = null;
        return;
    }
    const distance = SPEED * Math.min((time - last) / 1000, 0.05);
    last = time;
    if (tileAt(player.x + move[0] * distance, player.y))
        player.x += move[0] * distance;
    if (tileAt(player.x, player.y + move[1] * distance))
        player.y += move[1] * distance;

    if (!found && Math.hypot(player.x - goal.x, player.y - goal.y) < 1) {
        found = true;
        hint.textContent = "Titik lagu ditemukan.";
        document.querySelector("#found").hidden = false;
    }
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

async function start() {
    const response = await fetch(canvas.dataset.map);
    if (!response.ok) throw new Error(response.status);
    tiles = await response.json();

    ground = document.createElement("canvas");
    ground.width = canvas.width;
    ground.height = canvas.height;
    const g = ground.getContext("2d");
    eachTile((x, y) => block(g, x, y));
    render();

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
}

start().catch(() => {
    hint.textContent = "Pulau gagal dimuat. Muat ulang halaman.";
});
