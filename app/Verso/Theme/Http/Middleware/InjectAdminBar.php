<?php

namespace App\Verso\Theme\Http\Middleware;

use App\Verso\Theme\AdminBar\AdminBar;
use App\Verso\Theme\Support\HtmlResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// Adds the admin bar right after <body> on public HTML pages.
// It runs outside the page cache, so the bar is never stored in a cached page.
class InjectAdminBar
{
    protected const BODY_PATTERN = '/<body\b[^>]*>/i';

    public function __construct(protected AdminBar $bar) {}

    public function handle(Request $request, Closure $next): Response
    {
        /** @var Response $response */
        $response = $next($request);

        if (! $this->applies($request, $response)) {
            return $response;
        }

        $content = (string) $response->getContent();

        if (preg_match(self::BODY_PATTERN, $content, $match, PREG_OFFSET_CAPTURE) !== 1) {
            return $response;
        }

        $position = $match[0][1] + strlen($match[0][0]);
        $response->setContent(substr($content, 0, $position).$this->bar->render($request, $response).substr($content, $position));
        $response->headers->remove('Content-Length');

        return $response;
    }

    // Only HTML pages for users who may see the bar. Never redirects, JSON, Inertia visits or the admin.
    protected function applies(Request $request, Response $response): bool
    {
        return ! $response->isRedirection()
            && ! $request->expectsJson()
            && ! $request->headers->has('X-Inertia')
            && ! $request->is('admin', 'admin/*')
            && HtmlResponse::is($response)
            && $this->bar->shows($request->user());
    }
}
