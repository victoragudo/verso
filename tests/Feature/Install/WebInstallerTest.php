<?php

use App\Models\User;
use App\Verso\Core\Enums\Role;
use App\Verso\Core\Settings\Settings;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\InstallFixtures;

function installForm(array $overrides = []): array
{
    return array_merge([
        'site_name' => 'Lisbon Food Notes',
        'name' => 'Inês Duarte',
        'email' => 'ines@lisbonfood.pt',
        'password' => 'sardines-and-vinho-2026',
        'password_confirmation' => 'sardines-and-vinho-2026',
    ], $overrides);
}

beforeEach(function () {
    $this->lockFile = InstallFixtures::useFreshLockFile();
});

it('shows the installer with the server checks', function () {
    $this->get('/install')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('install/index')
            ->where('ready', true)
            ->where('versoVersion', config('verso.version'))
            ->where('requirements.0.group', 'php')
            ->where('requirements.0.passed', true)
            ->has('requirements', 1 + count(config('verso.install.extensions')) + count(config('verso.install.writable')))
        );
});

it('reports failed checks', function () {
    config(['verso.install.php_version' => '99.0.0']);

    $this->get('/install')->assertInertia(fn (Assert $page) => $page->where('ready', false)->where('requirements.0.passed', false));
});

it('installs Verso, signs the admin in and locks itself', function () {
    $this->post('/install', installForm())
        ->assertRedirect(route('admin.dashboard'))
        ->assertInertiaFlash('toast.type', 'success');

    $admin = User::firstWhere('email', 'ines@lisbonfood.pt');

    expect($admin->name)->toBe('Inês Duarte')
        ->and($admin->role)->toBe(Role::Admin)
        ->and($admin->email_verified_at)->not->toBeNull()
        ->and(app(Settings::class)->get('site.name'))->toBe('Lisbon Food Notes')
        ->and(file_exists($this->lockFile))->toBeTrue();

    $this->assertAuthenticatedAs($admin);

    $this->get('/install')->assertNotFound();
    $this->post('/install', installForm(['email' => 'intruder@example.net']))->assertNotFound();
    expect(User::count())->toBe(1);
});

it('validates the form', function () {
    $this->post('/install', installForm([
        'site_name' => '',
        'email' => 'not-an-email',
        'password_confirmation' => 'something-else-entirely',
    ]))->assertSessionHasErrors(['site_name', 'email', 'password']);

    expect(User::count())->toBe(0);
});

it('refuses to install when the server checks fail', function () {
    config(['verso.install.extensions' => ['imaginary_turbo']]);

    $this->post('/install', installForm())->assertSessionHasErrors('requirements');

    expect(User::count())->toBe(0);
});

it('is hidden when an admin already exists', function () {
    User::factory()->admin()->create();

    $this->get('/install')->assertNotFound();
});

it('is hidden when the lock file exists', function () {
    @mkdir(dirname($this->lockFile), 0755, true);
    file_put_contents($this->lockFile, 'Installed');

    $this->get('/install')->assertNotFound();
});
