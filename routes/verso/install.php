<?php

use App\Verso\Install\Http\Controllers\InstallController;
use Illuminate\Support\Facades\Route;

Route::get('/', [InstallController::class, 'show'])->name('show');
Route::post('/', [InstallController::class, 'store'])->name('store');
