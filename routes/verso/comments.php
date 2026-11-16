<?php

use App\Verso\Comments\Http\Controllers\Admin\CommentBulkController;
use App\Verso\Comments\Http\Controllers\Admin\CommentController;
use Illuminate\Support\Facades\Route;

Route::prefix('comments')->name('comments.')->group(function () {
    Route::get('/', [CommentController::class, 'index'])->name('index');
    Route::post('bulk', CommentBulkController::class)->name('bulk');
});
