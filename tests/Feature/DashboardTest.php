<?php

namespace Tests\Feature;

use Tests\TestCase;

class DashboardTest extends TestCase
{
    public function test_login_statistik_dan_reset(): void
    {
        $path = sys_get_temp_dir() . '/mof-' . uniqid();
        mkdir("$path/app", 0777, true);
        $this->app->useStoragePath($path);

        config(['dashboard.email' => null, 'dashboard.password' => null]);
        $this->get('/dashboard')->assertNotFound();

        config(['dashboard.email' => 'admin@contoh.test', 'dashboard.password' => 'rahasia']);
        $this->get('/dashboard')->assertRedirect('/dashboard/login');
        $this->post('/dashboard/login', ['email' => 'admin@contoh.test', 'password' => 'salah'])->assertSessionHasErrors('login');

        $this->postJson('/jejak', ['event' => 'view', 'key' => 'aku-harus-pergi'])->assertNoContent();
        $this->postJson('/jejak', ['event' => 'hack', 'key' => 'x'])->assertUnprocessable();
        $this->postJson('/buku-tamu', ['name' => 'sari'])->assertCreated();

        $this->post('/dashboard/login', ['email' => 'admin@contoh.test', 'password' => 'rahasia'])->assertRedirect('/dashboard');
        $this->get('/dashboard')->assertOk()->assertSee('Analisis lagu')->assertSee('@sari');
        $this->get('/dashboard/tamu.csv')->assertOk()->assertSee('sari');
        $this->post('/dashboard/reset/tamu')->assertRedirect();
        $this->getJson('/buku-tamu')->assertJsonPath('entries', [])->assertJsonPath('mine', null);

        array_map('unlink', glob("$path/app/*"));
        rmdir("$path/app");
        rmdir($path);
    }
}