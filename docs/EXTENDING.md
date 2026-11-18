# Extending Verso

Plugins change Verso in two typed ways:

- **Filters** change a value on the server (a query, some HTML, a list of tags). Each filter is a class in `app/Verso/Plugins/Filters` with a typed static `apply()` method.
- **Admin slots** add React components to admin screens without editing core files. A slot item is described in PHP and the component is registered in JavaScript.

Run `php artisan verso:make-plugin "Harbor Weather"` to get a plugin that already shows one filter, one slot and an admin page under Tools > Harbor Weather.

## Admin menu

Declare where your admin pages go in the `admin` part of `verso.json`. Core checks it and places the items, so every plugin looks the same in the sidebar:

```json
"admin": {
    "group": "tools",
    "label": "Shop",
    "icon": "shop",
    "keywords": ["store", "tienda"],
    "items": [
        { "key": "orders", "label": "Orders", "route": "admin.shop.orders.index", "icon": "orders", "capability": "shop.manage", "keywords": ["sales", "pedidos"] },
        { "key": "settings", "label": "Settings", "route": "admin.shop.settings.edit" }
    ]
}
```

Rules:

- `group` is one of `dashboard`, `content`, `design`, `tools`, `administration`, `settings`. Plugins cannot add groups, and all items of a plugin go to the one group they declare.
- In `tools`, and for any plugin with more than one item, core adds one parent item (`plugin.<slug>`, with `label` or the plugin name and `icon`) and puts the items inside it. It links to the first item the user may open. A single item in another group is a plain item of that group (the AI Assistant is Settings > AI Assistant). `dashboard` items become tabs on the dashboard (Analytics).
- Content types you register with `registerContentType()` always go in Content, after Media and Comments, with their taxonomies inside.
- Each item has a `key` (lowercase words with dashes; the nav key is `<slug>.<key>`), a `label`, a `route` (an `admin.*` route name), an optional `icon`, `capability` and `keywords` (search words and synonyms for Cmd+K, also in other languages). The item is shown only when the user has the capability and passes every `can:` middleware of the route, and only when the route exists.
- Limits: `verso.admin.nav.max_plugin_items` items and `verso.admin.nav.max_keywords` words per item.
- Items you still add in PHP with `$this->addNavItem()` are moved to the declared place (under Tools > your plugin when there is no `admin` part).
- After an admin enables your plugin, the toast says where it is ("Shop is ready. You will find it in Tools > Shop") with an Open button, the item is highlighted and shows a "New" badge until each user opens it. The plugin card shows "Where it is: Tools > Shop".

## Filters

Add a callback in the `boot()` method of your plugin provider:

```php
use App\Verso\Plugins\Filters\BodyClassFilter;

$this->addFilter(BodyClassFilter::class, fn (array $classes): array => [...$classes, 'with-weather']);
```

Rules:

- A callback gets the value first, then the context, and returns a value of the same type. A wrong type throws `InvalidFilterResult`.
- Callbacks run by priority (third argument of `addFilter()`, default 10). Lower runs first. Same priority runs in the order they were added.
- Filters that change public pages (head tags, body classes, blocks, SEO) end up in the page cache. Never make them depend on the visitor.
- Outside a plugin provider, use the facade: `Filters::add(BodyClassFilter::class, $callback)`.

### Public pages

| Filter | Callback | Applied |
|---|---|---|
| `EntryQueryFilter` | `fn (Builder $query, ArchiveContext $context): Builder` | Entry query of the home list, archives, term pages and search, before paging |
| `SearchResultsFilter` | `fn (LengthAwarePaginator $results, string $search): LengthAwarePaginator` | The page of public search results |
| `BlockHtmlFilter` | `fn (string $html, array $block, ?Entry $entry): string` | HTML of each top level block and plugin child block |
| `EntryContentFilter` | `fn (string $html, Entry $entry): string` | HTML of the whole entry |
| `HeadTagsFilter` | `fn (array $tags, Request $request): array` | Tags printed by `<x-verso-head />` in the `<head>` (list of `HeadTag`) |
| `BodyClassFilter` | `fn (array $classes, Request $request, ?Entry $entry): array` | Classes of `<body>` (the `$bodyClass` layout variable) |
| `ThemeFooterFilter` | `fn (string $html, Request $request): string` | HTML printed by `<x-verso-footer />` before `</body>` |
| `SeoMetaFilter` | `fn (SeoPage $seo, ?Entry $entry): SeoPage` | Title, description, robots, Open Graph, Twitter and schema of a page |
| `SitemapEntriesFilter` | `fn (array $urls, string $sitemap, int $page): array` | Rows (`SitemapUrl`) of one sitemap file, like `post` or `taxonomy-category` |
| `FeedItemsFilter` | `fn (array $items, string $feedUrl): array` | Items (`FeedItem`) of the RSS feed |
| `PublicRoutesFilter` | `fn (Router $router): Router` | Adds public routes before the theme routes, with the public middleware |

`ArchiveContext` has `kind` (`ArchiveKind::Home`, `Archive`, `Taxonomy` or `Search`), `contentType`, `taxonomy`, `term` and `search`.

