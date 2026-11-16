<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('redirects guests to login', function () {
    $this->get(route('admin.dashboard'))->assertRedirect(route('login'));
});

it('requires a verified email', function () {
    $this->actingAs(User::factory()->unverified()->create())
        ->get(route('admin.dashboard'))
        ->assertRedirect(route('verification.notice'));
});

it('shows the user count to admins', function () {
    User::factory()->count(2)->create();
    $admin = User::factory()->admin()->create(['name' => 'Carmen Vidal']);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/core/dashboard')
            ->where('stats', fn ($stats) => collect($stats)->firstWhere('key', 'users')['value'] === 3)
        );
});

it('hides the user count from authors', function () {
    $this->actingAs(User::factory()->author()->create())
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats', fn ($stats) => collect($stats)->firstWhere('key', 'users') === null)
        );
});

it('shares the admin nav with inertia', function () {
    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('versoNav.0', [
                'key' => 'dashboard',
                'label' => 'Dashboard',
                'href' => '/admin',
                'icon' => 'layout-dashboard',
            ])
        );
});
