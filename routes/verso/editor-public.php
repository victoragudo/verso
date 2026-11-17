<?php

use App\Verso\Editor\Http\Controllers\CustomScriptController;
use Illuminate\Support\Facades\Route;

Route::get('verso-code/{scope}.js', CustomScriptController::class)
    ->where('scope', 'site|entry-[0-9]+')
    ->name('verso.custom-script');
