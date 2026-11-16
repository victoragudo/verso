<?php

use App\Providers\AppServiceProvider;
use App\Providers\FortifyServiceProvider;
use App\Verso\Comments\CommentsServiceProvider;
use App\Verso\Content\ContentServiceProvider;
use App\Verso\Core\CoreServiceProvider;
use App\Verso\Editor\EditorServiceProvider;
use App\Verso\Media\MediaServiceProvider;
use App\Verso\Site\SiteServiceProvider;
use App\Verso\Users\UsersServiceProvider;
use App\Verso\Plugins\PluginsServiceProvider;
use App\Verso\Importer\ImporterServiceProvider;
use App\Verso\Theme\ThemeServiceProvider;

return [
    AppServiceProvider::class,
    FortifyServiceProvider::class,
    CoreServiceProvider::class,
    ContentServiceProvider::class,
    EditorServiceProvider::class,
    MediaServiceProvider::class,
    SiteServiceProvider::class,
    UsersServiceProvider::class,
    CommentsServiceProvider::class,
    PluginsServiceProvider::class,
    ImporterServiceProvider::class,
    ThemeServiceProvider::class,
];
