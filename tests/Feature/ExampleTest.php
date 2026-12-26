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
}
