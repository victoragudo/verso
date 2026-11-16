<?php

use App\Verso\Content\Models\Entry;
use App\Verso\Plugins\Blocks\PluginBlockRegistry;
use App\Verso\Plugins\Contracts\PluginBlock;

function weatherBlock(string $label = 'Weather'): PluginBlock
{
    return new class($label) implements PluginBlock
    {
        public function __construct(protected string $title) {}

        public function name(): string
        {
            return 'weather';
        }

        public function label(): string
        {
            return $this->title;
        }

        public function render(array $block, ?Entry $entry = null): string
        {
            return '<p>Sunny in '.e((string) ($block['attrs']['city'] ?? 'Lisbon')).'</p>';
        }
    };
}

it('registers and finds blocks', function () {
    $registry = new PluginBlockRegistry;
    $registry->register(weatherBlock());

    expect($registry->has('weather'))->toBeTrue()
        ->and($registry->has('poll'))->toBeFalse()
        ->and($registry->find('weather')?->label())->toBe('Weather')
        ->and($registry->find('poll'))->toBeNull()
        ->and(array_keys($registry->all()))->toBe(['weather']);
});

it('replaces a block with the same name', function () {
    $registry = new PluginBlockRegistry;
    $registry->register(weatherBlock());
    $registry->register(weatherBlock('Forecast'));

    expect($registry->toArray())->toBe([['name' => 'weather', 'label' => 'Forecast']]);
});
