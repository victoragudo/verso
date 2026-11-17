# Verso Progress

Shared state file. Every agent updates its own section when it finishes or stops.
Weekly usage guard: run `.verso-state/usage.sh` (local only). If weekly >= 40, stop, commit work in progress and write state here.

## Phase 1: Foundation

Status: done

- Core: config/verso.php, roles and capabilities, AdminNav, admin dashboard, Settings, redirects.
- Content: content types, taxonomies, entries, revisions, terms, actions, events, publish job, policies, admin UI for entries and terms.
- Seeder: admin@verso.test / password.

## Phase 2: Modules

Status: done. Every branch is merged into main and kept on the remote.

| Module                       | Branch        | Status | Notes                                                                           |
| ---------------------------- | ------------- | ------ | ------------------------------------------------------------------------------- |
| Editor                       | feat/editor   | merged | 15 core blocks, sanitizer, ValidBlocks rule, Tiptap block editor.               |
| Media                        | feat/media    | merged | Library, picker, Glide images, usage check before delete.                       |
| Theme and cache              | feat/theme    | merged | Theme manager, default theme, public routes, page cache, feed, static export.   |
| Site (SEO, menus, settings)  | feat/site     | merged | Settings page, SEO panel and tags, sitemaps, robots.txt, menus, redirects page. |
| Users and comments           | feat/users    | merged | Users admin, invitations, comments with moderation and spam checks.             |
| Plugins, API, CLI, installer | feat/plugins  | merged | Plugin system, filters, example plugin, REST API, generators, installer.        |
| WordPress importer           | feat/importer | merged | WXR import with media, comments, SEO meta and redirects.                        |

## Phase 2 integration

Status: done

What was joined together:

- Entry editor uses the real block editor, the media picker, the SEO panel and a comments switch. Blocks are checked with ValidBlocks (nested children are kept).
- Plugin blocks are added to the core BlockRegistry, so they pass validation and render inside columns.
- Public entries and the feed render through the plugin ContentRenderer, so EntryContentFilter runs.
- Image and gallery blocks with a mediaId use Glide URLs with srcset and sizes from config.
- Default theme uses `<x-verso-seo>`, `<x-verso-menu>` (primary in the header with a fallback to top level pages, footer menu) and `<x-verso-comments>` on posts, with CSS for menus and comments.
- Page cache is cleared when menus change and when a comment becomes or stops being public. Pages with flash data (comment notice, form errors) are never cached.
- Site settings page has a comments switch. The site.locale setting is applied to web requests.
- Importer cleans SEO meta with EntrySeo (no new revisions on a second run). Imported featured images count as media usage.
- Starter welcome page removed. All Verso env options listed in .env.example. README, LICENSE and CONTRIBUTING added.

Checks on main: 1498 Pest tests, pint, phpstan, types:check and build all pass.
Smoke test (browser): log in as admin, create a post with a paragraph and an uploaded image, publish, view it as a guest (srcset from /img, SEO tags), X-Verso-Cache MISS then HIT, post a comment and see the cache cleared.

What remained from this pass was fixed in phase 3 (feat/fixes, feat/jstests).

## Design pass

Status: done

What changed in the admin:

- Figtree is self-hosted (variable woff2, latin and latin-ext, in `public/fonts/figtree`). The Bunny font loader is gone. Tables, stats, times and number inputs use tabular numbers.
- Design tokens in `resources/css/app.css`: zinc grays, white surfaces, zinc-200 borders, blue-600 accent (`brand`) for focus, links and the active nav item, zinc-900 primary buttons, soft status tones (success, warning, danger, neutral, info). Light is the default theme, dark is supported.
- Custom Verso icon set in `resources/js/components/verso/icons` (20px grid, 1.5 stroke, `currentColor`) with `<VersoIcon name="...">`. Every AdminNav item, content type and taxonomy uses an icon key.
- `NavItem` has a `group` (`NavGroup`: Main, Content, Site, Settings). The new shell has a fixed 240px sidebar with grouped sections, a top bar with breadcrumbs, Cmd+K page search and the user menu, and a sheet for the sidebar under `lg`. The site name is shared as `siteName`.
- Shared blocks in `resources/js/components/verso/ui`: PageHeader, SectionCard, StatCard, EmptyState, StatusBadge, FilterTabs, RowActions and DataTable (sticky header, row menu, stacked cards under md).
- The dashboard shows stat cards plus "Recent entries" and "Pending comments" panels (`DashboardPanel`, limit `verso.admin.dashboard_items`).
- Every admin page and the account settings pages use the new blocks. The entry editor has two columns with a meta panel (publish, taxonomies, SEO, revisions).
- Buttons, inputs, selects and menu items are at least 40px tall under md. No admin page scrolls sideways at 360px (checked in a browser on all admin pages).

