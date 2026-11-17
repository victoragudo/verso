<?php

use App\Models\User;
use App\Verso\Content\Models\Entry;
use App\Verso\Plugins\PluginManager;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\AiAssistantFixtures as Ai;
use Tests\Support\PluginFixtures;
use Verso\Plugins\AiAssistant\AiSettings;

it('shares the assistant with editors on the entry editor', function () {
    Ai::enable();
    $editor = User::factory()->editor()->create();
    $entry = Entry::factory()->create(['type' => 'post', 'title' => 'Night ferries of the Bosphorus']);

    $this->actingAs($editor)
        ->get(route('admin.entries.edit', ['contentType' => 'post', 'entry' => $entry->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/content/entries/edit')
            ->where('aiAssistant.ready', true)
            ->where('aiAssistant.settingsUrl', null)
            ->where('aiAssistant.endpoints.outline', route('admin.ai-assistant.actions.outline'))
            ->where('aiAssistant.endpoints.altText', route('admin.ai-assistant.actions.alt-text'))
            ->where('aiAssistant.endpoints.translate', route('admin.ai-assistant.actions.translate'))
            ->where('aiAssistant.locales.0', ['code' => 'en', 'name' => 'English'])
            ->where('aiAssistant.locales.1', ['code' => 'es', 'name' => 'Spanish']));
});

it('shares the assistant on the new entry page and links admins to the settings', function () {
    Ai::enable();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.entries.create', 'post'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('aiAssistant.ready', true)
            ->where('aiAssistant.settingsUrl', route('admin.ai-assistant.index')));
});

it('says the assistant is not ready without an API key', function () {
    Ai::enable(withKey: false);

    $this->actingAs(User::factory()->editor()->create())
        ->get(route('admin.entries.create', 'post'))
        ->assertInertia(fn (Assert $page) => $page->where('aiAssistant.ready', false));
});

it('hides the assistant from authors', function () {
    Ai::enable();

    $this->actingAs(User::factory()->author()->create())
        ->get(route('admin.entries.create', 'post'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('aiAssistant', null));
});

it('does not share the assistant on other admin pages', function () {
    Ai::enable();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.entries.index', 'post'))
        ->assertInertia(fn (Assert $page) => $page->where('aiAssistant', null));
});

it('does not share anything while the plugin is off', function () {
    PluginFixtures::use(base_path('plugins'));

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.entries.create', 'post'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->missing('aiAssistant'));
});

it('says the assistant is not ready once the plugin is turned off', function () {
    Ai::enable();
    app(PluginManager::class)->disable('ai-assistant');

    expect(app(AiSettings::class)->hasApiKey())->toBeTrue();

    $this->actingAs(User::factory()->editor()->create())
        ->get(route('admin.entries.create', 'post'))
        ->assertInertia(fn (Assert $page) => $page->where('aiAssistant.ready', false));
});
