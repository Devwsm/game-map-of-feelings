<?php

namespace Tests\Feature;

use Tests\TestCase;

class ExampleTest extends TestCase
{
    public function test_landing_dan_semua_pulau(): void
    {
        $this->withoutVite();
        $landing = $this->get('/')->assertOk();

        foreach (config('songs') as $slug => $song) {
            $landing->assertSee($song['title']);
            $this->get("/jelajah/$slug")->assertOk()->assertSee($song['place']);
            $this->assertFileExists(public_path("assets/audio/{$song['audio']}.mp3"));
        }

        $this->get('/jelajah/tidak-ada')->assertNotFound();
    }
}