Checks: 1511 Pest tests, pint, phpstan, types:check and build pass. Screenshots of the dashboard, entries, entry editor, media and settings at 1440px and 390px are in `.verso-state/screenshots`.

What remained from this pass was fixed in phase 3 (feat/fixes).

## Pending items pass

Status: done

- Plugin blocks in the editor: plugin blocks can implement `HasBlockFields` (description and `BlockField` list). The fields give the attrs validation rules and are shared as the `pluginBlocks` prop of the entry editor, which lists them in the slash and "Add block" menus with a generated form. Reading Time describes its `minutes` field.
- Fixed a bug found on the way: enabled plugins were never loaded in real requests (the plugins module read settings before the cache store existed). They now load in a booting callback.
- PHP 8.4: composer.json requires `^8.4` (lock file only changed its hash and platform). Tests check that the installer and composer.json agree.
- Dashboard stat cards have icons (`DashboardStat` `icon` key). Every built-in stat sets one.
- Demo seeder: six GD-painted JPEG photos on the public disk (`verso.demo.*` config) with alt text and captions, used as featured images and image blocks; primary and footer menus; approved and pending comments with a team reply. `migrate:fresh --seed` takes about half a second and rewrites the same files. The default theme shows featured images on entry cards (`<x-verso-featured-image>`).
- Site time zone: `SiteTime` converts UTC dates to `site.timezone` for the admin (`siteTimezone` prop, `useSiteDates()`, `<SiteDate>`), the theme, comments, feed, sitemap and SEO tags. The publish date is typed in the site zone and saved in UTC.

Checks: 1581 Pest tests, pint, phpstan, types:check and build pass. Screenshots with the `pending-` prefix are in `.verso-state/screenshots` (dashboard, slash menu, plugin block form, public home).

What remained from this pass was fixed in phase 3 (feat/fixes).

## Phase 3: Platform modules

Status: done. Every branch is merged into main with `--no-ff` and kept on the remote. No module stopped early.

| Module | Branch | Status | Notes |
| --- | --- | --- | --- |
| Backlog fixes | feat/fixes | merged | Composer package plugins, taxonomy sitemaps, menu picker server search, editor can keep an admin's html block, comment CSRF token endpoint, site name in the tab title, invitations prop, starter header removed, demo PluginSeeder, featured image on entry pages. |
| CI and databases | feat/ci | merged | GitHub Actions on PHP 8.4 and 8.5 against SQLite, MySQL 8.4 and PostgreSQL 17. `scripts/test-databases.sh`. Fixes for case-insensitive search on Postgres, JSON key order on MySQL, redirect path case on MySQL and paging ties. |
| JavaScript tests | feat/jstests | merged | Vitest, jsdom and Testing Library, 308 tests in `resources/js/tests`. Fixed three bugs (bad dates, statusTone with prototype keys, stale media search answers). |
| Extensions and customizer | feat/extensions | merged | Zip install, update with rollback, remove, consent screen, optional registry, plugin migrations, theme customizer with live preview. |
| Analytics plugin | feat/analytics | merged | Cookieless beacon, daily rollup, admin report, `ThemeFooterFilter` and `<x-verso-footer />`. |
| Newsletter and memberships | feat/growth | merged | Double opt-in newsletter with campaigns, memberships with plans and members only content, entry editor panels, plugin child blocks. |
| AI Assistant plugin | feat/ai | merged | Preview-first editor panel with Claude (Messages API through Laravel Http), encrypted key, usage log, `ai.use` capability. PHPStan now scans `plugins/`. |
| Shop plugin | feat/shop | merged | Products, variants, cart, checkout, orders, bank transfer and Stripe Checkout, emails, inventory and orders admin, plugin theme views. |

Integration work on main (each its own commit):

