<?php

namespace App\Verso\Fields;

use App\Verso\Editor\Support\HtmlSanitizer;
use App\Verso\Fields\Json\FieldGroupJson;
use App\Verso\Fields\Values\FieldValidator;
use App\Verso\Theme\ThemeManager;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Support\ServiceProvider;
use Throwable;

// Boots custom fields: field groups, entry values, the builder pages and theme helpers.
class FieldsServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(FieldGroupRegistry::class, function (Application $app): FieldGroupRegistry {
            $registry = new FieldGroupRegistry($app->make(FieldGroupJson::class));
            $registry->addFolder(fn (): ?string => $this->themeFolder($app));

            return $registry;
        });
        $this->app->bind(FieldValidator::class, fn (Application $app): FieldValidator => new FieldValidator(
            sanitizer: $app->make(HtmlSanitizer::class),
            textMax: (int) config('verso.fields.text_max'),
            textareaMax: (int) config('verso.fields.textarea_max'),
            maxRows: (int) config('verso.fields.max_rows'),
        ));
    }

    // The JSON folder of the active theme, when the theme system is ready.
    protected function themeFolder(Application $app): ?string
    {
        try {
            return $app->make(ThemeManager::class)->active()->filePath((string) config('verso.fields.json_folder'));
        } catch (Throwable) {
            return null;
        }
    }
}
