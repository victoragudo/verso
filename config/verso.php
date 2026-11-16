<?php

return [

    // Verso version, used by plugins to check compatibility.
    'version' => '0.1.0',

    'editor' => [
        // URL schemes allowed in links, images, videos and buttons. Relative URLs are always allowed.
        'allowed_url_schemes' => ['http', 'https', 'mailto', 'tel'],

        // Capability a user needs to save raw HTML blocks.
        'html_capability' => env('VERSO_EDITOR_HTML_CAPABILITY', 'manage_settings'),

        // Most blocks one entry can hold, counting nested blocks.
        'max_blocks' => (int) env('VERSO_EDITOR_MAX_BLOCKS', 2000),

        // How deep blocks can be nested (columns inside an entry count as one level).
        'max_depth' => (int) env('VERSO_EDITOR_MAX_DEPTH', 4),

        // Privacy friendly players used by the embed block.
        'embed' => [
            'youtube_url' => env('VERSO_EMBED_YOUTUBE_URL', 'https://www.youtube-nocookie.com/embed/'),
            'vimeo_url' => env('VERSO_EMBED_VIMEO_URL', 'https://player.vimeo.com/video/'),
        ],
    ],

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

];
