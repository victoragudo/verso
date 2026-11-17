<?php

namespace Database\Seeders\Support;

use GdImage;
use RuntimeException;

// Paints simple landscape pictures with GD and returns them as JPEG bytes.
class DemoImagePainter
{
    // Layers of hills drawn in front of the sky.
    protected const HILL_LAYERS = 3;

    public function __construct(
        protected int $width,
        protected int $height,
        protected int $quality,
    ) {}

    /**
     * A sky gradient, a sun and soft hills. The same palette and seed always give the same picture.
     *
     * @param  array{sky: string, horizon: string, sun: string, hills: list<string>}  $palette  hex colors like "#f4a261"
     */
    public function paint(array $palette, int $seed): string
    {
        $image = imagecreatetruecolor(max(1, $this->width), max(1, $this->height));

        if ($image === false) {
            throw new RuntimeException('GD could not create the demo image.');
        }

        $this->sky($image, $this->rgb($palette['sky']), $this->rgb($palette['horizon']));
        $this->sun($image, $this->rgb($palette['sun']), $seed);

        foreach (array_slice($palette['hills'], 0, self::HILL_LAYERS) as $layer => $color) {
            $this->hill($image, $this->rgb($color), $layer, $seed);
        }

        ob_start();
        imagejpeg($image, null, $this->quality);

        return (string) ob_get_clean();
    }

    /**
     * A vertical gradient from the top color to the horizon color.
     *
     * @param  array{int, int, int}  $top
     * @param  array{int, int, int}  $bottom
     */
    protected function sky(GdImage $image, array $top, array $bottom): void
    {
        for ($y = 0; $y < $this->height; $y++) {
            $ratio = $y / max(1, $this->height - 1);
            $color = $this->color($image, [
                (int) round($top[0] + ($bottom[0] - $top[0]) * $ratio),
                (int) round($top[1] + ($bottom[1] - $top[1]) * $ratio),
                (int) round($top[2] + ($bottom[2] - $top[2]) * $ratio),
            ]);
            imageline($image, 0, $y, $this->width - 1, $y, $color);
        }
    }

    /** @param array{int, int, int} $rgb */
    protected function sun(GdImage $image, array $rgb, int $seed): void
    {
        $size = (int) ($this->height * 0.22);
        $x = (int) ($this->width * (0.2 + ($seed % 7) / 10));
        $y = (int) ($this->height * 0.32);

        imagefilledellipse($image, $x, $y, $size, $size, $this->color($image, $rgb));
    }

    // One wavy hill. Later layers sit lower, so they look closer.
    /** @param array{int, int, int} $rgb */
    protected function hill(GdImage $image, array $rgb, int $layer, int $seed): void
    {
        $base = $this->height * (0.55 + $layer * 0.13);
        $wave = $this->height * (0.08 - $layer * 0.015);
        $phase = $seed * 1.7 + $layer * 2.3;
        $points = [0, $this->height];

        for ($x = 0; $x <= $this->width; $x += 16) {
            $points[] = $x;
            $points[] = (int) ($base + sin($x / $this->width * M_PI * (2 + $layer) + $phase) * $wave);
        }

        $points[] = $this->width;
        $points[] = $this->height;

        imagefilledpolygon($image, $points, $this->color($image, $rgb));
    }

    // Allocates a color, keeping each channel between 0 and 255.
    /** @param array{int, int, int} $rgb */
    protected function color(GdImage $image, array $rgb): int
    {
        return (int) imagecolorallocate(
            $image,
            max(0, min(255, $rgb[0])),
            max(0, min(255, $rgb[1])),
            max(0, min(255, $rgb[2])),
        );
    }

    /** @return array{int, int, int} */
    protected function rgb(string $hex): array
    {
        $hex = ltrim($hex, '#');

        return [(int) hexdec(substr($hex, 0, 2)), (int) hexdec(substr($hex, 2, 2)), (int) hexdec(substr($hex, 4, 2))];
    }
}
