<?php

namespace App\Verso\Plugins\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Verso\Core\Enums\Capability;
use App\Verso\Extensions\Actions\VerifyInstalledPlugin;
use App\Verso\Extensions\Enums\ExtensionKind;
use App\Verso\Extensions\ExtensionInstaller;
use App\Verso\Extensions\Models\PluginVerification;
use App\Verso\Plugins\Actions\DisablePlugin;
use App\Verso\Plugins\Actions\EnablePlugin;
use App\Verso\Plugins\Exceptions\PluginCannotBeEnabled;
use App\Verso\Plugins\Exceptions\PluginNotFound;
use App\Verso\Plugins\Plugin;
use App\Verso\Plugins\PluginManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

// Admin pages to list plugins, show one with its verification report, and turn them on or off.
class PluginController extends Controller
{
    public function index(PluginManager $plugins, ExtensionInstaller $installer): Response
    {
        $risks = $this->latestRisks();

        return Inertia::render('admin/plugins/index', [
            'plugins' => array_map(fn (Plugin $plugin): array => [
                ...$plugin->toArray(),
                'removable' => $installer->removalProblem(ExtensionKind::Plugin, $plugin->slug) === null,
                'risk' => $risks[$plugin->slug] ?? null,
            ], $plugins->all()),
            'capabilities' => $this->capabilityLabels(),
            'versoVersion' => (string) config('verso.version'),
        ]);
    }

    // One plugin with its details and its newest verification report.
    public function show(PluginManager $plugins, ExtensionInstaller $installer, string $plugin): Response
    {
        $found = $plugins->find($plugin) ?? abort(404);

        return Inertia::render('admin/plugins/show', [
            'plugin' => [
                ...$found->toArray(),
                'removable' => $installer->removalProblem(ExtensionKind::Plugin, $found->slug) === null,
                'network' => $found->manifest !== null ? $found->manifest->network : [],
            ],
            'verification' => PluginVerification::latestFor($found->slug)?->toReportArray(),
            'capabilities' => $this->capabilityLabels(),
            'versoVersion' => (string) config('verso.version'),
        ]);
    }

    // Run the checks again on the installed files.
    public function verify(Request $request, VerifyInstalledPlugin $verify, string $plugin): RedirectResponse
    {
        try {
            $verification = $verify->handle($plugin, $request->user()?->id);
        } catch (PluginNotFound) {
            abort(404);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Checks finished: '.strtolower($verification->risk->label()).'.']);

        return to_route('admin.plugins.show', $plugin);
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

    /**
     * Risk level of the newest report of each plugin.
     *
     * @return array<string, string>
     */
    protected function latestRisks(): array
    {
        return PluginVerification::query()
            ->whereIn('id', PluginVerification::query()->selectRaw('max(id)')->groupBy('slug'))
            ->get(['slug', 'risk'])
            ->mapWithKeys(fn (PluginVerification $verification): array => [$verification->slug => $verification->risk->value])
            ->all();
    }

    /**
     * @return array<string, string>
     */
    protected function capabilityLabels(): array
    {
        return array_combine(
            array_column(Capability::cases(), 'value'),
            array_map(fn (Capability $capability): string => ucfirst(str_replace('_', ' ', $capability->value)), Capability::cases()),
        );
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
