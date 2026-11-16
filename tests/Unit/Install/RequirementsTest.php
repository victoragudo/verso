<?php

use App\Verso\Install\Requirement;
use App\Verso\Install\Requirements;

function requirements(array $overrides = []): Requirements
{
    return new Requirements(...array_merge([
        'phpVersion' => '8.4.0',
        'extensions' => ['json', 'pdo'],
        'writable' => [storage_path()],
        'basePath' => base_path(),
        'currentPhpVersion' => '8.4.12',
    ], $overrides));
}

it('passes on a good server', function () {
    $requirements = requirements();

    expect($requirements->passes())->toBeTrue()
        ->and($requirements->failures())->toBe([])
        ->and(array_map(fn (Requirement $requirement) => $requirement->label, $requirements->check()))
        ->toBe(['PHP 8.4.0 or newer', 'json extension', 'pdo extension', 'storage is writable']);
});

it('fails on an old PHP version', function () {
    $requirements = requirements(['currentPhpVersion' => '8.2.7']);

    expect($requirements->passes())->toBeFalse()
        ->and($requirements->failures()[0]->label)->toBe('PHP 8.4.0 or newer')
        ->and($requirements->failures()[0]->detail)->toBe('This server runs PHP 8.2.7.');
});

it('fails when an extension is missing', function () {
    $failures = requirements(['extensions' => ['json', 'imaginary_turbo']])->failures();

    expect($failures)->toHaveCount(1)
        ->and($failures[0]->group)->toBe('extensions')
        ->and($failures[0]->detail)->toContain('Ask your host');
});

it('fails when a folder is missing or read only', function () {
    $readOnly = storage_path('framework/testing/install-read-only');
    @mkdir($readOnly, 0755, true);
    chmod($readOnly, 0555);

    $failures = requirements(['writable' => [base_path('does-not-exist'), $readOnly]])->failures();
    chmod($readOnly, 0755);

    expect(array_map(fn (Requirement $requirement) => $requirement->label, $failures))
        ->toBe(['does-not-exist is writable', 'storage/framework/testing/install-read-only is writable']);
});

it('shows folders outside the project with their full path', function () {
    $label = requirements(['writable' => ['/var/tmp']])->check()[3]->label;

    expect($label)->toBe('/var/tmp is writable');
});

it('turns a requirement into an array', function () {
    expect((new Requirement('php', 'PHP 8.4.0 or newer', true, 'This server runs PHP 8.4.12.'))->toArray())->toBe([
        'group' => 'php',
        'label' => 'PHP 8.4.0 or newer',
        'passed' => true,
        'detail' => 'This server runs PHP 8.4.12.',
    ]);
});

it('is built from config', function () {
    config(['verso.install.php_version' => '99.0.0']);

    expect(app(Requirements::class)->passes())->toBeFalse();
});
