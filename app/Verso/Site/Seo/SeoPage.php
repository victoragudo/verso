<?php

namespace App\Verso\Site\Seo;

// Everything the <head> needs for one page: title, meta tags and schema.org data.
final readonly class SeoPage
{
    /**
     * @param  array<string, string>  $openGraph  property => content
     * @param  array<string, string>  $twitter  name => content
     * @param  list<array<string, mixed>>  $schema  schema.org nodes
     */
    public function __construct(
        public string $title,
        public ?string $description,
        public ?string $canonical,
        public ?string $robots,
        public array $openGraph,
        public array $twitter,
        public array $schema,
    ) {}

    // The schema.org graph as safe JSON for a <script type="application/ld+json"> tag.
    public function jsonLd(): string
    {
        return (string) json_encode(
            ['@context' => 'https://schema.org', '@graph' => $this->schema],
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_PRETTY_PRINT,
        );
    }
}
