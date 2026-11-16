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

    'plugins' => [
        // Folders scanned for plugins. Each plugin is a sub folder with a manifest file.
        'paths' => array_values(array_filter(explode(',', (string) env('VERSO_PLUGINS_PATHS', base_path('plugins'))))),

        // Name of the manifest file inside each plugin folder.
        'manifest' => env('VERSO_PLUGINS_MANIFEST', 'verso.json'),
    ],

    'api' => [
        // Turn the public JSON API on or off.
        'enabled' => (bool) env('VERSO_API_ENABLED', true),

        // URL prefix of the public JSON API.
        'prefix' => env('VERSO_API_PREFIX', 'api/v1'),

        // Requests per minute allowed for one client (by IP address).
        'rate_limit' => (int) env('VERSO_API_RATE_LIMIT', 60),

        // Items per page when the client does not ask for a number.
        'per_page' => (int) env('VERSO_API_PER_PAGE', 10),

        // Most items per page a client can ask for.
        'max_per_page' => (int) env('VERSO_API_MAX_PER_PAGE', 100),
    ],

    'install' => [
        // File written when the site is installed. Its presence locks the installer.
        'lock_file' => env('VERSO_INSTALL_LOCK_FILE', storage_path('app/verso-installed.lock')),

        // Lowest PHP version Verso runs on.
        'php_version' => env('VERSO_INSTALL_PHP_VERSION', '8.4.0'),

        // PHP extensions Verso needs.
        'extensions' => ['pdo', 'mbstring', 'openssl', 'tokenizer', 'xml', 'ctype', 'json', 'fileinfo'],

        // Folders the web server must be able to write to.
        'writable' => [storage_path(), base_path('bootstrap/cache')],
    ],

    'generators' => [
        // Folder where verso:make-theme writes new themes.
        'themes_path' => env('VERSO_THEMES_PATH', base_path('themes')),

        // Folder and namespace where verso:make-block writes blocks that do not belong to a plugin.
        'blocks_path' => app_path('Blocks'),
        'blocks_namespace' => 'App\\Blocks',
    ],

];
