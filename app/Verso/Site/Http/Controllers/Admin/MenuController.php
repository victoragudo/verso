<?php

namespace App\Verso\Site\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Verso\Content\ContentTypeRegistry;
use App\Verso\Content\Models\Entry;
use App\Verso\Content\Models\Term;
use App\Verso\Content\TaxonomyRegistry;
use App\Verso\Core\Enums\Capability;
use App\Verso\Site\Actions\CreateMenu;
use App\Verso\Site\Actions\DeleteMenu;
use App\Verso\Site\Actions\SyncMenuItems;
use App\Verso\Site\Actions\UpdateMenu;
use App\Verso\Site\Http\Requests\MenuItemsRequest;
use App\Verso\Site\Http\Requests\MenuRequest;
use App\Verso\Site\Menus\MenuLocations;
use App\Verso\Site\Menus\MenuRenderer;
use App\Verso\Site\Models\Menu;
use App\Verso\Site\Models\MenuItem;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

// Admin menu builder: create menus, pick their location and edit their nested items.
class MenuController extends Controller
{
    public function __construct(
        protected MenuLocations $locations,
        protected ContentTypeRegistry $types,
        protected TaxonomyRegistry $taxonomies,
    ) {}

    public function index(Request $request): Response
    {
        Gate::authorize(Capability::ManageThemes->value);

        $menus = Menu::query()->withCount('items')->orderBy('name')->get();
        $selected = $menus->firstWhere('id', $request->integer('menu')) ?? $menus->first();

        return Inertia::render('admin/site/menus', [
            'menus' => $menus->map(fn (Menu $menu): array => [
                'id' => $menu->id,
                'name' => $menu->name,
                'location' => $menu->location,
                'items_count' => (int) $menu->getAttribute('items_count'),
            ])->all(),
            'menu' => $selected === null ? null : [
                'id' => $selected->id,
                'name' => $selected->name,
                'location' => $selected->location,
                'items' => $this->nodes($selected->tree(MenuRenderer::RELATIONS)),
            ],
            'locations' => $this->locations->toList(),
            'sources' => $this->sources(),
            'maxDepth' => (int) config('verso.menus.max_depth'),
        ]);
    }

    public function store(MenuRequest $request, CreateMenu $createMenu): RedirectResponse
    {
        $menu = $createMenu->handle((string) $request->validated('name'), $request->location());

        Inertia::flash('toast', ['type' => 'success', 'message' => "Menu \"{$menu->name}\" created."]);

        return to_route('admin.site.menus.index', ['menu' => $menu->id]);
    }

    public function update(MenuRequest $request, UpdateMenu $updateMenu, Menu $menu): RedirectResponse
    {
        $updateMenu->handle($menu, (string) $request->validated('name'), $request->location());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Menu saved.']);

        return to_route('admin.site.menus.index', ['menu' => $menu->id]);
    }

    public function items(MenuItemsRequest $request, SyncMenuItems $syncItems, Menu $menu): RedirectResponse
    {
        $syncItems->handle($menu, $request->items());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Menu items saved.']);

        return to_route('admin.site.menus.index', ['menu' => $menu->id]);
    }

    public function destroy(DeleteMenu $deleteMenu, Menu $menu): RedirectResponse
    {
        Gate::authorize(Capability::ManageThemes->value);

        $deleteMenu->handle($menu);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Menu deleted.']);

        return to_route('admin.site.menus.index');
    }

    /**
     * The item tree for the builder.
     *
     * @param  Collection<int, MenuItem>  $items
     * @return list<array<string, mixed>>
     */
    protected function nodes(Collection $items): array
    {
        $nodes = [];

        foreach ($items as $item) {
            $nodes[] = [
                'id' => $item->id,
                'type' => $item->type->value,
                'entry_id' => $item->entry_id,
                'term_id' => $item->term_id,
                'label' => $item->label,
                'url' => $item->url,
                'open_in_new_tab' => $item->open_in_new_tab,
                'title' => $item->resolvedLabel(),
                'visible' => $item->isVisible(),
                'children' => $this->nodes($item->children),
            ];
        }

        return $nodes;
    }

    /**
     * Published entries of each content type and terms of each taxonomy, to add to a menu.
     *
     * @return array{entries: list<array<string, mixed>>, terms: list<array<string, mixed>>}
     */
    protected function sources(): array
    {
        $limit = (int) config('verso.menus.picker_limit');
        $entries = [];
        $terms = [];

        foreach ($this->types->all() as $type) {
            $entries[] = [
                'name' => $type->name,
                'label' => $type->pluralLabel,
                'items' => Entry::query()->ofType($type->name)->published()->orderBy('title')->limit($limit)->get(['id', 'title'])
                    ->map(fn (Entry $entry): array => ['id' => $entry->id, 'title' => $entry->title])
                    ->all(),
            ];
        }

        foreach ($this->taxonomies->all() as $taxonomy) {
            $terms[] = [
                'name' => $taxonomy->name,
                'label' => $taxonomy->pluralLabel,
                'items' => Term::query()->inTaxonomy($taxonomy->name)->orderBy('name')->limit($limit)->get(['id', 'name'])
                    ->map(fn (Term $term): array => ['id' => $term->id, 'title' => $term->name])
                    ->all(),
            ];
        }

        return ['entries' => $entries, 'terms' => $terms];
    }
}
