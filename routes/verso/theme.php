<?php

use App\Verso\Theme\Http\Controllers\Admin\ThemeController;
use Illuminate\Support\Facades\Route;

Route::prefix('themes')->name('themes.')->group(function () {
    Route::get('/', [ThemeController::class, 'index'])->name('index');
    Route::post('cache/clear', [ThemeController::class, 'clearCache'])->name('cache.clear');
    Route::post('{theme}/activate', [ThemeController::class, 'activate'])->name('activate');
});
