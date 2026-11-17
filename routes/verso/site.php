<?php

use App\Verso\Site\Http\Controllers\Admin\MenuController;
use App\Verso\Site\Http\Controllers\Admin\RedirectController;
use App\Verso\Site\Http\Controllers\Admin\SettingsController;
use Illuminate\Support\Facades\Route;

Route::prefix('site')->name('site.')->group(function () {
    Route::get('settings', [SettingsController::class, 'edit'])->name('settings.edit');
    Route::put('settings', [SettingsController::class, 'update'])->name('settings.update');

    Route::get('menus', [MenuController::class, 'index'])->name('menus.index');
    Route::get('menus/search', [MenuController::class, 'search'])->name('menus.search');
    Route::post('menus', [MenuController::class, 'store'])->name('menus.store');
    Route::put('menus/{menu}', [MenuController::class, 'update'])->name('menus.update');
    Route::put('menus/{menu}/items', [MenuController::class, 'items'])->name('menus.items');
    Route::delete('menus/{menu}', [MenuController::class, 'destroy'])->name('menus.destroy');

    Route::get('redirects', [RedirectController::class, 'index'])->name('redirects.index');
    Route::post('redirects', [RedirectController::class, 'store'])->name('redirects.store');
    Route::delete('redirects/{redirect}', [RedirectController::class, 'destroy'])->name('redirects.destroy');
});
