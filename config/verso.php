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

    'importer' => [
        // Disk and folder where uploaded WordPress export files are kept.
        'disk' => env('VERSO_IMPORT_DISK', 'local'),
        'directory' => env('VERSO_IMPORT_DIRECTORY', 'imports'),

        // Largest export file the admin page accepts, in kilobytes.
        'max_upload_kb' => (int) env('VERSO_IMPORT_MAX_UPLOAD_KB', 204800),

        // Disk and folder for downloaded images and attachments.
        'media_disk' => env('VERSO_IMPORT_MEDIA_DISK', 'public'),
        'media_directory' => env('VERSO_IMPORT_MEDIA_DIRECTORY', 'uploads'),

        // Download attachments and featured images from the old site.
        'download_attachments' => (bool) env('VERSO_IMPORT_DOWNLOAD_ATTACHMENTS', true),

        // Seconds to wait for one download, how many times to retry and the pause between tries (ms).
        'download_timeout' => (int) env('VERSO_IMPORT_DOWNLOAD_TIMEOUT', 30),
        'download_retries' => (int) env('VERSO_IMPORT_DOWNLOAD_RETRIES', 2),
        'download_retry_delay' => (int) env('VERSO_IMPORT_DOWNLOAD_RETRY_DELAY', 500),

        // Largest file to download, in bytes.
        'max_download_bytes' => (int) env('VERSO_IMPORT_MAX_DOWNLOAD_BYTES', 26214400),

        // WordPress post types that are never imported.
        'skip_post_types' => ['revision', 'nav_menu_item', 'custom_css', 'customize_changeset', 'oembed_cache', 'user_request', 'wp_block', 'wp_template', 'wp_template_part', 'wp_global_styles', 'wp_navigation', 'wp_font_family', 'wp_font_face'],

        // WordPress statuses that are never imported.
        'skip_statuses' => ['auto-draft', 'trash'],

        // Role given to imported authors and the length of their random password.
        'author_role' => env('VERSO_IMPORT_AUTHOR_ROLE', 'author'),
        'password_length' => (int) env('VERSO_IMPORT_PASSWORD_LENGTH', 32),

        // Email domain for imported authors that have no email address.
        'fallback_email_domain' => env('VERSO_IMPORT_FALLBACK_EMAIL_DOMAIN', 'imported.invalid'),

        // Text used for the %%sep%% and %sep% variables in Yoast and Rank Math titles.
        'seo_separator' => env('VERSO_IMPORT_SEO_SEPARATOR', '-'),

        // Also redirect "/2024/05/17/slug" and "/2024/05/slug" style URLs.
        'date_redirects' => (bool) env('VERSO_IMPORT_DATE_REDIRECTS', true),

        // Save progress to the import record every N items.
        'progress_every' => (int) env('VERSO_IMPORT_PROGRESS_EVERY', 25),

        // Most warnings kept in an import report.
        'report_message_limit' => (int) env('VERSO_IMPORT_REPORT_MESSAGE_LIMIT', 200),

        // Queue settings for the import job (timeout in seconds).
        'queue' => env('VERSO_IMPORT_QUEUE'),
        'job_timeout' => (int) env('VERSO_IMPORT_JOB_TIMEOUT', 3600),

        // How often the status page refreshes (ms) and how many past imports it lists.
        'poll_interval' => (int) env('VERSO_IMPORT_POLL_INTERVAL', 2000),
        'recent_limit' => (int) env('VERSO_IMPORT_RECENT_LIMIT', 10),
    ],

];
