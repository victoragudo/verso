<?php

namespace App\Verso\Plugins\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Verso\Core\Enums\Capability;
use App\Verso\Extensions\Enums\ExtensionKind;
use App\Verso\Extensions\ExtensionInstaller;
use App\Verso\Plugins\Actions\DisablePlugin;
use App\Verso\Plugins\Actions\EnablePlugin;
use App\Verso\Plugins\Exceptions\PluginCannotBeEnabled;
use App\Verso\Plugins\Exceptions\PluginNotFound;
use App\Verso\Plugins\Plugin;
use App\Verso\Plugins\PluginManager;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

// Admin page to list plugins and turn them on or off.
class PluginController extends Controller
{
    public function index(PluginManager $plugins, ExtensionInstaller $installer): Response
    {
        return Inertia::render('admin/plugins/index', [
            'plugins' => array_map(fn (Plugin $plugin): array => [
                ...$plugin->toArray(),
                'removable' => $installer->removalProblem(ExtensionKind::Plugin, $plugin->slug) === null,
            ], $plugins->all()),
            'capabilities' => array_combine(
                array_column(Capability::cases(), 'value'),
                array_map(fn (Capability $capability): string => ucfirst(str_replace('_', ' ', $capability->value)), Capability::cases()),
            ),
            'versoVersion' => (string) config('verso.version'),
        ]);
    }

    public function enable(EnablePlugin $enablePlugin, string $plugin): RedirectResponse
    {
        try {
            $enabled = $enablePlugin->handle($plugin);
        } catch (PluginNotFound) {
            abort(404);
        } catch (PluginCannotBeEnabled $exception) {
            Inertia::flash('toast', ['type' => 'error', 'message' => $exception->getMessage()]);

            return back();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => ($enabled->manifest->name ?? $plugin).' enabled.']);

        return back();
    }

    public function disable(DisablePlugin $disablePlugin, string $plugin): RedirectResponse
    {
        try {
            $disabled = $disablePlugin->handle($plugin);
        } catch (PluginNotFound) {
            abort(404);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => ($disabled->manifest->name ?? $plugin).' disabled.']);

        return back();
    }
}
