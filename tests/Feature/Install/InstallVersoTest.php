<?php

use App\Models\User;
use App\Verso\Core\Enums\Role;
use App\Verso\Core\Settings\Settings;
use App\Verso\Install\Actions\InstallVerso;
use App\Verso\Install\Exceptions\AlreadyInstalled;
use App\Verso\Install\InstallData;
use Illuminate\Support\Facades\Hash;
use Tests\Support\InstallFixtures;

function porchlightInstall(string $email = 'tomas@porchlight.press'): InstallData
{
    return new InstallData(
        siteName: 'Porchlight Press',
        adminName: 'Tomás Herrera',
        adminEmail: $email,
        adminPassword: 'quiet-evenings-on-the-porch',
    );
}

beforeEach(function () {
    $this->lockFile = InstallFixtures::useFreshLockFile();
});

it('creates the admin, saves the site name and writes the lock file', function () {
    $admin = app(InstallVerso::class)->handle(porchlightInstall());

    expect($admin->exists)->toBeTrue()
        ->and($admin->role)->toBe(Role::Admin)
        ->and($admin->hasVerifiedEmail())->toBeTrue()
        ->and(Hash::check('quiet-evenings-on-the-porch', $admin->password))->toBeTrue()
        ->and(app(Settings::class)->get('site.name'))->toBe('Porchlight Press')
        ->and(file_exists($this->lockFile))->toBeTrue();
});

it('refuses to install twice', function () {
    app(InstallVerso::class)->handle(porchlightInstall());

    expect(fn () => app(InstallVerso::class)->handle(porchlightInstall('second@porchlight.press')))
        ->toThrow(AlreadyInstalled::class, 'already installed');

    expect(User::count())->toBe(1);
});

it('installs again with force', function () {
    app(InstallVerso::class)->handle(porchlightInstall());
    app(InstallVerso::class)->handle(porchlightInstall('second@porchlight.press'), force: true);

    expect(User::where('role', Role::Admin)->count())->toBe(2);
});