```php
use App\Verso\Plugins\Filters\EntryQueryFilter;
use App\Verso\Theme\Enums\ArchiveKind;
use App\Verso\Theme\Support\ArchiveContext;
use Illuminate\Database\Eloquent\Builder;

// Hide sponsored posts from the blog archive.
$this->addFilter(EntryQueryFilter::class, fn (Builder $query, ArchiveContext $context): Builder => $context->is(ArchiveKind::Archive)
    ? $query->where('meta->sponsored', '!=', true)
    : $query);
```

```php
use App\Verso\Plugins\Filters\HeadTagsFilter;
use App\Verso\Plugins\View\HeadTag;

// HeadTag escapes attributes. Allowed elements: meta, link, script, style.
$this->addFilter(HeadTagsFilter::class, fn (array $tags): array => [
    ...$tags,
    HeadTag::meta(['name' => 'theme-color', 'content' => '#0f766e']),
    HeadTag::script('https://maps.example.org/embed.js', ['defer' => true]),
]);
```

```php
use App\Verso\Plugins\Filters\SeoMetaFilter;
use App\Verso\Site\Seo\SeoPage;

// SeoPage is read only. The with...() methods return a changed copy.
$this->addFilter(SeoMetaFilter::class, fn (SeoPage $seo, ?Entry $entry): SeoPage => $entry?->type === 'product'
    ? $seo->withTitle($entry->title.' | Harbor Shop')
    : $seo);
```

```php
use App\Verso\Plugins\Filters\SitemapEntriesFilter;
use App\Verso\Site\Sitemap\SitemapUrl;

$this->addFilter(SitemapEntriesFilter::class, fn (array $urls, string $sitemap): array => $sitemap === 'page'
    ? [...$urls, new SitemapUrl(url('/events'), now()->toAtomString())]
    : $urls);
```

```php
use App\Verso\Plugins\Filters\FeedItemsFilter;
use App\Verso\Theme\Support\FeedItem;

$this->addFilter(FeedItemsFilter::class, fn (array $items): array => [
    ...$items,
    new FeedItem('Podcast: Walking the Rota Vicentina', url('/podcast/12'), now(), '<p>Episode 12.</p>'),
]);
```

Public routes: use the helper, which wraps `PublicRoutesFilter`.

```php
use Illuminate\Routing\Router;

$this->addPublicRoutes(function (Router $router): void {
    $router->get('events/{slug}', ShowEvent::class)->name('theme.events.show');
});
```

Name public routes `theme.*` so a missing page shows the theme 404 view.

### Mail, admin and permissions

| Filter | Callback | Applied |
|---|---|---|
| `OutgoingMailFilter` | `fn (OutgoingMail $mail): OutgoingMail` | Before every mail is sent |
| `AdminNavFilter` | `fn (array $items, ?User $user): array` | Sidebar items (`NavItem`, flat, children have `parent`) one user sees, before parents and children are linked |
| `AdminEntryRowFilter` | `fn (array $row, Entry $entry, User $user): array` | Data of one row of the admin entries table |
| `AdminEntryColumnsFilter` | `fn (array $columns, ContentType $type): array` | Optional columns (`ListColumn`) of the admin entries table of one content type |
| `EntryCapabilityFilter` | `fn (bool $allowed, User $user, EntryAbility $ability, ?Entry $entry): bool` | Every entry permission check (`viewAny`, `create`, `update`, `publish`, `delete`, `restore`), after the per content type capabilities |
| `UploadRulesFilter` | `fn (array $rules, UploadedFile $file, ?User $uploader): array` | Validation rules of the `file` field of a media upload |
| `ApiEntryFilter` | `fn (array $data, Entry $entry): array` | JSON of an entry in the public API |
| `AltTextSuggesterFilter` | `fn (?AltTextSuggester $suggester, User $user): ?AltTextSuggester` | Offers alt text suggestions on SEO > Add alt text (the AI Assistant uses it). The endpoint gets `POST {"media_id": 12}` and answers `{"result": {"alt": "..."}}`; suggestions are only a preview |

```php
use App\Verso\Plugins\Filters\OutgoingMailFilter;
use App\Verso\Plugins\Mail\OutgoingMail;

// Change the Symfony Email in place, or return $mail->cancel() to stop it.
$this->addFilter(OutgoingMailFilter::class, function (OutgoingMail $mail): OutgoingMail {
    $mail->message->getHeaders()->addTextHeader('X-Site', 'Harbor Lane');

    return in_array('blocked@example.org', $mail->recipients(), true) ? $mail->cancel() : $mail;
});
```

```php
use App\Verso\Content\Enums\EntryAbility;
use App\Verso\Plugins\Filters\EntryCapabilityFilter;

// Authors may not delete published entries.
$this->addFilter(EntryCapabilityFilter::class, fn (bool $allowed, User $user, EntryAbility $ability, ?Entry $entry): bool => $ability === EntryAbility::Delete && $entry?->isPublished() && ! $user->hasCapability(Capability::DeleteEntries)
    ? false
    : $allowed);
```

