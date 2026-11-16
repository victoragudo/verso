<?php

use App\Verso\Site\Menus\MenuLocations;

it('starts with the locations from the config', function () {
    $locations = app(MenuLocations::class);

    expect($locations->all())->toBe(['primary' => 'Primary menu', 'footer' => 'Footer menu'])
        ->and($locations->has('primary'))->toBeTrue()
        ->and($locations->label('footer'))->toBe('Footer menu')
        ->and($locations->label('sidebar'))->toBeNull();
});

it('registers new locations', function () {
    $locations = new MenuLocations(['primary' => 'Primary menu']);
    $locations->register('social', 'Social links');

    expect($locations->toList())->toBe([
        ['name' => 'primary', 'label' => 'Primary menu'],
        ['name' => 'social', 'label' => 'Social links'],
    ]);
});
