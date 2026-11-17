<?php

namespace App\Verso\Site\Seo;

use App\Verso\Content\Models\Entry;

// The SEO fields of one entry, read from entries.meta.seo and cleaned.
final readonly class EntrySeo
{
    public const META_KEY = 'seo';

    public function __construct(
        public ?string $title = null,
        public ?string $description = null,
        public ?string $canonical = null,
        public bool $noindex = false,
        public ?string $ogImage = null,
        public bool $sitemapExclude = false,
    ) {}

    public static function fromEntry(Entry $entry): self
    {
        $seo = $entry->meta[self::META_KEY] ?? [];

        return self::fromArray(is_array($seo) ? $seo : []);
    }

    /**
     * Build from raw form or JSON data. Bad values become empty.
     *
     * @param  array<array-key, mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        return new self(
            title: self::text($data['title'] ?? null, (int) config('verso.seo.title_max_length')),
            description: self::text($data['description'] ?? null, (int) config('verso.seo.description_max_length')),
            canonical: self::link($data['canonical'] ?? null),
            noindex: filter_var($data['noindex'] ?? false, FILTER_VALIDATE_BOOLEAN),
            ogImage: self::link($data['og_image'] ?? null),
            sitemapExclude: filter_var($data['sitemap_exclude'] ?? false, FILTER_VALIDATE_BOOLEAN),
        );
    }

    /**
     * The shape stored in entries.meta.seo.
     *
     * @return array{title: string|null, description: string|null, canonical: string|null, noindex: bool, og_image: string|null, sitemap_exclude: bool}
     */
    public function toArray(): array
    {
        return [
            'title' => $this->title,
            'description' => $this->description,
            'canonical' => $this->canonical,
            'noindex' => $this->noindex,
            'og_image' => $this->ogImage,
            'sitemap_exclude' => $this->sitemapExclude,
        ];
    }

    // Plain text on one line, cut to the max length.
    protected static function text(mixed $value, int $maxLength): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $value = trim((string) preg_replace('/\s+/u', ' ', strip_tags($value)));

        return $value === '' ? null : mb_substr($value, 0, max($maxLength, 1));
    }

    // Only http(s) URLs and local paths are kept, so "javascript:" links never reach a page.
    protected static function link(mixed $value): ?string
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        $value = trim($value);

        if (str_starts_with($value, '/') && ! str_starts_with($value, '//')) {
            return $value;
        }

        if (preg_match('#^https?://[^\s]+$#i', $value) === 1 && filter_var($value, FILTER_VALIDATE_URL) !== false) {
            return $value;
        }

        return null;
    }
}
