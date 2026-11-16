<?php

namespace App\Verso\Theme\Cache;

use Illuminate\Contracts\Cache\Repository as Cache;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// Full page cache for guests. Flushing bumps a version number, so old pages are never read again.
class PageCache
{
    // Response header that tells if a page came from the cache.
    public const HEADER = 'X-Verso-Cache';

    /**
     * @param  list<string>  $allowedQuery
     */
    public function __construct(
        protected Cache $cache,
        protected bool $enabled = true,
        protected int $ttl = 3600,
        protected string $prefix = 'verso.page',
        protected array $allowedQuery = ['page'],
    ) {}

    public function enabled(): bool
    {
        return $this->enabled && $this->ttl > 0;
    }

    // True when this request may be served from (or saved to) the cache.
    public function accepts(Request $request): bool
    {
        if (! $this->enabled() || ! $request->isMethodCacheable() || $request->user() !== null) {
            return false;
        }

        if ($this->hasFlashData($request)) {
            return false;
        }

        return array_diff(array_keys($request->query()), $this->allowedQuery) === [];
    }

    // Only plain successful pages are saved.
    public function shouldStore(Response $response): bool
    {
        return $response->getStatusCode() === 200
            && $response->getContent() !== false
            && ! str_contains((string) $response->headers->get('Cache-Control'), 'no-store');
    }

    public function get(Request $request): ?Response
    {
        $stored = $this->cache->get($this->key($request));

        if (! is_array($stored) || ! is_string($stored['content'] ?? null)) {
            return null;
        }

        $contentType = is_string($stored['type'] ?? null) ? $stored['type'] : 'text/html; charset=UTF-8';

        return new Response($stored['content'], 200, ['Content-Type' => $contentType]);
    }

    public function put(Request $request, Response $response): void
    {
        $this->cache->put($this->key($request), [
            'content' => (string) $response->getContent(),
            'type' => (string) $response->headers->get('Content-Type', 'text/html; charset=UTF-8'),
        ], $this->ttl);
    }

    // Drop every cached page at once.
    public function flush(): void
    {
        $this->cache->forever($this->versionKey(), $this->version() + 1);
    }

    // The cache key for a request: host, path and the allowed query values.
    public function key(Request $request): string
    {
        $query = array_intersect_key($request->query(), array_flip($this->allowedQuery));
        ksort($query);

        $url = $request->getSchemeAndHttpHost().'/'.trim($request->path(), '/').'?'.http_build_query($query);

        return $this->prefix.':'.$this->version().':'.sha1($url);
    }

    // A page shown right after a form post can hold a notice or errors for one visitor only.
    public function hasFlashData(Request $request): bool
    {
        return $request->hasSession() && $request->session()->get('_flash.old', []) !== [];
    }

    public function version(): int
    {
        $version = $this->cache->get($this->versionKey());

        return is_numeric($version) ? (int) $version : 1;
    }

    protected function versionKey(): string
    {
        return $this->prefix.':version';
    }
}
