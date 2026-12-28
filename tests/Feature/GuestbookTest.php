<?php

namespace Tests\Feature;

use Tests\TestCase;

class GuestbookTest extends TestCase
{
    public function test_nama_tersimpan_dan_nama_aneh_ditolak(): void
    {
        $path = sys_get_temp_dir() . '/mof-' . uniqid();
        mkdir("$path/app", 0777, true);
        $this->app->useStoragePath($path);

        $this->getJson('/buku-tamu')->assertOk()->assertExactJson([]);
        $this->postJson('/buku-tamu', ['name' => 'Sari'])->assertCreated()->assertJsonPath('0.name', 'Sari');
        $this->postJson('/buku-tamu', ['name' => '<script>'])->assertUnprocessable();
        $this->getJson('/buku-tamu')->assertJsonCount(1);

        unlink("$path/app/buku-tamu.json");
        rmdir("$path/app");
        rmdir($path);
    }
}