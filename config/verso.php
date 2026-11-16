<?php

return [

    // Verso version, used by plugins to check compatibility.
    'version' => '0.1.0',

    'users' => [
        // Role given to new users. The first registered user is always an admin.
        'default_role' => env('VERSO_DEFAULT_ROLE', 'subscriber'),

        // Hours an invitation link stays valid.
        'invitation_expires_hours' => (int) env('VERSO_INVITATION_EXPIRES_HOURS', 72),

        // Columns (table => column) that point to a user. They move to another user when a user is deleted.
        'reassign_columns' => [
            'entries' => 'author_id',
            'revisions' => 'user_id',
            'media' => 'uploaded_by',
        ],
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
            'comments.enabled' => (bool) env('VERSO_COMMENTS_ENABLED', true),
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

    'comments' => [
        // Comments a visitor can send per window (see throttle_minutes).
        'throttle_attempts' => (int) env('VERSO_COMMENTS_THROTTLE_ATTEMPTS', 5),

        // Length of the throttle window, in minutes.
        'throttle_minutes' => (int) env('VERSO_COMMENTS_THROTTLE_MINUTES', 1),

        // A form sent faster than this (in seconds) is treated as a bot.
        'min_seconds' => (int) env('VERSO_COMMENTS_MIN_SECONDS', 3),

        // A form older than this (in seconds) must be loaded again.
        'max_seconds' => (int) env('VERSO_COMMENTS_MAX_SECONDS', 86400),

        // Hidden field that only bots fill in.
        'honeypot_field' => env('VERSO_COMMENTS_HONEYPOT_FIELD', 'website_address'),

        // A comment with this many links or more goes straight to spam.
        'spam_links' => (int) env('VERSO_COMMENTS_SPAM_LINKS', 3),

        // Longest comment allowed, in characters.
        'max_length' => (int) env('VERSO_COMMENTS_MAX_LENGTH', 5000),

        // Deepest reply level. Deeper replies are attached to the last allowed level.
        'max_depth' => (int) env('VERSO_COMMENTS_MAX_DEPTH', 5),

        // Value used when an entry has no comments_open meta.
        'open_by_default' => (bool) env('VERSO_COMMENTS_OPEN_BY_DEFAULT', true),
    ],

    'redirects' => [
        // Status code used when none is given.
        'default_status' => (int) env('VERSO_REDIRECT_STATUS', 301),
    ],

];
