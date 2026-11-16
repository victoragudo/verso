<?php

use App\Verso\Install\Support\InstallerSession;
use Illuminate\Support\Facades\Schema;

it('keeps the database driver when the sessions table exists', function () {
    config(['session.driver' => 'database']);

    expect(app(InstallerSession::class)->useFallbackWhenTableIsMissing())->toBeFalse()
        ->and(config('session.driver'))->toBe('database');
});

it('switches to file sessions when the sessions table is missing', function () {
    config(['session.driver' => 'database']);
    Schema::drop('sessions');

    expect(app(InstallerSession::class)->useFallbackWhenTableIsMissing())->toBeTrue()
        ->and(config('session.driver'))->toBe('file');
});

it('leaves other drivers alone', function () {
    config(['session.driver' => 'cookie']);
    Schema::drop('sessions');

    expect(app(InstallerSession::class)->useFallbackWhenTableIsMissing())->toBeFalse()
        ->and(config('session.driver'))->toBe('cookie');
});

it('falls back when the database cannot be reached', function () {
    config(['session.driver' => 'database', 'session.connection' => 'missing-connection']);

    expect(app(InstallerSession::class)->useFallbackWhenTableIsMissing())->toBeTrue();
});