- Four branches each added a way to run plugin migrations. They now share one `PluginMigrator`, called by `EnablePlugin` while `verso.plugins.migrate_on_enable` is on. The duplicate listener, `PluginMigrations` class and `verso.plugins.migrations` key are gone; the folder is `verso.plugins.migrations_path`.
- PHPStan (which now scans `plugins/`) passes: plugin models have `@property` docs, `tests/Support/phpstan-bootstrap.php` registers plugin view namespaces, and a few type bugs were fixed.
- JavaScript tests updated for the merged editor (insert toolbar, `children` on plugin blocks) and for the installed jsdom.
- Settings are forgotten after migrations, so `migrate:fresh --seed` enables the demo plugins again (the seeder read stale settings before).

Checks on main: 2467 Pest tests (parallel), pint, phpstan, types:check, 308 Vitest tests and build all pass.

Smoke test in a browser (screenshots `phase3-*` in `.verso-state/screenshots`): log in as admin, enable AI Assistant, Analytics, Memberships, Newsletter and Shop, open every new admin page (no errors, no sideways scroll at 1440px), create and publish a product with a price and SKU, buy it as a guest with bank transfer (order ORD-00001, thank-you page), add a newsletter signup block to a page, subscribe as a guest and confirm with the emailed link, see the visits in Analytics, change the accent color in the theme customizer and see `--accent` on the public home page.

## What remains

- The GitHub Actions workflow has not run yet: the first run on main (17 Nov 2026) was refused by GitHub because of the account billing or spending limit, so the CI badge shows failing. Fix the billing in the GitHub settings and re-run the workflow.
- Analytics records shop paths such as `/checkout/orders/<uuid>` (the order token) as page views. Shop and other private paths should be left out of the beacon.
- Plugin config is loaded with `mergeConfigFrom`, which Laravel skips when the config is cached, so `php artisan config:cache` leaves plugin config empty.
- The shop has no job to cancel old pending Stripe orders (their stock stays reserved), no product categories, and uses `manage_settings` for orders.
- Newsletter sending needs a queue worker when `QUEUE_CONNECTION` is not `sync`. Its confirm and unsubscribe pages are a standalone Blade view, not the theme layout.
- "Ignore logged-in admins" in Analytics covers only the admin role. Third-party themes get the beacon only if they add `<x-verso-footer />`.
- A plugin's tables and a removed theme's settings stay after removal (no data loss, but no cleanup either).
- The AI Assistant has not been tried against the real Anthropic API (needs a key).
- Not checked in a browser at phone width: the new plugin admin pages and the customizer. Not checked in a real browser: the menu picker server search and the comment-form token script in an old browser.
- The members only and memberships flows (assign a member, view a restricted entry) were covered by feature tests only, not the smoke test.

## Next up (requested, not started)

Start these now that phase 3 is merged into main. They build on the extensions manager (zip checks, staging, backups and rollback).

### Plugin verification before install

A verification step between upload and the consent screen in the Plugins section:

1. Static code scan: eval, exec, shell_exec, system, passthru, proc_open, obfuscation (base64_decode or gzinflate feeding eval), dynamic includes, file writes outside the plugin folder, raw SQL, outbound HTTP hosts.
2. Declared permissions in verso.json compared with what the code really uses.
3. Compatibility: Verso and PHP versions, Composer requirements, clashes of routes, slugs, tables and class names with installed plugins.
4. Sandbox boot: load the plugin in a separate process with a temporary SQLite database, run its migrations and boot its provider.
5. Report with a risk level (low, medium, high) and findings with file and line. High risk needs an explicit confirmation. Reports are stored and shown in the plugin detail page.

### Theme verification before install

Upload a theme zip (already possible), then run a verification step with the same engine as plugins before the consent screen:

1. Requirements: valid theme.json (name, slug, version, description, author, requires Verso and PHP versions), required views present (layouts/app, home, entry, archive, taxonomy, search, 404) unless a parent theme provides them, parent theme installed when "parent" is set, screenshot image present and within size limits, settings schema valid.
2. Safety scan of Blade and PHP: @php blocks and PHP files with dangerous calls (same rules as plugins), unescaped output {!! !!} of request or user data, inline event handlers, external scripts and styles not declared in theme.json, remote fonts (privacy), forms posting to external hosts.
3. Quality checks: uses <x-verso-seo>, the head and footer filters (so plugins like analytics work), skip link and lang attribute present, images with width and height, no render blocking scripts.
4. Preview: render home, an entry and an archive with the theme in a sandbox process against demo data and report errors; show screenshots of the result when possible.
5. Report with risk level and findings (file, line), stored and shown on the review screen and theme detail page. Missing required views or a broken render blocks the install; high risk needs typing the slug to confirm.

