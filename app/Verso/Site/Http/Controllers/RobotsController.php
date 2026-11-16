<?php

namespace App\Verso\Site\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Verso\Core\Settings\Settings;
use Illuminate\Http\Response;

// Serves /robots.txt from the seo.robots_txt setting, with a link to the sitemap.
class RobotsController extends Controller
{
    // Sent instead of the setting when the site asks search engines to stay away.
    public const BLOCK_ALL = "User-agent: *\nDisallow: /";

    public function __invoke(Settings $settings): Response
    {
        $rules = (bool) $settings->get('reading.discourage_search')
            ? self::BLOCK_ALL
            : trim((string) $settings->get('seo.robots_txt'));

        $body = $rules."\n\nSitemap: ".url('/sitemap.xml')."\n";

        return response(ltrim($body), 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }
}
