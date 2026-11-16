<?php

use App\Verso\Plugins\Http\Controllers\Admin\PluginController;
use Illuminate\Support\Facades\Route;

Route::prefix('plugins')->name('plugins.')->middleware('can:manage_plugins')->group(function () {
    Route::get('/', [PluginController::class, 'index'])->name('index');
    Route::post('{plugin}/enable', [PluginController::class, 'enable'])->name('enable');
    Route::post('{plugin}/disable', [PluginController::class, 'disable'])->name('disable');
});
