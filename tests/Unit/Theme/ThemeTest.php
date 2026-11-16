<?php

use App\Verso\Theme\Theme;
use Illuminate\Support\Facades\File;

beforeEach(function () {
    $this->path = storage_path('framework/testing/theme-'.uniqid().'/lighthouse');
    File::ensureDirectoryExists($this->path.'/assets');
});

afterEach(function () {
    File::deleteDirectory(dirname($this->path));
});

it('reads the manifest of a theme', function () {
    File::put($this->path.'/theme.json', json_encode([
        'name' => 'Lighthouse',
        'version' => '1.4.2',
        'description' => 'A quiet theme for coastal photo blogs.',
        'author' => 'Inês Duarte',
        'settings' => ['accent' => ['type' => 'color', 'default' => '#0f766e']],
    ]));

    $theme = Theme::fromDirectory($this->path);

    expect($theme->slug)->toBe('lighthouse')
        ->and($theme->name)->toBe('Lighthouse')
        ->and($theme->version)->toBe('1.4.2')
        ->and($theme->author)->toBe('Inês Duarte')
        ->and($theme->settings)->toHaveKey('accent')
        ->and($theme->viewsPath())->toBe($this->path.'/views')
        ->and($theme->toArray())->toBe([
            'slug' => 'lighthouse',
            'name' => 'Lighthouse',
            'version' => '1.4.2',
            'description' => 'A quiet theme for coastal photo blogs.',
            'author' => 'Inês Duarte',
        ]);
});

it('fills missing fields with safe defaults', function () {
    File::put($this->path.'/theme.json', json_encode(['settings' => 'not a list']));

    $theme = Theme::fromDirectory($this->path);

    expect($theme->name)->toBe('lighthouse')
        ->and($theme->version)->toBe('1.0.0')
        ->and($theme->description)->toBe('')
        ->and($theme->settings)->toBe([]);
});

it('fails without a theme.json file', function () {
    Theme::fromDirectory($this->path);
})->throws(InvalidArgumentException::class, 'has no theme.json');

it('fails with broken JSON', function () {
    File::put($this->path.'/theme.json', '{"name": "Lighthouse",');

    Theme::fromDirectory($this->path);
})->throws(InvalidArgumentException::class, 'not valid JSON');

it('fails when the manifest is not an object', function () {
    File::put($this->path.'/theme.json', '"Lighthouse"');

    Theme::fromDirectory($this->path);
})->throws(InvalidArgumentException::class, 'must be an object');

it('finds files inside the theme', function () {
    File::put($this->path.'/theme.json', '{}');
    File::put($this->path.'/assets/theme.css', 'body { color: navy; }');

    $theme = Theme::fromDirectory($this->path);

    expect($theme->hasFile('assets/theme.css'))->toBeTrue()
        ->and($theme->hasFile('/assets/print.css'))->toBeFalse()
        ->and($theme->filePath('/assets/theme.css'))->toBe($this->path.'/assets/theme.css');
});
