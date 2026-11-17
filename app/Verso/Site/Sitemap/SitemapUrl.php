<?php

namespace App\Verso\Site\Sitemap;

// One <url> row of a sitemap file. $lastModified is an ISO 8601 date or null.
final readonly class SitemapUrl
{
    public function __construct(
        public string $location,
        public ?string $lastModified = null,
    ) {}
}
