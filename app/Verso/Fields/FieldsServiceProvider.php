<?php

namespace App\Verso\Fields;

use App\Verso\Editor\Support\HtmlSanitizer;
use App\Verso\Fields\Values\FieldValidator;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Support\ServiceProvider;

// Boots custom fields: field groups, entry values, the builder pages and theme helpers.
class FieldsServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(FieldValidator::class, fn (Application $app): FieldValidator => new FieldValidator(
            sanitizer: $app->make(HtmlSanitizer::class),
            textMax: (int) config('verso.fields.text_max'),
            textareaMax: (int) config('verso.fields.textarea_max'),
            maxRows: (int) config('verso.fields.max_rows'),
        ));
    }
}
