<?php

use App\Verso\Plugins\Events\PluginEnabled;
use App\Verso\Plugins\Listeners\RunPluginMigrations;
use App\Verso\Plugins\Plugin;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;

// Writes a small plugin folder with one migration in a temporary place.
function pluginWithMigration(): Plugin
{
    $path = storage_path('framework/testing/plugins/'.uniqid('bookshelf-', true));
    test()->pluginFolder = $path;
    File::ensureDirectoryExists($path.'/database/migrations');
    File::put($path.'/database/migrations/2026_11_17_190000_create_bookshelf_titles_table.php', <<<'PHP'
        <?php

        use Illuminate\Database\Migrations\Migration;
        use Illuminate\Database\Schema\Blueprint;
        use Illuminate\Support\Facades\Schema;

        return new class extends Migration
        {
            public function up(): void
            {
                Schema::create('bookshelf_titles', function (Blueprint $table) {
                    $table->id();
                    $table->string('title');
                });
            }

            public function down(): void
            {
                Schema::dropIfExists('bookshelf_titles');
            }
        };
        PHP);

    return new Plugin(slug: 'bookshelf', path: $path, manifest: null);
}

afterEach(function () {
    if (isset($this->pluginFolder)) {
        File::deleteDirectory($this->pluginFolder);
    }
});

it('points to the database migrations folder of the plugin', function () {
    $plugin = new Plugin(slug: 'bookshelf', path: '/srv/verso/plugins/bookshelf', manifest: null);

    expect($plugin->migrationsPath())->toBe('/srv/verso/plugins/bookshelf'.DIRECTORY_SEPARATOR.'database'.DIRECTORY_SEPARATOR.'migrations');
});

it('runs the plugin migrations when the plugin is enabled', function () {
    $plugin = pluginWithMigration();

    app(RunPluginMigrations::class)->handle(new PluginEnabled($plugin));

    expect(Schema::hasTable('bookshelf_titles'))->toBeTrue();
});

it('skips the migrations when the setting is off', function () {
    config(['verso.plugins.migrate_on_enable' => false]);

    app(RunPluginMigrations::class)->handle(new PluginEnabled(pluginWithMigration()));

    expect(Schema::hasTable('bookshelf_titles'))->toBeFalse();
});

it('does nothing for plugins without migrations', function () {
    $plugin = new Plugin(slug: 'quiet-plugin', path: storage_path('framework/testing/plugins/quiet-plugin'), manifest: null);

    app(RunPluginMigrations::class)->handle(new PluginEnabled($plugin));

    expect(Schema::hasTable('bookshelf_titles'))->toBeFalse();
});
