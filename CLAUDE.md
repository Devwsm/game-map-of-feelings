# Aturan project — Map of Feelings

## Arah produk

- Campaign game mini 3D pixel exploration untuk album Map of Feelings — Whisnu Santika.
- Pertahankan hubungan antara warna/artwork album dan suasana tiap dunia.
- Hub: Kepulauan Mula. Sepuluh dunia utama mengikuti urutan tracklist. Sumpah Percuma adalah epilog rahasia, bukan pengganti lagu utama.
- Cerita, dialog, dan misi adalah interpretasi kreatif; jangan menyalin lirik atau mengklaimnya sebagai cerita resmi artis.

## Teknis

- Laravel + Blade + Vite; target shared hosting.
- Three.js 0.180.0 dari CDN, dimuat hanya pada halaman game. Tidak ada database, queue, atau daemon.
- Dunia dan karakter bergaya voxel (kubus) di Three.js dengan bayangan. Kamera: klik kanan + geser, atau geser layar di HP.
- Progress hanya disimpan lokal di browser (`localStorage`) sampai ada kebutuhan backend.
- Mobile-first: landscape direkomendasikan, bukan dipaksa. Joystick kiri, tombol AKSI kanan. Desktop WASD/arrow + E/Space.
- Teks UI bahasa Indonesia. Data lagu dan misi berada di `config/songs.php`; bonus di `config/bonus.php`.
- Jangan memasangkan audio berdasarkan tebakan. Gunakan hanya audio yang sudah diverifikasi untuk tiap lagu.

## Aset dan performa

- Pertahankan artwork, logo, dan gambar pulau. Karakter dan objek 3D dibuat lewat kode.
- Optimalkan gambar sebagai WebP dan jaga tetap tajam.
- Jangan menambah library besar tanpa alasan.
- Jangan memasukkan `.env`, `.git`, `node_modules`, cache, atau file runtime ke paket publik.

## Format kirim setiap update

1. Ringkasan perubahan singkat, jelas, padat, bahasa Indonesia.
2. Daftar nama file dan path, sesuai urutan pengiriman.
3. Pesan commit GitHub: judul bahasa Inggris, deskripsi bahasa Indonesia.
4. Langkah pengecekan.
5. `public/` dikirim sebagai satu ZIP; file di luar `public/` dikirim satu per satu.
