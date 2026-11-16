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

    'themes' => [
        // Folder (from the project root) that holds the themes.
        'path' => env('VERSO_THEMES_PATH', 'themes'),

        // Theme used when the active one is missing. Its views are the fallback for every theme.
        'fallback' => env('VERSO_FALLBACK_THEME', 'default'),

        // Content type listed on the home page and in the RSS feed.
        'home_content_type' => env('VERSO_HOME_CONTENT_TYPE', 'post'),

        // Most entries listed in the RSS feed.
        'feed_items' => (int) env('VERSO_FEED_ITEMS', 20),

        // Most pages listed in the site navigation of the default theme.
        'nav_pages' => (int) env('VERSO_NAV_PAGES', 6),

        // Shortest and longest search text accepted on /search.
        'search_min_length' => (int) env('VERSO_SEARCH_MIN_LENGTH', 2),
        'search_max_length' => (int) env('VERSO_SEARCH_MAX_LENGTH', 100),
    ],

    'page_cache' => [
        // Turn the full page cache for guests on or off.
        'enabled' => (bool) env('VERSO_PAGE_CACHE', true),

        // Cache store for pages. Null uses the default store. "file" is a good choice.
        'store' => env('VERSO_PAGE_CACHE_STORE'),

        // Seconds to keep a cached page.
        'ttl' => (int) env('VERSO_PAGE_CACHE_TTL', 3600),

        // Prefix for every page cache key.
        'prefix' => env('VERSO_PAGE_CACHE_PREFIX', 'verso.page'),

        // Query parameters that can be part of a cached URL. Other parameters skip the cache.
        'allowed_query' => ['page'],
    ],

    'export' => [
        // Default folder for "php artisan verso:export".
        'path' => env('VERSO_EXPORT_PATH', 'storage/app/static'),
    ],

];
