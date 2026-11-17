<?php

use App\Verso\Editor\Http\Controllers\Admin\ConvertHtmlController;
use App\Verso\Editor\Http\Controllers\Admin\EditorSettingsController;
use Illuminate\Support\Facades\Route;

Route::prefix('editor')->name('editor.')->group(function () {
    Route::get('settings', [EditorSettingsController::class, 'edit'])->name('settings.edit');
    Route::put('settings', [EditorSettingsController::class, 'update'])->name('settings.update');
    Route::post('convert', ConvertHtmlController::class)->name('convert');
});