```php
use App\Verso\Plugins\Filters\UploadRulesFilter;

$this->addFilter(UploadRulesFilter::class, fn (array $rules): array => [...$rules, 'dimensions:max_width=4000']);
```

## Admin slots

A slot is a place in an admin screen. Items are shared as the `versoSlots` prop, only on the screen of the slot and only with users who have the item capability.

| Slot (`AdminSlot`) | Name | Screen | Component context |
|---|---|---|---|
| `EntrySidebar` | `entry-sidebar` | Entry editor side panel | `EntryEditorContext` |
| `EntryPublish` | `entry-publish` | End of the Publish card | `EntryEditorContext` |
| `EntryToolbar` | `entry-toolbar` | Entry editor header, before Save | `EntryEditorContext` |
| `EntriesColumns` | `entries-columns` | Entries table column (label = header) | `EntryRowContext` |
| `EntriesRowActions` | `entries-row-actions` | Row "..." menu of the entries table | `EntryRowContext` |
| `DashboardWidgets` | `dashboard-widgets` | Dashboard, under the stats | `{}` |
| `SettingsTabs` | `settings-tabs` | Tab on the site settings page (label = tab name, `?tab=key`) | `{}` |
| `ProfileSections` | `profile-sections` | End of the user profile page | `{}` |

Core cards of the entry side panel use these orders: Publish 0, Page attributes 20, taxonomies 30, plugin panels 40, Revisions 100. The AI assistant uses 10 and the SEO card 50.

### 1. Describe the item in PHP

```php
use App\Verso\Core\Enums\Capability;
use App\Verso\Plugins\Slots\AdminSlot;
use App\Verso\Plugins\Slots\SlotItem;
use Illuminate\Http\Request;

$this->addAdminSlot(new SlotItem(
    slot: AdminSlot::EntrySidebar,
    key: 'reading-time',
    component: 'reading-time.panel',
    label: 'Reading time',
    capability: Capability::EditOwnEntries,
    order: 45,
    // An array, or a closure that gets the request. Return null to hide the item.
    props: fn (Request $request): ?array => ['wordsPerMinute' => 220],
));
```

On the entry editor, `$request->route('entry')` is the `Entry` being edited (null on the create page).

### 2. Register the component in JavaScript

Create `plugins/<slug>/resources/js/index.tsx`. Vite loads every such file with a glob import, so run `npm run build` after you add or change one.

```tsx
import type {
    EntryEditorContext,
    SlotComponentProps,
    SlotRegistry,
} from '@/components/verso/slots';
import { SectionCard } from '@/components/verso/ui';

function ReadingTimePanel({ props, context }: SlotComponentProps<EntryEditorContext>) {
    const words = JSON.stringify(context.blocks).split(/\s+/).length;
    const minutes = Math.ceil(words / Number(props.wordsPerMinute));

    return (
        <SectionCard title="Reading time" icon="clock">
            <p className="text-sm text-muted-foreground">About {minutes} min.</p>
        </SectionCard>
    );
}

export default function register(registry: SlotRegistry): void {
    registry.registerSlotComponent('reading-time.panel', ReadingTimePanel);
}
```

Use the admin design system: `SectionCard`, `EmptyState`, `StatusBadge` and the other blocks of `@/components/verso/ui`, shadcn components and the Verso icons.

### Entry editor context

`EntryEditorContext` gives `entry`, `contentType`, `title`, `setTitle`, `excerpt`, `setExcerpt`, `blocks`, `setBlocks`, `replaceBlocks` (also remounts the block editor), `meta`, `setMeta(key, value)`, `updateMeta(key, update)` and `activeEditor` (the focused Tiptap editor or null). Values in `meta` are saved with the entry. A component can seed its meta key when the editor opens:

```tsx
registry.registerSlotComponent('reading-time.panel', ReadingTimePanel, {
    initialMeta: (meta) => ({ reading_time: meta.reading_time ?? null }),
});
```

### Table columns and row actions

Optional columns that people can show or hide with the View menu of the list are described in PHP. Give the column, then put its value in `$row['columns'][key]`:

```php
use App\Verso\Core\Admin\ListColumn;
use App\Verso\Plugins\Filters\AdminEntryColumnsFilter;
use App\Verso\Plugins\Filters\AdminEntryRowFilter;

// kind: text, number, date, image, tags, seo, money or status.
// defaultFrom: the list width from which the column shows by default (always, md, lg, xl, 2xl, 3xl, never).
// with and withCount: relations the list loads or counts in one query, so there is no query per row.
$this->addFilter(AdminEntryColumnsFilter::class, fn (array $columns, ContentType $type): array => $type->name !== 'event' ? $columns : [
    ...$columns,
    new ListColumn('venue', 'Venue', 'text', 'lg', with: ['venue']),
]);

$this->addFilter(AdminEntryRowFilter::class, fn (array $row, Entry $entry): array => [
    ...$row,
    'columns' => [...$row['columns'], 'venue' => $entry->venue?->name],
]);
```

The Shop adds Price, Stock and SKU to products this way. Slot columns (below) are for columns that need their own React component.

