<?php

namespace Database\Seeders;

use App\Models\User;
use App\Verso\Media\Models\Media;
use Database\Seeders\Support\DemoImagePainter;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

// Seeds a few demo photos: small JPEG files painted with GD and stored on the media disk.
class MediaSeeder extends Seeder
{
    /**
     * File name (without .jpg) => alt text, caption and colors.
     *
     * @var array<string, array{alt: string, caption: string, palette: array{sky: string, horizon: string, sun: string, hills: list<string>}}>
     */
    public const IMAGES = [
        'porto-ribeira-at-dusk' => [
            'alt' => 'Colourful houses of the Ribeira district in Porto above the Douro river at dusk.',
            'caption' => 'The Ribeira from the Gaia side, just after sunset.',
            'palette' => ['sky' => '#2b2d5c', 'horizon' => '#f2a65a', 'sun' => '#ffd38a', 'hills' => ['#7a4b6b', '#4c3756', '#26203a']],
        ],
        'sourdough-loaf-on-a-board' => [
            'alt' => 'A round sourdough loaf with a dark, crackled crust cooling on a wooden board.',
            'caption' => 'Sunday bake: 75% hydration, 18 hours in the fridge.',
            'palette' => ['sky' => '#f6e7cf', 'horizon' => '#e0b77d', 'sun' => '#fff4e0', 'hills' => ['#b5793f', '#8a5528', '#5b3618']],
        ],
        'coffee-and-pastel-de-nata' => [
            'alt' => 'A short black coffee and a pastel de nata on a marble counter in a Lisbon cafe.',
            'caption' => 'Breakfast in Principe Real.',
            'palette' => ['sky' => '#e9e4dc', 'horizon' => '#c9b8a2', 'sun' => '#f1c27d', 'hills' => ['#8c6a4f', '#5e4332', '#2f211a']],
        ],
        'balcony-cherry-tomatoes' => [
            'alt' => 'Ripe cherry tomatoes hanging from a plant on a sunny city balcony.',
            'caption' => 'The first red tomatoes of August.',
            'palette' => ['sky' => '#9ed0f0', 'horizon' => '#e8f4d9', 'sun' => '#ff6b4a', 'hills' => ['#7fb04f', '#4f8a34', '#2e5e22']],
        ],
        'pyrenees-beech-forest-after-rain' => [
            'alt' => 'A misty path through a beech forest in the Pyrenees after the rain.',
            'caption' => 'Six hours of rain and not a single other hiker.',
            'palette' => ['sky' => '#8c9aa3', 'horizon' => '#d3dbd8', 'sun' => '#eef1ee', 'hills' => ['#6e8a6a', '#4a6b4f', '#2c4636']],
        ],
        'paella-pan-for-twelve' => [
            'alt' => 'A wide paella pan with saffron rice, green beans and lemon wedges on a garden table.',
            'caption' => 'Paella for twelve, the Valencian way.',
            'palette' => ['sky' => '#fbe3a1', 'horizon' => '#f4b942', 'sun' => '#fff7d6', 'hills' => ['#d98a2b', '#a85d1c', '#6d3b12']],
        ],
    ];

    public function run(): void
    {
        $disk = (string) config('verso.media.disk');
        $width = (int) config('verso.demo.image_width');
        $height = (int) config('verso.demo.image_height');
        $painter = new DemoImagePainter($width, $height, (int) config('verso.demo.image_quality'));
        $uploader = User::query()->where('role', 'admin')->value('id');
        $seed = 0;

        foreach (self::IMAGES as $name => $image) {
            $path = self::path($name);
            $bytes = $painter->paint($image['palette'], ++$seed);

            // Writing to the same path again keeps the disk clean after migrate:fresh --seed.
            Storage::disk($disk)->put($path, $bytes);

            $media = new Media([
                'disk' => $disk,
                'path' => $path,
                'filename' => $name.'.jpg',
                'mime_type' => 'image/jpeg',
                'size' => strlen($bytes),
                'width' => $width,
                'height' => $height,
                'alt' => $image['alt'],
                'caption' => $image['caption'],
                'meta' => [],
            ]);
            $media->uploaded_by = is_numeric($uploader) ? (int) $uploader : null;
            $media->save();
        }
    }

    // Path of a demo image on the media disk, like "demo/paella-pan-for-twelve.jpg".
    public static function path(string $name): string
    {
        return trim((string) config('verso.demo.media_folder'), '/').'/'.$name.'.jpg';
    }
}
