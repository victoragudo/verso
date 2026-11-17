<?php

namespace App\Verso\Extensions\Console;

use App\Verso\Extensions\Enums\ExtensionKind;
use App\Verso\Extensions\Exceptions\InvalidPackage;
use App\Verso\Extensions\Packages\PackageExtractor;
use App\Verso\Extensions\Packages\PackageInspector;
use App\Verso\Extensions\Verification\Enums\RiskLevel;
use App\Verso\Extensions\Verification\Finding;
use App\Verso\Extensions\Verification\PluginVerifier;
use App\Verso\Extensions\Verification\VerificationReport;
use Illuminate\Console\Command;
use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Str;

// Verifies a plugin folder or zip from the command line and prints the findings.
class VerifyPluginCommand extends Command
{
    protected $signature = 'verso:verify-plugin
        {path : Plugin folder or zip file}
        {--json : Print the report as JSON}
        {--no-sandbox : Skip booting the plugin in a separate process}';

    protected $description = 'Scan a plugin for risky code, permission and compatibility problems before you install it';

    public function handle(PluginVerifier $verifier, PackageInspector $inspector, PackageExtractor $extractor, Filesystem $files): int
    {
        $path = (string) $this->argument('path');
        $withSandbox = ! $this->option('no-sandbox');

        if (is_dir($path)) {
            return $this->show($verifier->verify((string) realpath($path), $withSandbox));
        }

        if (! is_file($path)) {
            $this->components->error("No plugin folder or zip file was found at {$path}.");

            return self::INVALID;
        }

        try {
            $package = $inspector->inspect($path, ExtensionKind::Plugin);
        } catch (InvalidPackage $exception) {
            $this->components->error('The zip file is not a valid plugin package.');
            $this->components->bulletList($exception->errors);

            return self::INVALID;
        }

        $work = rtrim((string) config('verso.extensions.storage_path'), '/\\').DIRECTORY_SEPARATOR.'verify'.DIRECTORY_SEPARATOR.Str::uuid();

        try {
            $extractor->extract($path, $package, $work.DIRECTORY_SEPARATOR.$package->slug);

            return $this->show($verifier->verify($work.DIRECTORY_SEPARATOR.$package->slug, $withSandbox));
        } finally {
            $files->deleteDirectory($work);
        }
    }

    // Print the report. High risk plugins end with a failure exit code.
    protected function show(VerificationReport $report): int
    {
        if ($this->option('json')) {
            $this->line((string) json_encode($report->toArray(), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        } else {
            $this->newLine();
            $this->line(sprintf('  <options=bold>%s %s</>: %s (score %d)', $report->details['name'] ?? $report->slug, $report->version, $report->risk->label(), $report->score));
            $this->newLine();

            if ($report->findings === []) {
                $this->components->info('No findings.');
            } else {
                $this->table(['Severity', 'Rule', 'File', 'Line', 'Finding'], array_map(fn (Finding $finding): array => [
                    $finding->severity->value,
                    $finding->rule,
                    $finding->file ?? '',
                    $finding->line ?? '',
                    $finding->message,
                ], $report->findings));
            }
        }

        return $report->risk === RiskLevel::High ? self::FAILURE : self::SUCCESS;
    }
}
