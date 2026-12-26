# Aturan project

## Teknis

- Laravel + Vite, target shared hosting; tanpa database, queue, atau proses daemon.
- Ringan: halaman disajikan server apa adanya, 3D dipra-render jadi gambar, audio diunduh hanya saat diputar.
- Render: canvas 2D isometrik tanpa library; peta dibuat di browser dari seed dan tema di `config/songs.php`.
- Sprite karakter dan objek di `public/assets/sprites` (PNG, outline gelap, gaya chibi).
- Gambar WebP, audio MP3 VBR (q 3). Jangan commit WAV atau file mentah.
- Teks antarmuka bahasa Indonesia. Daftar lagu ada di `config/songs.php`.

## Format kirim

1. Ringkasan bahasa awam (Indonesia).
2. Daftar file bernomor sesuai urutan kirim, path dalam code span, tandai file baru.
3. Pesan commit GitHub: judul Inggris, deskripsi Indonesia.
4. File: satu per satu, kecuali `public/`, `resources/`, `tests/` (zip berisi seluruh folder).

- Selama belum deploy, tidak perlu langkah pre-deploy.
- Rencana diperbarui di README.md, aturan di CLAUDE.md.
