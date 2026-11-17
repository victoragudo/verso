<?php

namespace App\Verso\Theme;

use InvalidArgumentException;
use JsonException;

// One installed theme, read from themes/<slug>/theme.json.
final readonly class Theme
{
    /**
     * @param  array<string, mixed>  $settings
     */
    public function __construct(
        public string $slug,
        public string $name,
        public string $path,
        public string $version = '1.0.0',
        public string $description = '',
        public string $author = '',
        public array $settings = [],
    ) {}

    // Build a theme from its folder. Throws when theme.json is missing or broken.
    public static function fromDirectory(string $path): self
    {
        return self::fromManifest($path, self::readManifest($path));
    }

    /**
     * The decoded theme.json of a folder. Throws when it is missing or broken.
     *
     * @return array<mixed>
     */
    public static function readManifest(string $path): array
    {
        $file = $path.'/theme.json';

        if (! is_file($file)) {
            throw new InvalidArgumentException("The theme in [{$path}] has no theme.json file.");
        }

        try {
            $manifest = json_decode((string) file_get_contents($file), true, 32, JSON_THROW_ON_ERROR);
        } catch (JsonException $exception) {
            throw new InvalidArgumentException("The theme.json in [{$path}] is not valid JSON.", previous: $exception);
        }

        if (! is_array($manifest)) {
            throw new InvalidArgumentException("The theme.json in [{$path}] must be an object.");
        }

        return $manifest;
    }

    /**
     * Build a theme from its folder and decoded theme.json.
     *
     * @param  array<mixed>  $manifest
     */
    public static function fromManifest(string $path, array $manifest): self
    {
        $slug = basename($path);

        return new self(
            slug: $slug,
            name: self::text($manifest, 'name') ?: $slug,
            path: $path,
            version: self::text($manifest, 'version') ?: '1.0.0',
            description: self::text($manifest, 'description'),
            author: self::text($manifest, 'author'),
            settings: is_array($manifest['settings'] ?? null) ? $manifest['settings'] : [],
        );
    }

    public function viewsPath(): string
    {
        return $this->path.'/views';
    }

    // Full path of a file inside the theme, like "assets/theme.css".
    public function filePath(string $file): string
    {
        return $this->path.'/'.ltrim($file, '/');
    }

    public function hasFile(string $file): bool
    {
        return is_file($this->filePath($file));
    }

    /**
     * @return array{slug: string, name: string, version: string, description: string, author: string}
     */
    public function toArray(): array
    {
        return [
            'slug' => $this->slug,
            'name' => $this->name,
            'version' => $this->version,
            'description' => $this->description,
            'author' => $this->author,
        ];
    }

    /** @param array<mixed> $manifest */
    private static function text(array $manifest, string $key): string
    {
        $value = $manifest[$key] ?? '';

        return is_string($value) ? trim($value) : '';
    }
}
