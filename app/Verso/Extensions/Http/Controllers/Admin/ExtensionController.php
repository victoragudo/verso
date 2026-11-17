<?php

namespace App\Verso\Extensions\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Verso\Core\Enums\Capability;
use App\Verso\Extensions\Actions\StageRegistryPackage;
use App\Verso\Extensions\Actions\VerifyStagedPackage;
use App\Verso\Extensions\Enums\ExtensionKind;
use App\Verso\Extensions\Exceptions\ExtensionInstallFailed;
use App\Verso\Extensions\Exceptions\InvalidPackage;
use App\Verso\Extensions\Exceptions\StagedPackageNotFound;
use App\Verso\Extensions\ExtensionInstaller;
use App\Verso\Extensions\Registry\RegistryClient;
use App\Verso\Extensions\Registry\RegistryEntry;
use App\Verso\Extensions\Verification\VerificationSettings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

// Admin pages to upload, browse, review, install and remove plugins and themes.
class ExtensionController extends Controller
{
    // Tabs of the extensions page.
    protected const TABS = ['upload', 'browse'];

    public function index(Request $request, RegistryClient $registry, ExtensionInstaller $installer, VerificationSettings $verification): Response
    {
        $kinds = $this->allowedKinds($request);
        abort_if($kinds === [], 403);

        $tab = in_array($request->query('tab'), self::TABS, true) ? (string) $request->query('tab') : 'upload';

        return Inertia::render('admin/extensions/index', [
            'tab' => $tab,
            'kinds' => array_map(fn (ExtensionKind $kind): string => $kind->value, $kinds),
            'maxUploadKb' => (int) config('verso.extensions.max_upload_kb'),
            'registry' => $tab === 'browse' ? $this->registryData($registry, $installer, $kinds) : null,
            'verification' => [
                'blockHighRisk' => $verification->blocksHighRisk(),
                'canChange' => (bool) $request->user()?->can(Capability::ManageSettings->value),
                'sandbox' => (bool) config('verso.extensions.verification.sandbox.enabled'),
            ],
        ]);
    }

    // Turn the "block high risk plugins" setting on or off.
    public function updateSettings(Request $request, VerificationSettings $verification): RedirectResponse
    {
        Gate::authorize(Capability::ManageSettings->value);

        $data = $request->validate(['block_high_risk' => ['required', 'boolean']]);
        $verification->setBlocksHighRisk((bool) $data['block_high_risk']);

        Inertia::flash('toast', ['type' => 'success', 'message' => $data['block_high_risk'] ? 'High risk plugins are now blocked.' : 'High risk plugins can be installed after a confirmation.']);

        return back();
    }

    public function upload(Request $request, ExtensionInstaller $installer, VerifyStagedPackage $verify): RedirectResponse
    {
        $data = $request->validate([
            'kind' => ['required', 'string', 'in:'.implode(',', array_column(ExtensionKind::cases(), 'value'))],
            'package' => ['required', 'file', 'extensions:zip', 'max:'.(int) config('verso.extensions.max_upload_kb')],
        ]);

        $kind = ExtensionKind::from($data['kind']);
        Gate::authorize($kind->capability()->value);

        try {
            $staged = $installer->stage((string) $request->file('package')?->getRealPath(), $kind);
            $verify->handle($staged, $request->user()?->id);
        } catch (InvalidPackage $exception) {
            return back()->withErrors(['package' => implode("\n", $exception->errors)]);
        }

        return to_route('admin.extensions.review', $staged->token);
    }

    public function stageFromRegistry(Request $request, StageRegistryPackage $stage, VerifyStagedPackage $verify, string $kind, string $slug): RedirectResponse
    {
        $extensionKind = $this->kind($kind);

        try {
            $staged = $stage->handle($extensionKind, $slug);
            $verify->handle($staged, $request->user()?->id);
        } catch (ExtensionInstallFailed|InvalidPackage $exception) {
            return $this->failed($exception->getMessage());
        }

        return to_route('admin.extensions.review', $staged->token);
    }

