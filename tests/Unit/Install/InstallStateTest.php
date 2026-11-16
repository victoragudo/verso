<?php

use App\Models\User;
use App\Verso\Install\InstallState;
use Illuminate\Support\Facades\Schema;
use Tests\Support\InstallFixtures;

beforeEach(function () {
    $this->lockFile = InstallFixtures::useFreshLockFile();
    $this->state = app(InstallState::class);
});

it('is not installed on a fresh site', function () {
    expect($this->state->isInstalled())->toBeFalse()
        ->and($this->state->isLocked())->toBeFalse()
        ->and($this->state->lockFile())->toBe($this->lockFile);
});

it('is installed once an admin exists', function () {
    User::factory()->editor()->create();
    expect($this->state->adminExists())->toBeFalse();

    User::factory()->admin()->create();
    expect($this->state->adminExists())->toBeTrue()
        ->and($this->state->isInstalled())->toBeTrue();
});

it('is installed once locked', function () {
    $this->state->lock();

    expect(file_exists($this->lockFile))->toBeTrue()
        ->and(file_get_contents($this->lockFile))->toStartWith('Installed at ')
        ->and($this->state->isInstalled())->toBeTrue();
});

it('says no admin exists when the users table is missing', function () {
    Schema::disableForeignKeyConstraints();
    Schema::drop('users');

    expect($this->state->adminExists())->toBeFalse();
});
