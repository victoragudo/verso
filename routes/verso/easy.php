<?php

use App\Verso\Core\Enums\Capability;
use App\Verso\Easy\Http\Controllers\Admin\EasyStyleController;
use App\Verso\Easy\Http\Controllers\Admin\GuidedStartController;
use App\Verso\Easy\Http\Controllers\Admin\PageEditorController;
use App\Verso\Easy\Http\Controllers\Admin\SectionController;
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

    // The visual page editor. Each action checks that the user may change the entry.
    Route::get('pages/{entry}', [PageEditorController::class, 'edit'])->name('pages.edit');
    Route::post('pages/{entry}/frame', [PageEditorController::class, 'frame'])->name('pages.frame');
    Route::put('pages/{entry}', [PageEditorController::class, 'update'])->name('pages.update');
    Route::get('sections/{key}', [SectionController::class, 'build'])->name('sections.build')->where('key', '[a-z][a-z0-9-]*');
});
