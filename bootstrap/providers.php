<?php

use App\Providers\AppServiceProvider;
use App\Providers\FortifyServiceProvider;
use App\Verso\Content\ContentServiceProvider;
use App\Verso\Core\CoreServiceProvider;

return [
    AppServiceProvider::class,
    FortifyServiceProvider::class,
    CoreServiceProvider::class,
    ContentServiceProvider::class,
];
