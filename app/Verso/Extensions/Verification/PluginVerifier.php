<?php

namespace App\Verso\Extensions\Verification;

use App\Verso\Extensions\Verification\Checks\CompatibilityCheck;
use App\Verso\Extensions\Verification\Checks\PermissionCheck;
use App\Verso\Extensions\Verification\Enums\Severity;
use App\Verso\Extensions\Verification\Sandbox\SandboxResult;
use App\Verso\Extensions\Verification\Sandbox\SandboxRunner;
use App\Verso\Extensions\Verification\Scanners\AssetScanner;
use App\Verso\Extensions\Verification\Scanners\PhpScanner;
use App\Verso\Plugins\Exceptions\InvalidManifest;
use App\Verso\Plugins\PluginManifest;
use Illuminate\Support\Number;
use JsonException;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use SplFileInfo;

// Runs every check on an unpacked plugin folder and builds the report.
class PluginVerifier
{
    // Folders that are never scanned.
    protected const SKIPPED_FOLDERS = ['node_modules', '.git'];

    protected const BLADE_SUFFIX = '.blade.php';

    /**
     * @param  list<string>  $scriptExtensions
     */
    public function __construct(
        protected PhpScanner $php,
        protected AssetScanner $assets,
        protected PermissionCheck $permissions,
        protected CompatibilityCheck $compatibility,
        protected SandboxRunner $sandbox,
        protected int $maxFileBytes,
        protected array $scriptExtensions,
    ) {}

    // Check the plugin in $path. $withSandbox false skips booting it in a separate process.
    public function verify(string $path, bool $withSandbox = true): VerificationReport
    {
        $path = rtrim($path, '/\\');
        $manifestFile = $path.DIRECTORY_SEPARATOR.config('verso.plugins.manifest');

        try {
            $manifest = PluginManifest::fromFile($manifestFile, false);
        } catch (InvalidManifest $exception) {
            return VerificationReport::make(basename($path), '0.0.0', [
                new Finding('manifest.invalid', Severity::High, 'The manifest is not valid: '.implode(' ', $exception->errors), basename($manifestFile)),
            ]);
        }

        $scan = new ScanResult;
        $files = $this->scanFiles($path, $scan);
        $permissions = $this->permissions->check($manifest, $scan);
        $sandbox = $withSandbox ? $this->sandbox->run($path, $manifest->slug) : SandboxResult::skipped();

        $this->compatibility->check($manifest, $this->rawManifest($manifestFile), $path, $scan, $sandbox);
        $this->addSandboxFindings($sandbox, $scan);

        return VerificationReport::make($manifest->slug, $manifest->version, $scan->findings, [
            'name' => $manifest->name,
            'files' => $files,
            'permissions' => $permissions,
            'sandbox' => $sandbox->toArray(),
        ]);
    }

    // Scan every PHP, Blade and JavaScript file. Returns how many files were scanned.
    protected function scanFiles(string $path, ScanResult $scan): int
    {
        $scanned = 0;

        foreach ($this->files($path) as $file) {
            $relative = str_replace(DIRECTORY_SEPARATOR, '/', substr($file->getPathname(), strlen($path) + 1));
            $kind = $this->kindOf($relative);

            if ($kind === null) {
                continue;
            }

            if ($file->getSize() > $this->maxFileBytes) {
                $scan->add('scan.file-too-large', Severity::Medium, 'The file is bigger than '.Number::fileSize($this->maxFileBytes).' and was not scanned.', $relative);

                continue;
            }

            $code = (string) file_get_contents($file->getPathname());
            $scanned++;

            if ($kind === 'blade') {
                $this->assets->scanBlade($relative, $code, $scan);
            } elseif ($kind === 'php') {
                $this->php->scan($relative, $code, $scan);
            } else {
                $this->assets->scanScript($relative, $code, $scan);
            }
        }

        return $scanned;
    }

    // Turn a failed sandbox run into findings.
    protected function addSandboxFindings(SandboxResult $sandbox, ScanResult $scan): void
    {
        match ($sandbox->status) {
            SandboxResult::SKIPPED => $scan->add('sandbox.skipped', Severity::Info, 'The plugin was not booted in the sandbox.'),
            SandboxResult::TIMEOUT => $scan->add('sandbox.timeout', Severity::High, 'Booting the plugin in the sandbox took too long and was stopped.'),
            SandboxResult::CRASHED => $scan->add('sandbox.crashed', Severity::High, 'The sandbox process stopped without a result: '.$this->firstLine($sandbox->output)),
            default => null,
        };

        foreach ($sandbox->errors as $error) {
            [$rule, $severity, $prefix] = match ($error['stage']) {
                'migrate' => ['sandbox.migration-failed', Severity::High, 'The plugin migrations failed: '],
                'rollback' => ['sandbox.rollback-failed', Severity::Medium, 'The plugin migrations could not be rolled back: '],
                'boot', 'manifest' => ['sandbox.boot-failed', Severity::High, 'The plugin could not boot: '],
                default => ['sandbox.error', Severity::Medium, 'The sandbox could not be prepared: '],
            };

            $scan->add($rule, $severity, $prefix.$error['message'], $error['file'], $error['line']);
        }
    }

    // "php", "blade", "script" or null for files that are not scanned.
    protected function kindOf(string $relative): ?string
    {
        if (str_ends_with($relative, self::BLADE_SUFFIX)) {
            return 'blade';
        }

        $extension = strtolower(pathinfo($relative, PATHINFO_EXTENSION));

        return match (true) {
            $extension === 'php' => 'php',
            in_array($extension, $this->scriptExtensions, true) => 'script',
            default => null,
        };
    }

    /**
     * @return iterable<SplFileInfo>
     */
    protected function files(string $path): iterable
    {
        $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($path, RecursiveDirectoryIterator::SKIP_DOTS));
        $files = [];

        foreach ($iterator as $file) {
            /** @var SplFileInfo $file */
            $relative = substr($file->getPathname(), strlen($path) + 1);
            $parts = explode(DIRECTORY_SEPARATOR, $relative);

            if ($file->isFile() && ! $file->isLink() && array_intersect($parts, self::SKIPPED_FOLDERS) === []) {
                $files[$relative] = $file;
            }
        }

        ksort($files);

        return $files;
    }

    /**
     * @return array<mixed>
     */
    protected function rawManifest(string $file): array
    {
        try {
            $data = json_decode((string) file_get_contents($file), true, 32, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return [];
        }

        return is_array($data) ? $data : [];
    }

    protected function firstLine(string $text): string
    {
        $line = trim(strtok(trim($text), "\n") ?: '');

        return $line === '' ? 'no output.' : $line;
    }
}
