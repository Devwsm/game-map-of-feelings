<?php

namespace App\Support;

// Penyimpanan JSON sederhana dengan kunci file, pengganti database.
class Store
{
    public static function read(string $name): array
    {
        $file = storage_path("app/$name.json");

        return is_file($file) ? (json_decode(file_get_contents($file), true) ?: []) : [];
    }

    public static function update(string $name, callable $change): array
    {
        $handle = fopen(storage_path("app/$name.json"), 'c+');
        flock($handle, LOCK_EX);
        $data = $change(json_decode(stream_get_contents($handle), true) ?: []);
        ftruncate($handle, 0);
        rewind($handle);
        fwrite($handle, json_encode($data, JSON_UNESCAPED_UNICODE));
        flock($handle, LOCK_UN);
        fclose($handle);

        return $data;
    }

    // Statistik harian: hanya angka, tanpa IP atau data pribadi.
    public static function track(string $event, string $key): void
    {
        $visitor = substr(hash('sha256', session()->getId() . config('app.key')), 0, 12);
        $device = preg_match('/Mobi|Android|iPhone|iPad/i', (string) request()->userAgent()) ? 'hp' : 'desktop';
        $now = now('Asia/Jakarta');

        self::update('statistik', function (array $days) use ($event, $key, $visitor, $device, $now) {
            $day = $days[$now->toDateString()] ?? ['events' => [], 'visitors' => [], 'hours' => []];
            $day['events']["$event:$key"] = ($day['events']["$event:$key"] ?? 0) + 1;
            if ($event === 'view') {
                $day['visitors'][$visitor] = $device;
                $day['hours'][$now->hour] = ($day['hours'][$now->hour] ?? 0) + 1;
            }
            $days[$now->toDateString()] = $day;
            ksort($days);

            return array_slice($days, -90, null, true);
        });
    }
}