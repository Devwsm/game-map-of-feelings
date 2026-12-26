<?php

namespace Tests\Feature;

use Tests\TestCase;

class ExampleTest extends TestCase
{
    public function test_landing_menampilkan_semua_pulau(): void
    {
        $this->withoutVite();

        $response = $this->get('/')->assertOk();

        foreach (config('songs') as $slug => $title) {
            $response->assertSee($title);
            $this->assertFileExists(public_path("assets/island/$slug.webp"));
        }
    }

    public function test_setiap_pulau_bisa_dijelajahi(): void
    {
        $this->withoutVite();

        foreach (config('songs') as $slug => $title) {
            $this->get("/jelajah/$slug")->assertOk()->assertSee($title);
            $this->assertFileExists(public_path("assets/map/$slug.json"));
        }

        $this->get('/jelajah/tidak-ada')->assertNotFound();
    }
}