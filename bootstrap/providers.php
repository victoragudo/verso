<?php

use App\Providers\AppServiceProvider;
use App\Providers\FortifyServiceProvider;
use App\Verso\Content\ContentServiceProvider;
use App\Verso\Core\CoreServiceProvider;
use App\Verso\Theme\ThemeServiceProvider;

return [
    AppServiceProvider::class,
    FortifyServiceProvider::class,
    CoreServiceProvider::class,
    ContentServiceProvider::class,
    ThemeServiceProvider::class,
];
