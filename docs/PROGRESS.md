# Verso Progress

Shared state file. Every agent updates its own section when it finishes or stops.
Weekly usage guard: run `.verso-state/usage.sh` (local only). If weekly >= 30, stop, commit work in progress and write state here.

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

## Phase 3: Integration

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

## What remains

- Plugins installed as Composer packages are not discovered.
- Taxonomy archives are not in the sitemap. The menu builder has no server side search (limit verso.menus.picker_limit).
- A raw html block saved by an admin cannot be saved again by an editor (needs the html capability).
- YouTube preview in the admin showed "video unavailable" in a headless browser; check in a real browser.
- No JavaScript unit tests (no JS test runner in the project).
- CSRF on the comment form relies on Laravel's Sec-Fetch-Site origin check when the page comes from the cache. Very old browsers without that header will get a 419.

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

What remains:

- The browser tab title still uses `VITE_APP_NAME` (Laravel by default), not the site name.
- The users page splits active and invited users on the client, so pending invitations only show from the current page. A separate prop from the controller would fix it.
- The starter header layout (`app-header-layout`, `app-header`, `nav-main`) is unused and could be removed.

## Pending items pass

Status: done

- Plugin blocks in the editor: plugin blocks can implement `HasBlockFields` (description and `BlockField` list). The fields give the attrs validation rules and are shared as the `pluginBlocks` prop of the entry editor, which lists them in the slash and "Add block" menus with a generated form. Reading Time describes its `minutes` field.
- Fixed a bug found on the way: enabled plugins were never loaded in real requests (the plugins module read settings before the cache store existed). They now load in a booting callback.
- PHP 8.4: composer.json requires `^8.4` (lock file only changed its hash and platform). Tests check that the installer and composer.json agree.
- Dashboard stat cards have icons (`DashboardStat` `icon` key). Every built-in stat sets one.
- Demo seeder: six GD-painted JPEG photos on the public disk (`verso.demo.*` config) with alt text and captions, used as featured images and image blocks; primary and footer menus; approved and pending comments with a team reply. `migrate:fresh --seed` takes about half a second and rewrites the same files. The default theme shows featured images on entry cards (`<x-verso-featured-image>`).
- Site time zone: `SiteTime` converts UTC dates to `site.timezone` for the admin (`siteTimezone` prop, `useSiteDates()`, `<SiteDate>`), the theme, comments, feed, sitemap and SEO tags. The publish date is typed in the site zone and saved in UTC.

Checks: 1581 Pest tests, pint, phpstan, types:check and build pass. Screenshots with the `pending-` prefix are in `.verso-state/screenshots` (dashboard, slash menu, plugin block form, public home).

What remains:

- The demo seeder does not enable the Reading Time plugin. Enable it on the Plugins page to try plugin blocks.
- The entry page does not show the featured image (the seeded posts also hold it as an image block, so it would show twice).

## Next up (requested, not started)

Start these after phase 3 is merged into main. They build on the extensions manager (zip checks, staging, backups and rollback).

### Plugin verification before install

A verification step between upload and the consent screen in the Plugins section:

1. Static code scan: eval, exec, shell_exec, system, passthru, proc_open, obfuscation (base64_decode or gzinflate feeding eval), dynamic includes, file writes outside the plugin folder, raw SQL, outbound HTTP hosts.
2. Declared permissions in verso.json compared with what the code really uses.
3. Compatibility: Verso and PHP versions, Composer requirements, clashes of routes, slugs, tables and class names with installed plugins.
4. Sandbox boot: load the plugin in a separate process with a temporary SQLite database, run its migrations and boot its provider.
5. Report with a risk level (low, medium, high) and findings with file and line. High risk needs an explicit confirmation. Reports are stored and shown in the plugin detail page.

### Verso core updates from the admin

1. Current version from a single source (config/verso.php version, matching git tags).
2. Update check against a configurable release feed (default: GitHub releases of victoragudo/verso), cached daily, with a dashboard notice and an Updates page showing the changelog.
3. Release packages built by a GitHub Actions workflow on tag: zip with vendor and built assets, plus a sha256 file (and an optional signature).
4. One click update: verify checksum, maintenance mode, backup of files and database (SQLite copy, mysqldump or pg_dump when available), replace core files while keeping .env, storage, plugins, themes and uploads, run migrations, clear caches, health check, automatic rollback on failure. Update log stored and shown.
5. CLI equivalent: php artisan verso:update (with --check and --rollback).
6. Settings: update channel (stable or beta), automatic security updates on or off.