A column component gets `{ row, contentType }`. Add the data it needs to the row with `AdminEntryRowFilter`.

A row action is either built in JavaScript:

```tsx
registry.registerRowAction('duplicate.action', ({ row }) => ({
    label: 'Duplicate',
    href: `/admin/duplicate/${row.id}`,
    method: 'post',
}));
```

or fully described in PHP, with no JavaScript, when no builder is registered for the component key:

```php
new SlotItem(
    slot: AdminSlot::EntriesRowActions,
    key: 'archive',
    component: 'archive.link',
    label: 'Send to archive',
    props: ['href' => '/admin/archive/{id}', 'method' => 'post', 'destructive' => true],
);
```

## Capabilities and roles

Every permission in Verso is a capability: a short key like `upload_files` or `forms.messages`. All of them live in one registry, `App\Verso\Access\Capabilities\CapabilityRegistry`, which the Roles page, the gate and the client `can` map read.

### Where capabilities come from

| Source | Example keys | How |
|---|---|---|
| Core | `edit_own_entries`, `manage_menus`, `promote_users`, `manage_permalinks` | `Capability` enum and `Access\Capabilities\CoreCapabilities` (label, help text, group, risk) |
| Content types | `entries.post.publish`, `entries.product.delete_others` | Made for every registered type: `create`, `edit_own`, `edit_others`, `publish`, `delete_own`, `delete_others`, `read_private` |
| Plugins | `forms.messages`, `newsletter.manage` | `capabilities` in `verso.json`, registered when the plugin is on |
| Themes | `ashgrove.edit_banner` | `capabilities` in `theme.json`, registered while the theme is active |

Each capability has a `label`, a `description`, a `group` (Content, Design, Tools, Administration, Settings, or the plugin name), an optional `section` (a sub heading like "Users" or "Pages"), a `risk` (`low`, `medium`, `high`, `critical`) and `implies` (keys it also gives). Old umbrella capabilities stay and imply the new fine grained ones, so nothing breaks: `manage_users` gives `list_users`, `create_users`, `edit_users`, `promote_users` and `delete_users`; `manage_settings` gives the settings areas; `manage_plugins` gives `install_plugins` and `activate_plugins`; `manage_themes` gives `edit_site` and `manage_menus`.

For entries, the capability for every content type (`edit_any_entry`) or the one for a single type (`entries.page.edit_others`) is enough. `EntryPolicy` checks both, then runs `EntryCapabilityFilter`.

### Declare capabilities and roles in a plugin

```json
"capabilities": [
    {
        "key": "harbor-bookings.manage",
        "label": "Manage bookings",
        "description": "Accept, move and cancel table bookings.",
        "risk": "medium",
        "section": "Bookings",
        "roles": ["editor"],
        "implies": ["harbor-bookings.view"]
    },
    { "key": "harbor-bookings.view", "label": "See bookings", "risk": "low" }
],
"roles": [
    {
        "slug": "front_desk",
        "name": "Front desk",
        "description": "Takes bookings at the door.",
        "capabilities": ["harbor-bookings.manage", "upload_files"]
    }
]
```

Rules:

- A plugin capability key must start with the plugin slug and a dot (`harbor-bookings.`). Core keys and the `entries.*` pattern cannot be declared. Limits: 50 capabilities and 10 roles per manifest.
- `group` defaults to the plugin name. `risk` defaults to `medium`.
- `roles` lists built-in roles (`admin`, `editor`, `author`, `contributor`, `subscriber`, `shop_manager`) that get the capability by default. Administrators always have every capability.
- Plugin roles are like built-in roles: admins can change, clone and reset them, but not delete them. Their slug cannot be a built-in role slug.
- An `admin.items.*.capability` may name a core capability, one of your own, or one another plugin declared.
- `permissions` stays what it was: the core capabilities your code uses (checked by the plugin verification).
- A theme declares the same two parts in `theme.json`. Its keys should start with the theme slug.

Check them in your code like any capability:

```php
Route::middleware('can:harbor-bookings.manage')->group(...);
$user->hasCapability('harbor-bookings.view');
new SlotItem(slot: AdminSlot::DashboardWidgets, key: 'bookings-today', component: 'bookings.today', capability: 'harbor-bookings.view');
```

`NavItem`, `DashboardStat`, `DashboardPanel`, `DashboardNotice` and `SlotItem` take a `Capability`, a capability key, any gate ability (with `abilityArguments` on `NavItem`), or a closure `fn (User $user): bool`.

In React, read the shared `can` map with `useCan()`: `const can = useCan(); can('harbor-bookings.manage')`. It only hides buttons; the server checks again.

### Every admin route names a capability

Admin routes must have a `can:` middleware (a capability, a gate ability like `AccessAbilities::INSTALL_EXTENSIONS`, or a policy ability like `can:viewAny,App\Verso\Content\Models\Entry,contentType`). `tests/Feature/Access/AdminRouteCapabilitiesTest.php` loops over every admin route, also the bundled plugin routes, and fails for a route without one. Only the dashboard, list view choices and leaving a role preview are on the allow list.

### Roles, users and safety

