<?php

use App\Verso\Editor\Http\Controllers\Admin\ConvertHtmlController;
use App\Verso\Editor\Http\Controllers\Admin\CustomCodeController;
use App\Verso\Editor\Http\Controllers\Admin\EditorSettingsController;
use Illuminate\Support\Facades\Route;

Route::prefix('editor')->name('editor.')->group(function () {
    Route::get('settings', [EditorSettingsController::class, 'edit'])->name('settings.edit');
    Route::put('settings', [EditorSettingsController::class, 'update'])->name('settings.update');
    Route::post('convert', ConvertHtmlController::class)->name('convert');
    Route::get('code', [CustomCodeController::class, 'edit'])->name('code.edit');
    Route::put('code', [CustomCodeController::class, 'update'])->name('code.update');
    Route::get('code/entries/{entry}', [CustomCodeController::class, 'showEntry'])->name('code.entry');
    Route::put('code/entries/{entry}', [CustomCodeController::class, 'updateEntry'])->name('code.entry.update');
});
