# game.mapoffeelings.com

Campaign mini game 3D pixel open world untuk album Map of Feelings (Whisnu Santika). Pendamping mapoffeelings.com.

## Jalankan lokal

    composer install && npm install
    cp .env.example .env && php artisan key:generate
    npm run build && php artisan serve

## Rencana

- [x] Tahap 1: landing intro, pulau pixel dari artwork, aset dikompres
- [ ] Tahap 2: prototipe jelajah satu pulau (karakter, gerak keyboard/sentuh)
- [ ] Tahap 3: peta open world 10 pulau, audio tiap titik
- [ ] Tahap 4: auto deploy GitHub Actions + SSH ke shared hosting

## Belum diputuskan

- Pasangan audio emosi (`assets/audio`) dengan tiap lagu.
- Teknik render 3D (usulan: isometrik canvas 2D, aset pra-render).