- Roles: built-in (`Role` enum), plugin roles and custom roles. `App\Verso\Access\Roles\Roles` merges the roles from code with the changes admins saved (`roles` table: a built-in role keeps only its added and removed capabilities, so new plugin defaults still arrive).
- A user has a main role (`users.role`), extra roles (`role_user`) and single grants or denies (`user_capabilities`). `UserPermissions` joins the roles, adds grants, removes denies (and what they imply). Administrators always have everything; denies do not apply to them.
- Nobody can give a capability or role they do not have (`EscalationGuard`). People may lower their own access but never raise it; taking away your own deny counts as raising it. The last administrator can never lose the role (`AdminGuard`, also for extra roles).
- Changes are written to the audit log (`system_config_changes`, actions `role.*` and `user.*`) and shown on the role and user access pages.
- Events: `Access\Events\RoleCreated` and `RoleDeleted`. The editor tools copy the tools of the source role to a cloned role.

## SEO checks and editor analysis

The SEO overview (Settings > Permalinks and SEO > SEO overview) runs every check in `App\Verso\Seo\Audit\SeoCheckRegistry`. Add your own in `boot()`:

```php
use App\Verso\Seo\Audit\AuditContext;
use App\Verso\Seo\Audit\CheckResult;
use App\Verso\Seo\Audit\Checks\BaseCheck;
use App\Verso\Seo\Audit\SeoCheckRegistry;
use App\Verso\Seo\Audit\Severity;

$this->app->make(SeoCheckRegistry::class)->add(new class extends BaseCheck
{
    public function key(): string { return 'harbor-bookings-hours'; }
    public function label(): string { return 'Opening hours are missing'; }
    public function description(): string { return 'Visitors and search engines look for your opening hours.'; }
    public function severity(): Severity { return Severity::Notice; }

    public function run(AuditContext $context): CheckResult
    {
        // $context->entries() gives the published entries once for every check (EntrySnapshot).
        return CheckResult::passed();
    }
});
```

- `CheckResult::of($items, $total, $context->maxItems)` for lists (`IssueItem` with a title, a detail and an edit link), `failed('...')` for a site wide problem, `pending('...')` when data is missing (left out of the score).
- `fix()` returns an `IssueFix::link()` to the screen that fixes it. Implement `FixableCheck` (`fixCapability()`, `applyFix()`) for a safe one click fix.
- The score: each check has the weight of its severity (critical 5, warning 3, notice 1) and loses the share of items that have the issue. A check that throws is shown as pending and logged.

The editor SEO card runs its checks in the browser (`resources/js/lib/seo-analysis`). Add one from `plugins/<slug>/resources/js/index.tsx`:

```tsx
import { registerAnalysisCheck } from '@/lib/seo-analysis';

registerAnalysisCheck({
    id: 'harbor-bookings-phone',
    group: 'seo',
    label: 'Phone number',
    run: ({ content }) =>
        /\+?\d[\d\s]{7,}/.test(content.text)
            ? { status: 'good', message: 'The page shows a phone number.' }
            : { status: 'ok', message: 'Add a phone number so people can call you.' },
});
```

A check returns `null` when it does not apply, may set `needsKeyphrase`, `languages` (`en`, `es`) and `weight`, and gets the parsed content (text, sentences, paragraphs, headings, links, images) and a keyphrase matcher that ignores case, accents and simple plurals. A check with the id of a core check replaces it.

## Shortcodes and embeds

A plugin block with fields (`HasBlockFields`) is also a shortcode with the same name, like `[form slug="contact"]`, and a Blade embed, like `<x-verso-embed name="form" :attrs="['slug' => 'contact']" />`. Both use the block fields for validation and the block `render()` for the HTML. Implement `EmbeddableBlock` to turn the shortcode off, give attr aliases (`['slug' => 'form']`), the key attr for the usage index, and a capability.

When your item changes, clear the pages that embed it:

```php
app(EmbedInvalidator::class)->changed('form', $oldSlug, $form->slug);
```

Themes can run shortcodes in plain text settings with `@shortcodes($themeSettings['footer_text'], 'footer')`.

## Site Editor blocks and menu locations

- Site blocks (logo, menu, search, footer links...) implement the plugin block contracts and are listed in `App\Verso\Site\Blocks\SiteBlockRegistry`. A plugin adds one for the Site Editor with `app(SiteBlockRegistry::class)->register($block)` plus `app(BlockRegistry::class)->register(new PluginBlockAdapter($block))` so it can be saved and rendered.
- Every block can carry `attrs.design` (responsive style options, see ARCHITECTURE.md) and, for admins, `attrs.customCss`. Block renderers do not handle them; `BlockRenderer` adds the scoped class.
- A plugin adds a menu location with `app(MenuLocations::class)->register('shop', 'Shop menu')`.

## Builder registries (contract version 1)

Everything in the block editor comes from registries. Core fills them with the same calls as plugins and themes. The contract version is `App\Verso\Editor\Builder\Registry::CONTRACT_VERSION` in PHP and `builder.version` (`BUILDER_API_VERSION`) in JavaScript. It changes only with a breaking change: a removed registry, a removed or renamed item field, or a changed meaning. New optional fields do not change it. Check the version when your plugin depends on a newer field.

