<?php

namespace App\Verso\Site\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Verso\Site\Sitemap\SitemapBuilder;
use App\Verso\Site\Sitemap\SitemapCache;
use Illuminate\Http\Response;

// Serves /sitemap.xml and the sitemap file of each content type, from the cache.
class SitemapController extends Controller
{
    public const CONTENT_TYPE = 'application/xml; charset=UTF-8';

    public function __construct(
        protected SitemapBuilder $builder,
        protected SitemapCache $cache,
    ) {}

    public function index(): Response
    {
        $xml = (string) $this->cache->remember('index', fn (): string => $this->builder->index());

        return $this->xml($xml);
    }

    public function show(string $sitemap): Response
    {
        [$type, $page] = $this->builder->parseFileName($sitemap);

        $xml = $this->cache->remember("type.{$type}.{$page}", fn (): ?string => $this->builder->forType($type, $page));

        abort_if($xml === null, 404);

        return $this->xml($xml);
    }

    protected function xml(string $xml): Response
    {
        return response($xml, 200, ['Content-Type' => self::CONTENT_TYPE]);
    }
}
