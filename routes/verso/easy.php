<?php

use App\Verso\Core\Enums\Capability;
use App\Verso\Easy\Http\Controllers\Admin\EasyStyleController;
use App\Verso\Easy\Http\Controllers\Admin\GuidedStartController;
use Illuminate\Support\Facades\Route;

Route::prefix('easy')->name('easy.')->group(function () {
    Route::middleware('can:'.Capability::ManageSettings->value)->group(function () {
        Route::get('start', [GuidedStartController::class, 'show'])->name('start');
        Route::post('start', [GuidedStartController::class, 'store'])->name('start.store');
    });

    Route::middleware('can:'.Capability::ManageThemes->value)->group(function () {
        Route::get('style', [EasyStyleController::class, 'show'])->name('style');
        Route::put('style', [EasyStyleController::class, 'update'])->name('style.update');
    });
});
