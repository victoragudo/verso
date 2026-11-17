# Extending Verso

Plugins change Verso in two typed ways:

- **Filters** change a value on the server (a query, some HTML, a list of tags). Each filter is a class in `app/Verso/Plugins/Filters` with a typed static `apply()` method.
- **Admin slots** add React components to admin screens without editing core files. A slot item is described in PHP and the component is registered in JavaScript.

Run `php artisan verso:make-plugin "Harbor Weather"` to get a plugin that already shows one filter and one slot.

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
| `AdminNavFilter` | `fn (array $items, ?User $user): array` | Sidebar items (`NavItem`) one user sees |
| `AdminEntryRowFilter` | `fn (array $row, Entry $entry, User $user): array` | Data of one row of the admin entries table |
| `EntryCapabilityFilter` | `fn (bool $allowed, User $user, EntryAbility $ability, ?Entry $entry): bool` | Every entry permission check (`viewAny`, `create`, `update`, `publish`, `delete`, `restore`) |
| `UploadRulesFilter` | `fn (array $rules, UploadedFile $file, ?User $uploader): array` | Validation rules of the `file` field of a media upload |
| `ApiEntryFilter` | `fn (array $data, Entry $entry): array` | JSON of an entry in the public API |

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

Everything in the block editor comes from registries. Core fills them with the same calls as plugins and themes. The contract version is `App\Verso\Editor\Builder\Registry::CONTRACT_VERSION` in PHP and `builder.version` in JavaScript; it changes only with a breaking change.

Server side (resolve with `app(...)` in your service provider `boot()`):

| Registry | Item | What it does |
| --- | --- | --- |
| `BlockRegistry` | `Contracts\Block` | Block types: rules, children, capability, renderer. |
| `Builder\BlockCategoryRegistry` | `BlockCategory(key, label, order)` | Groups of the Add panel. |
| `Builder\StylePropertyRegistry` | `StyleProperty(path, cssProperty, kind, label, group, control)` | Options of the Styles panel. The style schema validates and the compiler renders them, so a new property works on the site at once. `kind` must be a core value kind. |
| `Builder\DropRuleRegistry` | `DropRule::allows(parent, child): ?bool` | Which block may go inside which. The last rule with an answer wins, then the parent block decides. Used when saving and rendering. |
| `Builder\EditorFeatureRegistry` | `EditorFeature(key, label, description, roles)` | Tools an admin can turn on or off per role and content type on "Settings > Editor settings". |

`Builder\EditorAccess` answers `enabled($feature, $user, $type)` and `allowedBlocks($type)`. `Builder\EditorManifest::for($user, $type)` is sent as the `editor` prop of every editor page.

Client side, export a default function from `plugins/<slug>/resources/js/builder.ts` (or `themes/<slug>/resources/js/builder.ts`). It is found when the assets are built and runs after core:

```ts
import type { BuilderApi } from '@/builder';

export default function register(api: BuilderApi) {
    api.categories.register({ name: 'bookings', label: 'Bookings', order: 25 });
    api.dropRules.register({
        name: 'bookings/no-forms-in-columns',
        allows: (parent, child) => (parent === 'column' && child === 'booking-form' ? false : null),
    });
}
```

Client registries: `blocks`, `categories`, `styleProperties`, `inspectorPanels`, `toolbarButtons`, `insertSources`, `dropRules`, `codeSerializers`, `shortcuts`, `breakpoints`. Each has `register(item)` (returns a function that removes the item), `unregister(key)`, `get`, `has`, `all` (sorted by `order`) and `subscribe`. The item types are in `resources/js/builder/types.ts`.

Themes can limit the editor in `theme.json`:

```json
"editor": { "blocks": ["paragraph", "heading", "image"], "colors": ["#1f6f5c", "#f4efe6"], "fonts": ["body", "heading"], "spacing": ["0.5rem", "1rem", "2rem"] }
```

Default roles of each tool come from `config/verso.php` (`builder.features`, env `VERSO_BUILDER_*_ROLES`).

## Testing

- PHP: `Filters::add(...)` in a test, then call the page or the filter class. `Tests\Support\SharedSlots::item($response, AdminSlot::DashboardWidgets, 'key')` reads a shared slot item.
- JavaScript: `registerSlotComponent()` and `setPageProps({ versoSlots: { ... } })`, then render `<Slot name="..." context={...} />`. Call `clearSlotRegistry()` after each test.