The full example is `plugins/builder-example`: a custom block with its own category, a style property, an inspector panel and a drop rule, on the server and in the editor.

### Server registries

Resolve them with `$this->app->make(...)` in your plugin service provider `boot()`.

| Registry | Item | Contract |
| --- | --- | --- |
| `Editor\BlockRegistry` | `Contracts\Block` (core) or `registerBlock(PluginBlock)` (plugins) | Block types: attrs rules, allowed children, capability, renderer. Plugin blocks may add `HasBlockFields`, `HasChildBlocks`, `HasBlockCategory` (group in the Add panel) and `Editor\Contracts\RequiresFeature` (only roles with an editor feature may add the block). |
| `Builder\BlockCategoryRegistry` | `BlockCategory(key, label, order)` | Groups of the Add panel, sorted by `order` then label. Core: text 10, media 20, layout 30, site 40, advanced 50, plugins 60. |
| `Builder\StylePropertyRegistry` | `StyleProperty(path, cssProperty, kind, label, group, control, value)` | Options of the Styles panel. `path` is where the value lives in `attrs.design` (one to three camelCase words). `kind` is a core value kind (`length`, `angle`, `time`, `color`, `overlay`, `number`, `weight`, `columns`, `sticky`, `hidden`, `token` or a keyword list like `justify`). Size kinds (`length`, `angle`, `time`) carry a value rule, `value` (see [CSS sizes and units](#css-sizes-and-units)); without one it comes from the CSS property. The style schema validates and the compiler renders new properties, responsive per screen size, so they work on the site at once. |
| `Builder\DropRuleRegistry` | `register(key, DropRule)`; `DropRule::allows(parent, child): ?bool` | Which block may go inside which. The last rule with an answer wins; with no answer the parent block `acceptsChild()` decides. Used when saving (`ValidBlocks`) and rendering. |
| `Builder\EditorFeatureRegistry` | `EditorFeature(key, label, description, roles)` | Tools an admin turns on or off per role and content type on Settings, Editor settings. Core: `add_panel`, `list_view`, `styles_panel`, `element_block`, `code_editor`, `custom_css`, `custom_js`. |

`Builder\EditorAccess` answers `enabled($feature, $user, $type)` and `allowedBlocks($type)` (the saved list per content type, limited by the theme). `Builder\EditorManifest::for($user, $type)` is sent as the `editor` prop of every editor page: categories, style properties, breakpoints, features, allowed blocks, theme limits, Add panel and undo settings, element tags and `modules` (folders whose client modules may run).

The element block uses one policy, `Editor\Support\ElementPolicy`, for its tags and attributes. Scripts, iframes, styles, `on*` handlers and unsafe URLs are never allowed there; they stay in the raw HTML block and its capability.

### Client registries

Export a default function from `plugins/<slug>/resources/js/builder.ts` (or `.tsx`), or `themes/<slug>/resources/js/builder.ts`. The file is found when the assets are built. In the editor it runs after core, only when the plugin is enabled or the theme is active, and an error in it is reported and skipped.

```tsx
import type { BuilderApi } from '@/builder';

export default function register(api: BuilderApi) {
    api.categories.register({ name: 'bookings', label: 'Bookings', order: 25 });
    api.dropRules.register({
        name: 'bookings/no-forms-in-columns',
        allows: (parent, child) => (parent === 'column' && child === 'booking-form' ? false : null),
    });
}
```

Every registry has `register(item)` (returns a function that removes that item), `unregister(key)`, `get(key)`, `has(key)`, `all()` (sorted by `order`, then the order they were added), `clear()` and `subscribe(listener)`. Registering the same key again replaces the item in its place. Item types are in `resources/js/builder/types.ts`.

| Registry | Key | Item fields |
| --- | --- | --- |
| `blocks` | `type` | `label`, `description`, `icon`, `keywords`, `create()`, `category`, `order`, `primary` (toolbar button), `edit` (fields component), `textEdit` (rich text), `acceptsChildren`, `hidden`, `feature`. Server plugin blocks are added for you; a module may register a richer client block with the same type first. |
| `categories` | `name` | `label`, `order`. The server list replaces the labels when the editor loads. |
| `styleProperties` | `path` | `kind`, `label`, `group`, `control` (`length`, `color`, `number`, `select`, `toggle`, `token`), `options`, `value` (the value rule of size kinds). Filled from the server; register the PHP property to make it work. |
| `inspectorPanels` | `name` | `title`, `order`, `feature`, `appliesTo(block)`, `component({ block, onChange, device, limits })`. Shown in the Block tab; `device` is the screen size picked there. Core: `core/styles` (order 20). |
| `toolbarButtons` | `name` | `label`, `icon`, `order`, `feature`, `run({ blocks, selectedId, setBlocks })`. |
| `insertSources` | `name` | `label`, `order`, `feature`, `items({ blocks, patterns })` returning `{ key, label, description, icon, category, keywords, create() }`. Each source is a tab of the Add panel. Core: `core/blocks`, `core/patterns`. |
| `dropRules` | `name` | `order`, `allows(parent, child)`: `true`, `false` or `null` for no answer. The page itself is the parent `root`. Rules with a higher order are asked first; with no answer the drop is refused. Keep them the same as the server rules. |
| `codeSerializers` | `name` (block type) | `serialize(block)` gives the inner code; `parse(inner, attrs)` gives the block back. Blocks without one use their content as it is. Core: heading, list, quote, code. |
| `shortcuts` | `name` | `keys` like `Mod+Shift+D` (`Mod` is Ctrl, or Cmd on a Mac), `label`, `feature`, `inFields`, `run({ blocks, selectedId, setBlocks, move, undo, redo })`. Core: undo and redo, Alt+Shift+arrows to move the selected block. |
| `breakpoints` | `name` | `label`, `maxWidth`, `order`. Filled from `verso.editor.breakpoints`. |

### Code view format

The Code view writes each block between markers: `<!-- verso:heading#b_k2j3 {"level":2} -->` ... `<!-- /verso:heading -->`, or `<!-- verso:separator#b_x1 /-->` for a block with no inner code. The id after `#` and the JSON attrs are optional. Code outside markers (pasted HTML or WordPress block markup) is turned into blocks by the importer converter (`POST admin/editor/convert`).

### Theme limits

Themes can limit the editor in `theme.json`, so people stay inside the theme design:

```json
"editor": { "blocks": ["paragraph", "heading", "image"], "colors": ["#1f6f5c", "#f4efe6"], "fonts": ["body", "heading"], "spacing": ["0.5rem", "1rem", "clamp(1rem, 3vw, 2rem)"], "units": ["px", "rem", "%", "vw"] }
```

`blocks` limits what every content type may hold (saving also checks it). `colors` turns the color controls into swatches, `fonts` and `spacing` fill the suggestions of the Styles panel. `units` limits the unit picker of every length input (Styles panel, Site Editor sizes); custom values may then only use those units. It is an editor limit only: saved values in other units stay valid, so a theme switch never breaks old content.

### CSS sizes and units

Every place that edits a size (Styles panel, Site Editor sizes, theme customizer size and length fields, block fields of type `length`) uses one control and one check, so plugins get all CSS units for free.

**The check.** `App\Verso\Core\Css\CssValueParser::normalize($value, $rule)` (PHP) and `normalizeCssValue(value, rule)` from `@/lib/css-value` (TypeScript) give the clean CSS value or null. They accept:

- a number with a unit: every length unit (absolute `px cm mm Q in pc pt`, text relative `em rem ex rex cap rcap ch rch ic ric lh rlh`, screen `vw vh vi vb vmin vmax` and their `sv*`, `lv*`, `dv*` forms, container `cqw cqh cqi cqb cqmin cqmax`, and `%`), or angle (`deg rad grad turn`) or time (`s ms`) units for those types. Units are matched without case and written the CSS way (`1q` becomes `1Q`);
- the keywords the rule allows (`auto`, `fit-content`, `min-content`, `max-content`, `none`, `normal`);
- plain numbers when the rule is `unitless` (line height), `0` on any length, and old plain numbers on a length as pixels (`24` becomes `24px`);
- custom values: one `calc()`, `clamp()`, `min()`, `max()` or `var(--name[, fallback])` call made only of numbers, units, `+ - * /`, brackets and commas, at most 200 characters and 6 levels deep. `url()`, other functions, words, quotes, `;`, `{`, `}` and comments are refused, so the value is safe inside the scoped `vs-<hash>` rule. The output is written in one form (`clamp(1rem,2vw+1rem,3rem)` becomes `clamp(1rem, 2vw + 1rem, 3rem)`).

`tests/Fixtures/css-values.json` holds the unit lists and the cases both sides must pass; add a case there when you change the parser.

**The rule.** `CssValueRule(type, units, keywords, unitless, negative, custom)` says what one property takes. `type` is a `CssValueType` (`Length`, `Angle`, `Time`, `Number`); `units` null means every unit of the type. `CssValueRule::forProperty('max-width')` gives the rule core uses for a CSS property (for example `max-width` takes `none`, `margin-*` takes `auto` and negatives, `padding-*` refuses negatives, `line-height` takes plain numbers and `normal`). `toArray()` is what the editor receives.

**Declaring units for a style property.** The kind picks the type; pass `value` to change the units or keywords:

```php
use App\Verso\Core\Css\CssValueRule;

$styles->register(new StyleProperty(
    path: 'effects.outlineOffset',
    cssProperty: 'outline-offset',
    kind: 'length',
    label: 'Outline offset',
    group: 'effects',
    control: 'length',
    value: new CssValueRule(units: ['px', 'rem', 'em'], keywords: [], negative: true),
));

$styles->register(new StyleProperty('effects.rotate', 'rotate', 'angle', 'Rotate', 'effects', 'length'));
```

A unitless only property (like a `z-index` or `flex-grow`) uses `kind: 'length'` with `value: new CssValueRule(CssValueType::Number)`.

**Block fields.** `new BlockField('gap', 'Gap', BlockFieldType::Length, '1rem', value: new CssValueRule(negative: false))` validates with the parser and shows the length input. `$field->css($attrs['gap'] ?? null)` gives the clean value to print.

**The control.** `LengthInput` from `@/components/verso/ui` is a text field with a unit picker:

```tsx
import { LengthInput } from '@/components/verso/ui';

<Label htmlFor="card-gap">Card gap</Label>
<LengthInput
    id="card-gap"
    label="Card gap"
    value={gap}
    onChange={(next) => setGap(next)}
    rule={{ keywords: ['normal'], negative: false }}
    units={limits.units}
    suggestions={['1rem', '2rem']}
/>
```

- `value` is the stored value (a CSS string or an old number); `onChange` gets the clean CSS string, or `undefined` when the field is emptied. Only allowed values are sent.
- `rule` is a full or partial value rule (every length unit by default). `units` applies a theme limit. `tokens` also accepts design tokens like `var:spacing.md`. `size="sm"` fits inspector panels.
- The unit picker is a searchable list: common units first (`px rem em % vw vh`), then the other groups, the keywords of the rule, "No unit" for unitless rules and "Custom" for a full expression. Units can be found by plain name ("dynamic screen height").
- Changing the unit keeps the number. Typing a full value like `3vmin` or `auto` switches the picker when the field is left. ArrowUp and ArrowDown step by a size that fits the unit (1 for px, %, deg and ms; 0.1 for rem, em and s; 0.05 for turn), Shift makes ten steps, Escape goes back to the saved value.
- Errors show only after the field is left, with `aria-invalid` and a message linked by `aria-describedby`.

### Settings and custom code

Default roles of each tool come from `config/verso.php` (`builder.features`, env `VERSO_BUILDER_*_ROLES`), until an admin saves the Editor settings page. Custom CSS and JavaScript (site wide on Settings, Custom code, and per page in the editor) need the `custom_css` or `custom_js` feature and a capability (`verso.editor.custom_css_capability`, `verso.builder.custom_code.js_capability`). CSS is cleaned by `CustomCode\StylesheetSanitizer`; JavaScript is served as its own file (`/verso-code/site.js`, `/verso-code/entry-{id}.js`) and never printed inline.

## Translations

The admin is translated into 15 languages (see docs/I18N.md). Plugins and themes ship their own strings.

1. Write English in your code and wrap it, with your slug as prefix:
   - PHP: `__('harbor-weather::Tide table')`, `__('harbor-weather::Updated :time.', ['time' => $time])`, plurals with `\App\Verso\I18n\Translate::icu('harbor-weather::{count, plural, one {# station} other {# stations}}', ['count' => $count])`.
   - React: `import { t, msg } from '@/lib/i18n';` then `t('harbor-weather::Tide table')`, `t('harbor-weather::{count, plural, one {# station} other {# stations}}', { count })`. Common admin words can use the core key: `t('Save')`.
   - Labels you declare in `verso.json` (name, description, `admin` labels and keywords), in `theme.json` (setting labels, help, templates, menu locations, part styles) and in labels you register in PHP (nav items, dashboard stats, System settings, blocks and block fields, content types) stay in English: Verso translates them with your prefix first and the core key second when it shows them.
2. Add `lang/<code>.json` files to your plugin or theme folder (`plugins/harbor-weather/lang/es.json`). Keys have no prefix; Verso adds `<slug>::` when it loads them:

```json
{
    "Tide table": "Tabla de mareas",
    "{count, plural, one {# station} other {# stations}}": "{count, plural, one {# estación} other {# estaciones}}"
}
```

3. `php artisan verso:lang-extract` writes `lang/en.json` of your plugin or theme from the code and manifests and lists missing keys per language (`--missing`).

How it loads:

- The files of enabled plugins and of the active theme (with its parents) are merged into the per language bundle the admin downloads (`/i18n/<code>/<version>.json`). The version changes when a file changes, so browsers always get fresh strings. A disabled plugin adds nothing, except its name and description on the Plugins page, which are read from its own lang file.
- A missing translation falls back to your `en.json`, then to the text without the prefix.
- Messages use the ICU format (`{name}`, `plural`, `select`) in React and `:name` placeholders or ICU (`Translate::icu`) in PHP. Keep the same placeholders in every language; `tests/Feature/I18n/LangFilesTest.php` shows how the core checks them.
- Use logical CSS (`margin-inline-start`, Tailwind `ms-`, `ps-`, `start-`, `text-start`) so your screens work in Arabic, which is shown right to left.

## Testing

- PHP: `Filters::add(...)` in a test, then call the page or the filter class. `Tests\Support\SharedSlots::item($response, AdminSlot::DashboardWidgets, 'key')` reads a shared slot item.
- Permissions: `tests/Feature/Access/Helpers.php` has `userWith([...capabilities])`, `customRole()`, `giveExtraRoles()` and `overrideCapabilities()`.
- JavaScript: `registerSlotComponent()` and `setPageProps({ versoSlots: { ... } })`, then render `<Slot name="..." context={...} />`. Call `clearSlotRegistry()` after each test.
