# game.mapoffeelings.com

Campaign mini game 3D pixel open world untuk album Map of Feelings (Whisnu Santika). Pendamping mapoffeelings.com.

## Jalankan lokal

    composer install && npm install
    cp .env.example .env && php artisan key:generate
    npm run build && php artisan serve

## Rencana

- [x] Tahap 1: landing intro, pulau pixel dari artwork, aset dikompres
- [x] Tahap 2: jelajah per pulau di `/jelajah/{lagu}` (karakter, keyboard/sentuh, titik lagu)
- [ ] Tahap 3: peta open world 10 pulau, audio tiap titik
- [ ] Tahap 4: auto deploy GitHub Actions + SSH ke shared hosting

## Belum diputuskan

- Pasangan audio emosi (`assets/audio`) dengan tiap lagu.
- Apa yang terjadi di titik lagu selain menampilkan artwork (cuplikan audio?).
