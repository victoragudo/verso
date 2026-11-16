<?php

use App\Verso\Content\Models\Entry;
use App\Verso\Editor\BlockRenderer;
use App\Verso\Editor\Support\BlockData;
use App\Verso\Plugins\Blocks\PluginBlockAdapter;
use App\Verso\Plugins\Contracts\PluginBlock;

function tideTableBlock(): PluginBlock
{
    return new class implements PluginBlock
    {
        public function name(): string
        {
            return 'tide-table';
        }

        public function label(): string
        {
            return 'Tide table';
        }

        public function render(array $block, ?Entry $entry = null): string
        {
            return '<p>High tide in '.e((string) ($block['attrs']['port'] ?? '')).' at '.e((string) ($block['attrs']['time'] ?? '')).'</p>';
        }
    };
}

it('uses the plugin block name and safe defaults', function () {
    $adapter = new PluginBlockAdapter(tideTableBlock());

    expect($adapter->name())->toBe('tide-table')
        ->and($adapter->rules())->toBe([])
        ->and($adapter->acceptsChild('paragraph'))->toBeFalse()
        ->and($adapter->capability())->toBeNull();
});

it('passes the block data to the plugin renderer', function () {
    $adapter = new PluginBlockAdapter(tideTableBlock());
    $block = BlockData::from(['id' => 'b_tide1', 'type' => 'tide-table', 'attrs' => ['port' => 'Cascais', 'time' => '14:32']]);

    expect($adapter->render($block, app(BlockRenderer::class)))->toBe('<p>High tide in Cascais at 14:32</p>');
});
