# Map of Feelings — Mini 3D Pixel Exploration

Campaign game pendamping album **Map of Feelings** — Whisnu Santika. Pemain menjelajahi satu hub kepulauan dan sepuluh dunia yang masing-masing mengangkat cerita, suasana, dan misi berbeda dari lagu utama.

## Struktur pengalaman

- **Kepulauan Mula (hub):** pusat perjalanan dengan sepuluh gerbang menuju dunia lagu.
- **10 dunia utama:** Peta Mula (Intro), Aku Harus Pergi, Tak Peka, Tak Mendua, Hilang Warasnya, Pesan Rindu, YTTA, Sedih Harus Kau Buang, Fatamorgana, dan Sorak Sepi.
- **Epilog rahasia:** Sumpah Percuma bersama Tiara Andini, terbuka setelah seluruh dunia utama diselesaikan.
- Setiap dunia memiliki biome, palet warna, narasi pembuka, tiga objektif, mekanisme misi, landmark, NPC, dan penutup berbeda.
- Cerita dan misi adalah interpretasi kreatif untuk campaign game, bukan kutipan lirik atau pernyataan cerita resmi dari artis.

## Teknologi dan batasan

- Laravel + Blade + Vite.
- Three.js 0.180.0 dimuat dari CDN saat halaman game dibuka; browser membutuhkan koneksi internet untuk memuat engine.
- Dunia dan karakter bergaya voxel dengan bayangan; kamera diputar lewat klik kanan + geser (HP: geser layar).
- Tidak membutuhkan database, queue, atau proses daemon.
- Progress dunia selesai disimpan lokal di browser melalui `localStorage`; belum tersinkron lintas perangkat atau akun.
- Mobile-first: joystick virtual di kiri, tombol AKSI di kanan, dan arahan landscape. Browser tidak dipaksa memutar layar.
- Desktop: WASD / tombol panah untuk bergerak, E / Space untuk interaksi.
- Audio per lagu belum dipasang karena pasangan file audio yang tersedia di project sebelumnya belum terverifikasi.

## Menjalankan lokal

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
npm run build
php artisan serve
```

Buka `http://127.0.0.1:8000`, lalu pilih **Masuk ke dunia pixel**.

## Route

| Route             | Fungsi                         |
| ----------------- | ------------------------------ |
| `/`               | Campaign landing               |
| `/jelajah`        | Kepulauan Mula / hub           |
| `/jelajah/{slug}` | Dunia lagu atau epilog rahasia |

## Data konten

- `config/songs.php`: sepuluh dunia utama, artis, emosi, palet, cerita, misi, dan ending.
- `config/bonus.php`: epilog Sumpah Percuma.
- `resources/js/explore.js`: renderer 3D, kontrol, interaksi, quest, dan penyimpanan progress lokal.
- `resources/views/explore.blade.php`: HUD dan panel game.

## Pemeriksaan

```bash
php artisan test
npm run build
```

Pastikan semua route di atas dapat dibuka, gerbang hub dapat dipilih, setiap dunia memiliki tiga objektif, progress selesai bertambah, dan bonus terbuka setelah sepuluh dunia utama selesai.

## Catatan deployment

- Deploy hasil `public/build` yang dihasilkan oleh `npm run build`.
- Jangan mengunggah `.env`, `.git`, `node_modules`, atau file runtime lokal.
- Pastikan hosting mengizinkan file statis dari `public/build` dan browser dapat mengakses CDN jsDelivr.