    // The consent screen: package details, the permissions it asks for and the verification report.
    public function review(Request $request, ExtensionInstaller $installer, VerifyStagedPackage $verify, VerificationSettings $settings, string $token): Response|RedirectResponse
    {
        try {
            $staged = $installer->staged($token);
            Gate::authorize($staged->package->kind->capability()->value);
            $verification = $verify->handle($staged, $request->user()?->id);
        } catch (StagedPackageNotFound|InvalidPackage $exception) {
            return $this->failed($exception->getMessage());
        }

        return Inertia::render('admin/extensions/review', [
            'staged' => $staged->toArray(),
            'capabilities' => $this->capabilityLabels(),
            'verification' => $verification?->toReportArray(),
            'blockHighRisk' => $settings->blocksHighRisk(),
        ]);
    }

    // Install after consent. High risk plugins need the slug typed again, unless they are blocked.
    public function install(Request $request, ExtensionInstaller $installer, VerifyStagedPackage $verify, VerificationSettings $settings, string $token): RedirectResponse
    {
        $activate = $request->boolean('activate');

        try {
            $staged = $installer->staged($token);
            Gate::authorize($staged->package->kind->capability()->value);
            $verification = $verify->handle($staged, $request->user()?->id);
            $problem = $verification?->installProblem($request->string('confirm_slug')->toString(), $settings->blocksHighRisk());

            if ($problem !== null) {
                return back()->withErrors(['confirm_slug' => $problem]);
            }

            $result = $installer->install($token, $activate);
        } catch (StagedPackageNotFound|InvalidPackage|ExtensionInstallFailed $exception) {
            return $this->failed($exception->getMessage());
        }

        $verification?->markInstalled();
        Inertia::flash('toast', ['type' => 'success', 'message' => $result->message()]);

        return to_route($result->kind === ExtensionKind::Plugin ? 'admin.plugins.index' : 'admin.themes.index');
    }

    public function discard(ExtensionInstaller $installer, string $token): RedirectResponse
    {
        abort_if($this->allowedKinds(request()) === [], 403);

        $installer->discard($token);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'The upload was discarded.']);

        return to_route('admin.extensions.index');
    }

    // Disable and delete a plugin, or delete a theme that is not in use.
    // "delete_data" (true or false) says whether the tables and settings go too. The default keeps them.
    public function remove(Request $request, ExtensionInstaller $installer, string $kind, string $slug): RedirectResponse
    {
        $extensionKind = $this->kind($kind);
        $deleteData = $request->validate(['delete_data' => ['sometimes', 'boolean']])['delete_data'] ?? false;

        try {
            $installer->remove($extensionKind, $slug, (bool) $deleteData);
        } catch (ExtensionInstallFailed $exception) {
            Inertia::flash('toast', ['type' => 'error', 'message' => $exception->getMessage()]);

            return back();
        }

        $message = "The {$extensionKind->value} \"{$slug}\" was removed".($deleteData ? ' with its data.' : '. Its data was kept.');
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return back();
    }

    // Read the kind from the URL and check the user may manage it.
    protected function kind(string $value): ExtensionKind
    {
        $kind = ExtensionKind::tryFrom($value) ?? abort(404);
        Gate::authorize($kind->capability()->value);

        return $kind;
    }

    /**
     * @return list<ExtensionKind>
     */
    protected function allowedKinds(Request $request): array
    {
        return array_values(array_filter(
            ExtensionKind::cases(),
            fn (ExtensionKind $kind): bool => (bool) $request->user()?->can($kind->capability()->value),
        ));
    }

    /**
     * @param  list<ExtensionKind>  $kinds
     * @return array<string, mixed>
     */
    protected function registryData(RegistryClient $registry, ExtensionInstaller $installer, array $kinds): array
    {
        try {
            $entries = array_values(array_filter($registry->entries(), fn (RegistryEntry $entry): bool => in_array($entry->kind, $kinds, true)));
            $error = null;
        } catch (ExtensionInstallFailed $exception) {
            $entries = [];
            $error = $exception->getMessage();
        }

        return [
            'configured' => $registry->isConfigured(),
            'error' => $error,
            'entries' => array_map(fn (RegistryEntry $entry): array => [
                ...$entry->toArray(),
                'installedVersion' => $installer->installedVersion($entry->kind, $entry->slug),
            ], $entries),
        ];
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

    protected function failed(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

        return to_route('admin.extensions.index');
    }
}
