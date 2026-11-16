<?php

return [

    // Verso version, used by plugins to check compatibility.
    'version' => '0.1.0',

    'users' => [
        // Role given to new users. The first registered user is always an admin.
        'default_role' => env('VERSO_DEFAULT_ROLE', 'subscriber'),
    ],

    'admin' => [
        // URL prefix for the admin area.
        'prefix' => env('VERSO_ADMIN_PREFIX', 'admin'),

        // Rows per page in admin lists.
        'per_page' => (int) env('VERSO_ADMIN_PER_PAGE', 20),
    ],

    'settings' => [
        // Cache key that holds all settings.
        'cache_key' => env('VERSO_SETTINGS_CACHE_KEY', 'verso.settings'),

        // Seconds to keep settings in the cache. Null keeps them forever.
        'cache_ttl' => env('VERSO_SETTINGS_CACHE_TTL') !== null ? (int) env('VERSO_SETTINGS_CACHE_TTL') : null,

        // Values used when a setting is not stored yet.
        'defaults' => [
            'site.name' => env('APP_NAME', 'Verso'),
            'site.tagline' => 'Just another Verso site',
            'site.url' => env('APP_URL', 'http://localhost'),
            'site.locale' => env('APP_LOCALE', 'en'),
            'site.timezone' => env('APP_TIMEZONE', 'UTC'),
            'reading.posts_per_page' => 10,
            'reading.front_page' => null,
            'content.revisions_limit' => (int) env('VERSO_REVISIONS_LIMIT', 25),
            'theme.active' => 'default',
            'plugins.enabled' => [],
            'reading.discourage_search' => false,
            'seo.robots_txt' => "User-agent: *\nDisallow: /admin\n",
        ],
    ],

    'content' => [
        // Longest slug allowed for entries and terms.
        'slug_max_length' => (int) env('VERSO_SLUG_MAX_LENGTH', 190),

        // Longest excerpt allowed, in characters.
        'excerpt_max_length' => (int) env('VERSO_EXCERPT_MAX_LENGTH', 1000),

        // Top level page slugs that would clash with public routes.
        'reserved_slugs' => ['admin', 'blog', 'category', 'tag', 'search', 'feed', 'sitemap.xml', 'robots.txt', 'img', 'login', 'register', 'settings', 'dashboard'],

        // How often (cron expression) scheduled entries are checked.
        'publish_schedule' => env('VERSO_PUBLISH_SCHEDULE', '* * * * *'),
    ],

    'redirects' => [
        // Status code used when none is given.
        'default_status' => (int) env('VERSO_REDIRECT_STATUS', 301),
    ],

    'site' => [
        // Lists the admin settings page offers. Free values are not allowed.
        'locales' => ['en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'pl', 'ca', 'ja', 'zh'],

        // Highest number of posts per page a user can pick.
        'max_posts_per_page' => (int) env('VERSO_MAX_POSTS_PER_PAGE', 100),

        // Highest number of revisions to keep per entry.
        'max_revisions_limit' => (int) env('VERSO_MAX_REVISIONS_LIMIT', 500),

        // Longest robots.txt allowed, in characters.
        'robots_txt_max_length' => (int) env('VERSO_ROBOTS_TXT_MAX_LENGTH', 5000),
    ],

    'seo' => [
        // Text between the entry title and the site name in <title>.
        'title_separator' => env('VERSO_SEO_TITLE_SEPARATOR', ' | '),

        // Longest SEO title and description allowed, in characters.
        'title_max_length' => (int) env('VERSO_SEO_TITLE_MAX_LENGTH', 120),
        'description_max_length' => (int) env('VERSO_SEO_DESCRIPTION_MAX_LENGTH', 320),

        // Content types shown as an Article in schema.org data. Others are a WebPage.
        'article_types' => ['post'],

        // Search page path and query parameter, used by the WebSite SearchAction.
        'search_path' => env('VERSO_SEARCH_PATH', '/search'),
        'search_param' => env('VERSO_SEARCH_PARAM', 'q'),

        // Twitter handle of the site, like "@versocms". Empty means none.
        'twitter_site' => env('VERSO_TWITTER_SITE', ''),
    ],

    'sitemap' => [
        // Seconds to keep a generated sitemap in the cache.
        'cache_ttl' => (int) env('VERSO_SITEMAP_CACHE_TTL', 86400),

        // Prefix of the sitemap cache keys.
        'cache_prefix' => env('VERSO_SITEMAP_CACHE_PREFIX', 'verso.sitemap'),

        // Most URLs in one sitemap file. Bigger types are split in pages.
        'max_urls' => (int) env('VERSO_SITEMAP_MAX_URLS', 5000),

        // Content types left out of the sitemap.
        'exclude_types' => [],
    ],

    'menus' => [
        // Places in a theme where a menu can be shown.
        'locations' => [
            'primary' => 'Primary menu',
            'footer' => 'Footer menu',
        ],

        // Deepest nesting allowed in a menu (1 means no sub items).
        'max_depth' => (int) env('VERSO_MENU_MAX_DEPTH', 3),

        // Most entries and terms offered in the menu builder lists.
        'picker_limit' => (int) env('VERSO_MENU_PICKER_LIMIT', 50),
    ],

];
