# game.mapoffeelings.com

Campaign mini game 3D pixel open world untuk album Map of Feelings (Whisnu Santika). Pendamping mapoffeelings.com.

## Jalankan lokal

    composer install && npm install
    cp .env.example .env && php artisan key:generate
    npm run build && php artisan serve

## Rencana

- [x] Tahap 1: landing intro, pulau pixel, aset dikompres
- [x] Tahap 2: tiap lagu punya peta, cerita 3 kenangan, artis, dan lagu di akhir
- [x] Jelajah layar penuh, popup album, sprite baru, cerita pembuka dan penutup
- [ ] Tahap 3: sambungkan 10 peta jadi satu open world, simpan progres
- [ ] Tahap 4: auto deploy GitHub Actions + SSH

## Menunggu konfirmasi

- Pasangan audio tiap lagu (`config/songs.php`, masih tebakan).
- Naskah cerita tiap lagu.
- Foto referensi artis untuk model pixel (sekarang karakter sementara).
