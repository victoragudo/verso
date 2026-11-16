<?php

namespace App\Verso\Editor;

use App\Verso\Editor\Support\UrlSanitizer;
use Illuminate\Support\ServiceProvider;

// Boots the editor module: the block registry, the core blocks and the HTML renderer.
class EditorServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(UrlSanitizer::class, fn (): UrlSanitizer => new UrlSanitizer(
            array_values(array_map(strval(...), (array) config('verso.editor.allowed_url_schemes'))),
        ));
    }
}
