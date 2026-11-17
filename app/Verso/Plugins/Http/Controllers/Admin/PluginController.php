<?php

namespace App\Verso\Plugins\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Verso\Core\Admin\AdminNav;
use App\Verso\Core\Enums\Capability;
use App\Verso\Extensions\Actions\VerifyInstalledPlugin;
use App\Verso\Extensions\Enums\ExtensionKind;
use App\Verso\Extensions\ExtensionInstaller;
use App\Verso\Extensions\Http\Presenters\ExtensionsPageProps;
use App\Verso\Extensions\Models\PluginVerification;
use App\Verso\Plugins\Actions\DisablePlugin;
use App\Verso\Plugins\Actions\EnablePlugin;
use App\Verso\Plugins\Admin\PluginNavPlacement;
use App\Verso\Plugins\Exceptions\PluginCannotBeEnabled;
use App\Verso\Plugins\Exceptions\PluginNotFound;
use App\Verso\Plugins\Plugin;
use App\Verso\Plugins\PluginManager;
use App\Verso\Theme\Theme;
use App\Verso\Theme\ThemeManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

// Admin pages to list plugins, show one with its verification report, and turn them on or off.
class PluginController extends Controller
{
    // Tabs of the Plugins and themes page.
    public const TABS = ['plugins', 'themes', 'add', 'browse'];

    // One page for plugins and themes: installed plugins, installed themes, upload and the registry.
    public function index(Request $request, PluginManager $plugins, ExtensionInstaller $installer, ExtensionsPageProps $extensions, ThemeManager $themes): Response
    {
        $user = $request->user();
        $canThemes = (bool) $user?->can(Capability::ManageThemes->value);
        $tabs = array_values(array_filter(self::TABS, fn (string $tab): bool => $tab !== 'themes' || $canThemes));
        $tab = in_array($request->query('tab'), $tabs, true) ? (string) $request->query('tab') : 'plugins';
        $risks = $this->latestRisks();

        return Inertia::render('admin/plugins/index', [
            'tab' => $tab,
            'tabs' => $tabs,
            'plugins' => array_map(fn (Plugin $plugin): array => [
                ...$plugin->toArray(),
                'removable' => $installer->removalProblem(ExtensionKind::Plugin, $plugin->slug) === null,
                'risk' => $risks[$plugin->slug] ?? null,
                'location' => $this->location($plugin),
            ], $plugins->all()),
            'themes' => $tab === 'themes' ? $this->themes($themes, $installer) : [],
            'add' => in_array($tab, ['add', 'browse'], true) ? $extensions->add($user) : null,
            'registry' => $tab === 'browse' ? $extensions->browse($user) : null,
            'capabilities' => Capability::labels(),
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
            'capabilities' => Capability::labels(),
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

    public function enable(EnablePlugin $enablePlugin, PluginNavPlacement $placement, string $plugin): RedirectResponse
    {
        try {
            $enabled = $enablePlugin->handle($plugin);
        } catch (PluginNotFound) {
            abort(404);
        } catch (PluginCannotBeEnabled $exception) {
            Inertia::flash('toast', ['type' => 'error', 'message' => $exception->getMessage()]);

            return back();
        }

        $name = $enabled->manifest->name ?? $plugin;
        $location = $placement->location($enabled);

        // Tell the user where to find the plugin. The sidebar shows the item for a moment.
        Inertia::flash('toast', $location === null
            ? ['type' => 'success', 'message' => $name.' enabled.']
            : [
                'type' => 'success',
                'message' => $name.' is ready. You will find it in '.implode(' > ', $location['path']).'.',
                'action' => ['label' => 'Open', 'navKey' => $location['key']],
            ]);

        if ($location !== null) {
            Inertia::flash('navHighlight', $location['key']);
        }

        return back();
    }

    /**
     * Where an enabled plugin is in the sidebar, like "Tools > Shop", with a link when the page exists.
     *
     * @return array{path: list<string>, key: string, href: string|null}|null
     */
    protected function location(Plugin $plugin): ?array
    {
        $location = app(PluginNavPlacement::class)->location($plugin);

        if ($location === null) {
            return null;
        }

        $row = $plugin->enabled ? collect(AdminNav::forUser(request()->user()))->firstWhere('key', $location['key']) : null;

        return [...$location, 'href' => is_array($row) ? $row['href'] : null];
    }

    /**
     * Installed themes for the "Installed themes" tab.
     *
     * @return list<array<string, mixed>>
     */
    protected function themes(ThemeManager $themes, ExtensionInstaller $installer): array
    {
        $active = $themes->active()->slug;

        return array_values(array_map(fn (Theme $theme): array => [
            'slug' => $theme->slug,
            'name' => $theme->name,
            'version' => $theme->version,
            'description' => $theme->description,
            'parentName' => $theme->parent === null ? null : $themes->find($theme->parent)?->name,
            'active' => $theme->slug === $active,
            'removable' => $installer->removalProblem(ExtensionKind::Theme, $theme->slug) === null,
        ], $themes->all()));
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
