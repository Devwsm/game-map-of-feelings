<?php

namespace Tests\Feature;

use Tests\TestCase;

class GuestbookTest extends TestCase
{
    public function test_satu_sesi_sekali_dan_username_tidak_boleh_sama(): void
    {
        $path = sys_get_temp_dir() . '/mof-' . uniqid();
        mkdir("$path/app", 0777, true);
        $this->app->useStoragePath($path);

        $this->getJson('/buku-tamu')->assertOk()->assertJsonPath('entries', []);
        $this->postJson('/buku-tamu', ['name' => '<script>'])->assertUnprocessable();
        $this->postJson('/buku-tamu', ['name' => '@Sari.id'])->assertCreated()->assertJsonPath('mine', 'sari.id');
        $this->postJson('/buku-tamu', ['name' => 'lain'])->assertStatus(409);

        $this->flushSession();
        $this->postJson('/buku-tamu', ['name' => 'SARI.ID'])->assertStatus(409);
        $this->getJson('/buku-tamu')->assertJsonCount(1, 'entries');

        unlink("$path/app/buku-tamu.json");
        rmdir("$path/app");
        rmdir($path);
    }
}