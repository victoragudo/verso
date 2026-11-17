# Verso

Verso is a free and open source content management system built on Laravel 13. It is a fast, modern and safe alternative to WordPress, released under the MIT license. There is no paid edition and no locked feature.

## Features

- **Block editor.** A Tiptap based editor with paragraphs, headings, lists, quotes, code, images, galleries, embeds, columns, buttons, tables, video and raw HTML (admins only). A slash menu, drag to reorder and keyboard shortcuts. Content is stored as JSON blocks and rendered to sanitized HTML.
- **Posts, pages and custom types.** Content types and taxonomies are defined in code. Pages can be nested. Drafts, scheduled posts, trash and revisions are built in.
- **Media library.** Uploads with type and size checks, alt text and captions, a picker inside the editor, and a usage check before a file is deleted. Images are resized on the fly with Glide (WebP and AVIF) and served with a responsive `srcset`.
- **Themes.** Blade themes in `themes/<slug>`. The default theme is plain CSS, has no JavaScript, supports dark mode and is built for accessibility.
- **Fast by default.** A full page cache for guests that is cleared when content, terms, menus, approved comments or settings change. Static export with `php artisan verso:export`.
- **SEO.** Per entry title, description, canonical URL, noindex and share image. Open Graph, Twitter cards, schema.org JSON-LD, XML sitemaps and an editable robots.txt.
- **Menus and redirects.** A menu builder with theme locations, and 301/302 redirects that never chain.
- **Users and roles.** Admin, editor, author, contributor and subscriber roles. Invitations by email. The last admin can never be removed.
- **Comments.** Threaded comments with moderation, a honeypot, a time trap, link spam scoring and rate limiting.
- **Plugins.** Typed plugins with a `verso.json` manifest, declared permissions, typed filters, custom blocks, content types and admin pages. An example plugin lives in `plugins/reading-time`.
- **Read-only REST API** under `/api/v1` for entries, terms and media.
- **WordPress importer.** Imports a WXR export (posts, pages, terms, authors, media, comments, Yoast and Rank Math SEO) and creates redirects from the old URLs. It can run again without making copies.
- **Installer.** A web installer at `/install` and an `php artisan verso:install` command.

## Requirements

- PHP 8.4 or newer (the HTML sanitizer uses the PHP 8.4 HTML5 parser) with the `gd` or `imagick`, `pdo`, `mbstring`, `xml` and `fileinfo` extensions.
- Composer 2.
- Node.js 22 or newer and npm, to build the admin.
- SQLite (default), MySQL 8.4 or PostgreSQL 17. See [Databases](#databases).

Verso runs on ordinary PHP-FPM hosting. Octane is optional.

## Install

```bash
git clone https://github.com/victoragudo/verso.git
cd verso
composer run setup
php artisan storage:link
```

Then open `/install` in your browser to create the first admin, or run:

```bash
php artisan verso:install
```

For a demo site with sample content, run `php artisan migrate:fresh --seed` instead. The demo admin is `admin@verso.test` with the password `password`.

To move a WordPress site, export it from **Tools > Export** in WordPress and run:

```bash
php artisan verso:import-wordpress path/to/export.xml
```

or upload the file at **Admin > Import**.

## Configuration

Every operational value lives in `config/verso.php` and can be changed with an environment variable. `.env.example` lists all of them with their defaults. Site level options (name, tagline, locale, posts per page, front page, comments, robots.txt) are edited in **Admin > Settings**.

## Databases

SQLite is the default and needs no server. To use MySQL or PostgreSQL, set the connection in `.env` and run the migrations:

```dotenv
DB_CONNECTION=mysql   # or pgsql
DB_HOST=127.0.0.1
DB_PORT=3306          # 5432 for pgsql
DB_DATABASE=verso
DB_USERNAME=verso
DB_PASSWORD=secret
```

CI runs the whole test suite on SQLite, MySQL 8.4 and PostgreSQL 17 with PHP 8.4 and 8.5. The `DB_*` variables also choose the database for `php artisan test`. To run the suite on MySQL and PostgreSQL locally, with Docker installed:

```bash
scripts/test-databases.sh            # both
scripts/test-databases.sh pgsql      # only PostgreSQL
```

The script starts temporary containers on free ports (`VERSO_TEST_MYSQL_PORT`, `VERSO_TEST_PGSQL_PORT`) and removes them at the end. The test database user must be able to create databases, because parallel tests use one database per process.


```bash
composer run dev
```

This starts the Laravel development server and Vite. Run `npm test` (or `npx vitest` to watch) for the admin JavaScript tests.

The code is organised in modules under `app/Verso/<Module>`. Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before you change anything: it describes the contracts between modules, the block format and the admin design rules.

Useful generators:

```bash
php artisan verso:make-plugin "Event Calendar"
php artisan verso:make-block "Venue" --plugin=event-calendar
php artisan verso:make-theme "Harbour"
```

## Testing

```bash
php artisan test
vendor/bin/pint --test
vendor/bin/phpstan analyse --memory-limit=1G
npm run types:check
npm test
npm run build
```

All six must pass before a change is merged. Code that queries the database must also pass on MySQL and PostgreSQL (see [Databases](#databases)).

`npm test` runs the admin JavaScript tests with Vitest and jsdom. They live in `resources/js/tests`, next to the code they cover by folder. Use `npm run test:coverage` for a coverage report in `coverage/`.

## Roadmap

- Plugin blocks in the JavaScript editor (they already render and validate on the server).
- Plugins installed as Composer packages.
- Taxonomy archives in the sitemap.
- Server side search in the menu builder.
- Display of dates in the site time zone.
- More themes and a theme settings screen.
- Multisite and translations.

See [docs/PROGRESS.md](docs/PROGRESS.md) for the current status.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Verso is open source software released under the [MIT license](LICENSE).
