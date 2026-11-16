<?php

namespace App\Verso\Plugins\Console;

use Illuminate\Support\Str;

// Creates a new theme folder with theme.json and the required Blade views.
class MakeThemeCommand extends StubCommand
{
    // Views every theme must have, mapped to their stub.
    protected const VIEWS = [
        'layouts/app' => 'theme.layout',
        'home' => 'theme.home',
        'entry' => 'theme.entry',
        'archive' => 'theme.archive',
        'taxonomy' => 'theme.taxonomy',
        'search' => 'theme.search',
        '404' => 'theme.404',
    ];

    protected $signature = 'verso:make-theme
        {name : Name of the theme, like "Harbor"}
        {--description= : One line about the theme}
        {--author= : Author of the theme}
        {--force : Replace files that already exist}';

    protected $description = 'Create a new Verso theme from stubs';

    public function handle(): int
    {
        $name = trim((string) $this->argument('name'));
        $slug = Str::slug($name);

        if ($slug === '') {
            $this->components->error('Give the theme a name with letters or numbers.');

            return self::FAILURE;
        }

        $folder = rtrim((string) config('verso.generators.themes_path'), DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR.$slug;
        $replacements = [
            'name' => $name,
            'slug' => $slug,
            'description' => (string) ($this->option('description') ?? "The {$name} theme for Verso."),
            'author' => (string) ($this->option('author') ?? ''),
        ];

        if (! $this->writeFile($folder.'/theme.json', $this->renderStub('theme.manifest', $replacements))) {
            return self::FAILURE;
        }

        foreach (self::VIEWS as $view => $stub) {
            if (! $this->writeFile($folder."/views/{$view}.blade.php", $this->renderStub($stub, $replacements))) {
                return self::FAILURE;
            }
        }

        $this->components->info("Theme {$name} created in ".$this->relative($folder).'.');

        return self::SUCCESS;
    }
}
