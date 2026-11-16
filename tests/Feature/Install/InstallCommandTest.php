<?php

use App\Models\User;
use App\Verso\Core\Enums\Role;
use App\Verso\Core\Settings\Settings;
use Tests\Support\InstallFixtures;

beforeEach(function () {
    $this->lockFile = InstallFixtures::useFreshLockFile();
});

it('installs Verso from options', function () {
    $this->artisan('verso:install', [
        '--site-name' => 'Northwind Garden Club',
        '--name' => 'Agnes Holloway',
        '--email' => 'agnes@northwindgardens.org',
        '--password' => 'dahlias-in-september',
    ])
        ->expectsOutputToContain('Sign in as agnes@northwindgardens.org')
        ->assertSuccessful();

    expect(User::firstWhere('email', 'agnes@northwindgardens.org')->role)->toBe(Role::Admin)
        ->and(app(Settings::class)->get('site.name'))->toBe('Northwind Garden Club')
        ->and(file_exists($this->lockFile))->toBeTrue();
});

it('asks for missing values', function () {
    $this->artisan('verso:install')
        ->expectsQuestion('Site name', 'Northwind Garden Club')
        ->expectsQuestion('Admin name', 'Agnes Holloway')
        ->expectsQuestion('Admin email', 'agnes@northwindgardens.org')
        ->expectsQuestion('Admin password', 'dahlias-in-september')
        ->assertSuccessful();

    expect(User::where('email', 'agnes@northwindgardens.org')->exists())->toBeTrue();
});

it('shows validation errors', function () {
    $this->artisan('verso:install', [
        '--site-name' => 'Northwind Garden Club',
        '--name' => 'Agnes Holloway',
        '--email' => 'agnes at northwind',
        '--password' => 'dahlias-in-september',
    ])
        ->expectsOutputToContain('must be a valid email address')
        ->assertFailed();

    expect(User::count())->toBe(0);
});

it('stops when the server checks fail', function () {
    config(['verso.install.php_version' => '99.0.0']);

    $this->artisan('verso:install', ['--site-name' => 'Northwind', '--name' => 'Agnes', '--email' => 'agnes@northwindgardens.org', '--password' => 'dahlias-in-september'])
        ->expectsOutputToContain('Fix these checks first: PHP 99.0.0 or newer.')
        ->assertFailed();

    expect(User::count())->toBe(0);
});

it('refuses to run on an installed site unless forced', function () {
    User::factory()->admin()->create();
    $options = ['--site-name' => 'Northwind', '--name' => 'Agnes Holloway', '--email' => 'agnes@northwindgardens.org', '--password' => 'dahlias-in-september'];

    $this->artisan('verso:install', $options)
        ->expectsOutputToContain('already installed')
        ->assertFailed();

    $this->artisan('verso:install', [...$options, '--force' => true])->assertSuccessful();

    expect(User::where('role', Role::Admin)->count())->toBe(2);
});
