<?php

namespace App\Verso\Site\Sitemap;

use App\Verso\Content\ContentType;
use App\Verso\Content\ContentTypeRegistry;
use App\Verso\Content\Models\Entry;
use App\Verso\Core\Support\SiteTime;
use App\Verso\Site\Seo\EntrySeo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use XMLWriter;

// Builds the sitemap index and one sitemap per content type (split in pages when big).
class SitemapBuilder
{
    public const XMLNS = 'http://www.sitemaps.org/schemas/sitemap/0.9';

    public function __construct(
        protected ContentTypeRegistry $types,
        protected SiteTime $time,
        protected int $maxUrls,
        /** @var list<string> */
        protected array $excludedTypes = [],
    ) {}

    // The /sitemap.xml file: a list of the sitemap files of every type with public entries.
    public function index(): string
    {
        $xml = $this->startDocument('sitemapindex');

        foreach ($this->types() as $type) {
            $query = $this->entries($type);
            $count = (clone $query)->count();

            if ($count === 0) {
                continue;
            }

            $lastModified = (clone $query)->max('updated_at');
            $pages = (int) ceil($count / $this->maxUrls());

            for ($page = 1; $page <= $pages; $page++) {
                $xml->startElement('sitemap');
                $xml->writeElement('loc', url('/'.$this->fileName($type->name, $page)));
                if ($lastModified !== null) {
                    $xml->writeElement('lastmod', (string) $this->time->iso(Carbon::parse($lastModified)));
                }
                $xml->endElement();
            }
        }

        return $this->endDocument($xml);
    }

    // One sitemap file, or null when the type or page does not exist.
    public function forType(string $typeName, int $page = 1): ?string
    {
        $type = $this->types()[$typeName] ?? null;

        if ($type === null || $page < 1) {
            return null;
        }

        $entries = $this->entries($type)
            ->with('parent')
            ->orderBy('id')
            ->forPage($page, $this->maxUrls())
            ->get();

        if ($entries->isEmpty() && $page > 1) {
            return null;
        }

        $xml = $this->startDocument('urlset');

        foreach ($entries as $entry) {
            $xml->startElement('url');
            $xml->writeElement('loc', $entry->url());
            if ($entry->updated_at !== null) {
                $xml->writeElement('lastmod', (string) $this->time->iso($entry->updated_at));
            }
            $xml->endElement();
        }

        return $this->endDocument($xml);
    }

    /**
     * Split a file name like "post" or "post-2" into a type and a page number.
     *
     * @return array{0: string, 1: int}
     */
    public function parseFileName(string $name): array
    {
        if (isset($this->types()[$name])) {
            return [$name, 1];
        }

        if (preg_match('/^(.+)-(\d+)$/', $name, $matches) === 1) {
            return [$matches[1], (int) $matches[2]];
        }

        return [$name, 1];
    }

    // The public file name, like "sitemap-post.xml" or "sitemap-post-2.xml".
    public function fileName(string $type, int $page = 1): string
    {
        return 'sitemap-'.$type.($page > 1 ? '-'.$page : '').'.xml';
    }

    /**
     * Content types that appear in the sitemap, by name.
     *
     * @return array<string, ContentType>
     */
    public function types(): array
    {
        $types = [];

        foreach ($this->types->all() as $type) {
            if (! in_array($type->name, $this->excludedTypes, true)) {
                $types[$type->name] = $type;
            }
        }

        return $types;
    }

    // Published entries of a type, without those hidden from search engines.
    /** @return Builder<Entry> */
    protected function entries(ContentType $type): Builder
    {
        $noindex = 'meta->'.EntrySeo::META_KEY.'->noindex';

        return Entry::query()
            ->ofType($type->name)
            ->published()
            ->where(fn (Builder $query) => $query->whereNull($noindex)->orWhere($noindex, false));
    }

    protected function maxUrls(): int
    {
        return max($this->maxUrls, 1);
    }

    protected function startDocument(string $root): XMLWriter
    {
        $xml = new XMLWriter;
        $xml->openMemory();
        $xml->setIndent(true);
        $xml->startDocument('1.0', 'UTF-8');
        $xml->startElement($root);
        $xml->writeAttribute('xmlns', self::XMLNS);

        return $xml;
    }

    protected function endDocument(XMLWriter $xml): string
    {
        $xml->endElement();
        $xml->endDocument();

        return $xml->outputMemory();
    }
}
