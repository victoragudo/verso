<?php

use App\Verso\Users\Http\Controllers\Admin\UserController;
use App\Verso\Users\Http\Controllers\Admin\UserInvitationController;
use Illuminate\Support\Facades\Route;

Route::prefix('users')->name('users.')->group(function () {
    Route::get('/', [UserController::class, 'index'])->name('index');
    Route::post('/', [UserController::class, 'store'])->name('store');
    Route::post('invite', [UserInvitationController::class, 'store'])->name('invite');
    Route::post('{user}/invitation', [UserInvitationController::class, 'resend'])->name('invitation.resend');
    Route::put('{user}/role', [UserController::class, 'updateRole'])->name('role');
    Route::delete('{user}', [UserController::class, 'destroy'])->name('destroy');
});
