<?php

namespace Tests\Feature;

use Tests\TestCase;

class MapOfFeelingsTest extends TestCase
{
    public function test_campaign_landing_is_available(): void
    {
        $this->get('/')->assertOk()->assertSee('Sepuluh rasa, sepuluh dunia.');
    }

    public function test_hub_is_available(): void
    {
        $this->get('/jelajah')->assertOk()->assertSee('Kepulauan Mula');
    }

    public function test_each_main_song_has_an_exploration_route(): void
    {
        foreach (array_keys(config('songs')) as $slug) {
            $this->get("/jelajah/{$slug}")->assertOk();
        }
    }

    public function test_secret_epilogue_has_a_route(): void
    {
        $this->get('/jelajah/sumpah-percuma')->assertOk()->assertSee('Sumpah Percuma');
    }
}