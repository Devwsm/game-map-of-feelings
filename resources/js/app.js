const card = document.querySelector("#card");

document.querySelectorAll(".isle").forEach((isle) =>
    isle.addEventListener("click", () => {
        const art = card.querySelector("img");
        art.src = isle.dataset.art;
        art.alt = `Artwork ${isle.dataset.title}`;
        card.querySelector("h2").textContent = isle.dataset.title;
        card.querySelector(".explore").href = isle.dataset.url;
        card.showModal();
    }),
);

// Audio baru diunduh saat tombol ditekan.
const sound = document.querySelector("#sound");
let music;

sound.addEventListener("click", async () => {
    music ??= Object.assign(new Audio(sound.dataset.src), { loop: true });
    if (music.paused) await music.play();
    else music.pause();
    sound.setAttribute("aria-pressed", String(!music.paused));
    sound.textContent = music.paused ? "Nyalakan musik" : "Matikan musik";
});
