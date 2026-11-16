<?php

use App\Verso\Content\ContentTypeRegistry;
use App\Verso\Content\TaxonomyRegistry;
use App\Verso\Theme\Http\Controllers\ArchiveController;
use App\Verso\Theme\Http\Controllers\EntryController;
use App\Verso\Theme\Http\Controllers\FeedController;
use App\Verso\Theme\Http\Controllers\HomeController;
use App\Verso\Theme\Http\Controllers\SearchController;
use App\Verso\Theme\Http\Controllers\TermController;
use Illuminate\Support\Facades\Route;

// Public site routes. The order matters: the page catch-all must stay last.
// It is also a fallback route, so Laravel tries it after every other route.

Route::get('/', HomeController::class)->name('home');

foreach (app(ContentTypeRegistry::class)->all() as $type) {
    $base = trim($type->routeBase, '/');

    if ($base === '') {
        continue;
    }

    if ($type->hasArchive) {
        Route::get($base, ArchiveController::class)
            ->defaults('contentType', $type->name)
            ->name("theme.archive.{$type->name}");
    }

    Route::get($base.'/{path}', [EntryController::class, 'show'])
        ->where('path', '.+')
        ->defaults('contentType', $type->name)
        ->name("theme.entry.{$type->name}");
}

foreach (app(TaxonomyRegistry::class)->all() as $taxonomy) {
    $base = trim($taxonomy->routeBase, '/');

    if ($base === '') {
        continue;
    }

    Route::get($base.'/{slug}', TermController::class)
        ->defaults('taxonomy', $taxonomy->name)
        ->name("theme.term.{$taxonomy->name}");
}

Route::get('search', SearchController::class)->name('theme.search');
Route::get('feed', FeedController::class)->name('theme.feed');

Route::get('{path}', [EntryController::class, 'page'])
    ->where('path', '.+')
    ->fallback()
    ->name('theme.page');
