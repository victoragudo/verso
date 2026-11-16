<?php

use App\Models\User;
use App\Verso\Core\Admin\AdminNav;
use App\Verso\Core\Admin\AdminNavRegistry;
use App\Verso\Core\Admin\NavItem;
use App\Verso\Core\Enums\Capability;
use App\Verso\Core\Enums\Role;

beforeEach(function () {
    $this->registry = new AdminNavRegistry;
});

it('sorts items by order and then by label', function () {
    $this->registry->add(new NavItem(key: 'media', label: 'Media', route: 'admin.dashboard', order: 30));
    $this->registry->add(new NavItem(key: 'pages', label: 'Pages', route: 'admin.dashboard', order: 20));
    $this->registry->add(new NavItem(key: 'comments', label: 'Comments', route: 'admin.dashboard', order: 30));

    expect(array_map(fn (NavItem $item) => $item->key, $this->registry->all()))
        ->toBe(['pages', 'comments', 'media']);
});

it('replaces an item with the same key', function () {
    $this->registry->add(new NavItem(key: 'media', label: 'Media', route: 'admin.dashboard'));
    $this->registry->add(new NavItem(key: 'media', label: 'Media library', route: 'admin.dashboard'));

    expect($this->registry->all())->toHaveCount(1)
        ->and($this->registry->all()[0]->label)->toBe('Media library');
});

it('removes items', function () {
    $this->registry->add(new NavItem(key: 'media', label: 'Media', route: 'admin.dashboard'));
    $this->registry->remove('media');

    expect($this->registry->has('media'))->toBeFalse();
});

it('hides items the user has no capability for', function () {
    $this->registry->add(new NavItem(key: 'dashboard', label: 'Dashboard', route: 'admin.dashboard', icon: 'layout-dashboard', order: 0));
    $this->registry->add(new NavItem(key: 'settings', label: 'Settings', route: 'admin.dashboard', icon: 'settings', capability: Capability::ManageSettings));

    $author = User::factory()->make(['role' => Role::Author]);
    $admin = User::factory()->make(['role' => Role::Admin]);

    expect($this->registry->forUser($author))->toBe([
        ['key' => 'dashboard', 'label' => 'Dashboard', 'href' => '/admin', 'icon' => 'layout-dashboard'],
    ])->and($this->registry->forUser($admin))->toHaveCount(2);
});

it('shows nothing to guests', function () {
    $this->registry->add(new NavItem(key: 'dashboard', label: 'Dashboard', route: 'admin.dashboard'));

    expect($this->registry->forUser(null))->toBe([]);
});

it('builds links with route parameters', function () {
    $item = new NavItem(key: 'settings', label: 'Settings', route: 'profile.edit', parameters: ['tab' => 'general']);

    expect($item->toArray()['href'])->toBe('/settings/profile?tab=general');
});

it('is a singleton behind the facade', function () {
    AdminNav::add(new NavItem(key: 'newsletter', label: 'Newsletter', route: 'admin.dashboard'));

    expect(app(AdminNavRegistry::class)->has('newsletter'))->toBeTrue()
        ->and(AdminNav::has('dashboard'))->toBeTrue();
});
