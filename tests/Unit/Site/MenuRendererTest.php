<?php

use App\Verso\Content\Models\Entry;
use App\Verso\Site\Menus\MenuRenderer;
use App\Verso\Site\Models\Menu;
use App\Verso\Site\Models\MenuItem;

it('returns no links for an empty location', function () {
    expect(app(MenuRenderer::class)->links('primary'))->toBe([]);
});

it('returns nested visible links and marks the current page', function () {
    $menu = Menu::factory()->at('primary')->create();
    $about = Entry::factory()->page()->published()->create(['title' => 'About', 'slug' => 'about']);
    $parent = MenuItem::factory()->forEntry($about)->create(['menu_id' => $menu->id]);
    MenuItem::factory()->under($parent)->create(['label' => 'Contact', 'url' => '/contact', 'open_in_new_tab' => true]);

    $links = app(MenuRenderer::class)->links('primary', url('/contact/'));

    expect($links)->toBe([[
        'label' => 'About',
        'url' => url('/about'),
        'new_tab' => false,
        'active' => false,
        'children' => [[
            'label' => 'Contact',
            'url' => url('/contact'),
            'new_tab' => true,
            'active' => true,
            'children' => [],
        ]],
    ]]);
});

it('leaves out hidden items and their children', function () {
    $menu = Menu::factory()->at('primary')->create();
    $draft = MenuItem::factory()->forEntry(Entry::factory()->page()->create())->create(['menu_id' => $menu->id]);
    MenuItem::factory()->under($draft)->create(['label' => 'Events', 'url' => '/events']);
    MenuItem::factory()->create(['menu_id' => $menu->id, 'label' => 'Shop', 'url' => 'https://market.example.org', 'position' => 1]);

    expect(array_column(app(MenuRenderer::class)->links('primary'), 'label'))->toBe(['Shop']);
});
