<?php

use App\Verso\Core\Enums\Capability;
use App\Verso\Easy\Http\Controllers\Admin\GuidedStartController;
use Illuminate\Support\Facades\Route;

Route::prefix('easy')->name('easy.')->middleware('can:'.Capability::ManageSettings->value)->group(function () {
    Route::get('start', [GuidedStartController::class, 'show'])->name('start');
    Route::post('start', [GuidedStartController::class, 'store'])->name('start.store');
});
