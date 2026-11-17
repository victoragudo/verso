<?php

use App\Verso\Editor\Builder\EditorManifest;
use App\Verso\Editor\Builder\StylePropertyRegistry;
use App\Verso\Editor\Styles\BlockStyleCompiler;
use App\Verso\Editor\Styles\BlockStyleSchema;

// The editor canvas makes the same CSS in TypeScript (resources/js/builder/style-css.ts). Both read this file.
function sharedStyleFixture(): array
{
    return json_decode((string) file_get_contents(dirname(__DIR__, 3).'/Fixtures/block-styles.json'), true, flags: JSON_THROW_ON_ERROR);
}

it('lists the same style options as the schema', function () {
    expect(sharedStyleFixture()['options'])->toBe(array_map(fn (array $option): array => $option, BlockStyleSchema::OPTIONS));
});

it('sends the CSS property of every option to the editor', function () {
    $sent = array_column(app(StylePropertyRegistry::class)->toArray(), 'css', 'path');

    expect($sent)->toBe(array_map(fn (array $option): string => $option[0], BlockStyleSchema::OPTIONS));
});

it('compiles every shared case to the expected rules', function (array $case) {
    $fixture = sharedStyleFixture();
    $compiler = new BlockStyleCompiler(new BlockStyleSchema, $fixture['breakpoints'], $fixture['customCssMax']);
    $style = $compiler->compile($case['attrs']);

    expect($style === null ? null : str_replace($style->class, 'vs-x', $style->css))->toBe($case['css']);
})->with(fn (): array => collect(sharedStyleFixture()['cases'])->mapWithKeys(fn (array $case): array => [$case['name'] => [$case]])->all());

it('sends the custom CSS limit to the editor', function () {
    config(['verso.editor.custom_css_max' => 1500]);

    expect(app(EditorManifest::class)->for(null)['customCssMax'])->toBe(1500);
});