### Modern Web Guidance pass on the frontend

Run after phase 4 is merged. For each pattern, search and retrieve the guide with `npx -y modern-web-guidance@latest` and apply it:
popover and dialog (the hand-written Popover could use the native popover API and anchor positioning, with the guide fallback), date and time picker, searchable select (customizable select), dark mode (color-scheme, light-dark()), data tables, forms and validation, view transitions and entry/exit animations in the default theme, image loading and Core Web Vitals (LCP, CLS, INP), HTML sanitization, accessibility. Then run legacy-scan on resources, themes and plugins.

### Permalinks, sitemap and SEO settings in the admin

A "Permalinks and SEO" settings page:

1. Post URL structure presets like WordPress plus a custom pattern with tokens: /blog/{slug} (current), /{slug}, /{year}/{month}/{slug}, /{year}/{month}/{day}/{slug}, /{category}/{slug}, /archives/{id}, custom such as /articles/{year}/{slug}. Per content type bases (also for plugin types like products), category and tag bases, optional trailing slash, lowercase enforcement, live preview of an example URL, validation against reserved slugs and route clashes.
2. Changing the structure keeps old links working: automatic 301 redirects (or a pattern based fallback resolver) from the previous structure, and the page cache, sitemap and menus are refreshed.
3. Sitemap settings: on or off, which content types and taxonomies to include, exclude single entries (also from the entry SEO panel), include images, entries per sitemap file, last modified source; a link to view the sitemap and its status.
4. Search engine settings: "discourage search engines" switch (noindex site wide plus robots.txt), robots.txt editor with a safe default and validation, title format and separator, default meta description, default share image, organization or person for schema.org, verification meta tags (Google, Bing), optional IndexNow key and automatic pings to IndexNow on publish.
5. Tests for every URL pattern (routing and url() generation both ways), redirects from old structures, clashes, sitemap options and robots output.

### Contact forms plugin (plugins/forms)

Contact forms as an extension, not in core (like Contact Form 7 or WPForms, built on the plugin contract):

1. Form builder in the admin: fields (text, email, phone, textarea, select, checkboxes, radio, date with DateTimePicker, file upload with type and size limits, consent checkbox, hidden), labels, placeholders, help text, required and validation rules, multi column layout, submit label and success message or redirect.
2. A "Form" block (HasBlockFields, pick the form with SearchableSelect) and a Blade component <x-forms-form slug="contact" /> for themes.
3. Submissions stored in a table with status (new, read, spam, archived), admin inbox with search, filters, detail view, CSV export, retention period from settings and GDPR delete.
4. Notifications: email to one or more recipients with reply-to set to the sender, optional confirmation email to the sender, templates with field placeholders; queued.
5. Spam protection without third parties by default: honeypot, time trap, rate limit per IP hash, link count and blocked words; optional Cloudflare Turnstile or hCaptcha keys in settings.
6. Works with the page cache (fresh CSRF token like comments), accessible markup (labels, fieldset/legend, aria-describedby errors, focus on first error), progressive enhancement (works without JS), Modern Web Guidance for forms and validation.
7. Seeder creates a demo "Contact" form and puts it on the demo Contact page. Many tests.

### Verso core updates from the admin

1. Current version from a single source (config/verso.php version, matching git tags).
2. Update check against a configurable release feed (default: GitHub releases of victoragudo/verso), cached daily, with a dashboard notice and an Updates page showing the changelog.
3. Release packages built by a GitHub Actions workflow on tag: zip with vendor and built assets, plus a sha256 file (and an optional signature).
4. One click update: verify checksum, maintenance mode, backup of files and database (SQLite copy, mysqldump or pg_dump when available), replace core files while keeping .env, storage, plugins, themes and uploads, run migrations, clear caches, health check, automatic rollback on failure. Update log stored and shown.
5. CLI equivalent: php artisan verso:update (with --check and --rollback).
6. Settings: update channel (stable or beta), automatic security updates on or off.
