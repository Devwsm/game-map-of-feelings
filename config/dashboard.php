<?php

// Akun dashboard diisi di .env. Kalau kosong, dashboard tidak bisa dibuka.
return [
    'username' => env('ADMIN_USERNAME'),
    'email' => env('ADMIN_EMAIL'),
    'password' => env('ADMIN_PASSWORD'),
];
