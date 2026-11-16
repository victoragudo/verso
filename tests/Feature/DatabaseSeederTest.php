<?php

use App\Models\User;
use App\Verso\Content\Enums\EntryStatus;
use App\Verso\Content\Models\Entry;
use App\Verso\Content\Models\Term;
use App\Verso\Core\Enums\Role;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Hash;

beforeEach(function () {
    $this->seed(DatabaseSeeder::class);
});

it('creates the admin user', function () {
    $admin = User::firstWhere('email', 'admin@verso.test');

    expect($admin->role)->toBe(Role::Admin)
        ->and(Hash::check('password', $admin->password))->toBeTrue()
        ->and($admin->email_verified_at)->not->toBeNull();
});

it('creates twelve posts and four pages', function () {
    expect(Entry::ofType('post')->count())->toBe(12)
        ->and(Entry::ofType('page')->count())->toBe(4)
        ->and(Entry::ofType('post')->published()->count())->toBe(10)
        ->and(Entry::where('status', EntryStatus::Scheduled)->count())->toBe(1)
        ->and(Entry::where('status', EntryStatus::Draft)->count())->toBe(1);
});

it('creates categories and tags and links them to posts', function () {
    expect(Term::inTaxonomy('category')->count())->toBe(4)
        ->and(Term::inTaxonomy('tag')->count())->toBe(8)
        ->and(Entry::firstWhere('slug', 'a-slow-weekend-in-porto')->terms->pluck('name')->sort()->values()->all())
        ->toBe(['Photography', 'Portugal', 'Travel']);
});

it('nests the team page under about', function () {
    expect(Entry::firstWhere('slug', 'our-team')->path())->toBe('/about/our-team');
});

it('gives every post real paragraph blocks', function () {
    Entry::ofType('post')->each(function (Entry $entry) {
        expect($entry->blocks)->not->toBeEmpty()
            ->and($entry->blocks[0]['type'])->toBe('paragraph');
    });
});
