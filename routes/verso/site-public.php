<?php

use App\Verso\Site\Http\Controllers\RobotsController;
use App\Verso\Site\Http\Controllers\SitemapController;
use Illuminate\Support\Facades\Route;

Route::get('sitemap.xml', [SitemapController::class, 'index'])->name('sitemap.index');
Route::get('sitemap-{sitemap}.xml', [SitemapController::class, 'show'])->where('sitemap', '[a-z0-9_-]+')->name('sitemap.show');
Route::get('robots.txt', RobotsController::class)->name('robots');
