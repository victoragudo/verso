<?php

namespace App\Verso\Extensions\Verification\Sandbox;

use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Str;
use JsonException;
use Symfony\Component\Process\Exception\ProcessTimedOutException;
use Symfony\Component\Process\PhpExecutableFinder;
use Symfony\Component\Process\Process;

// Boots a plugin in a separate PHP process with its own temporary SQLite database.
class SandboxRunner
{
    // The sandbox command prints its JSON result after this marker.
    public const MARKER = '@@verso-sandbox@@';

    // Environment value the sandbox command checks before it touches any database.
    public const ENV_FLAG = 'VERSO_SANDBOX';

    public function __construct(
        protected Filesystem $files,
        protected string $workPath,
        protected bool $enabled,
        protected int $timeout,
        protected string $phpBinary,
        protected int $maxOutput,
    ) {}

    public function isEnabled(): bool
    {
        return $this->enabled;
    }

    // Copy the plugin into an empty workspace and boot it there with only this plugin.
    public function run(string $pluginPath, string $slug): SandboxResult
    {
        if (! $this->enabled) {
            return SandboxResult::skipped();
        }

        $workspace = $this->workPath.DIRECTORY_SEPARATOR.Str::uuid();
        $plugins = $workspace.DIRECTORY_SEPARATOR.'plugins';
        $database = $workspace.DIRECTORY_SEPARATOR.'database.sqlite';

        try {
            $this->files->ensureDirectoryExists($plugins, 0755, true);
            $this->files->ensureDirectoryExists($workspace.DIRECTORY_SEPARATOR.'views', 0755, true);
            $this->files->copyDirectory($pluginPath, $plugins.DIRECTORY_SEPARATOR.$slug);
            $this->files->put($database, '');

            return $this->runProcess($workspace, $plugins.DIRECTORY_SEPARATOR.$slug, $database);
        } finally {
            $this->files->deleteDirectory($workspace);
        }
    }

    protected function runProcess(string $workspace, string $pluginPath, string $database): SandboxResult
    {
        $process = new Process(
            command: [$this->php(), base_path('artisan'), 'verso:sandbox-plugin', $pluginPath, '--database='.$database, '--no-interaction'],
            cwd: base_path(),
            env: $this->environment($workspace, $database),
            timeout: $this->timeout,
        );

        $started = microtime(true);

        try {
            $process->run();
        } catch (ProcessTimedOutException) {
            return new SandboxResult(SandboxResult::TIMEOUT, microtime(true) - $started, output: $this->trim($process->getOutput().$process->getErrorOutput()));
        }

        $seconds = microtime(true) - $started;
        $output = $process->getOutput();
        $position = strrpos($output, self::MARKER);
        $log = $this->trim(($position === false ? $output : substr($output, 0, $position)).$process->getErrorOutput());

        if ($position === false) {
            return new SandboxResult(SandboxResult::CRASHED, $seconds, output: $log);
        }

        try {
            $data = json_decode(trim(substr($output, $position + strlen(self::MARKER))), true, 32, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return new SandboxResult(SandboxResult::CRASHED, $seconds, output: $log);
        }

        return SandboxResult::fromArray(is_array($data) ? $data : [], $seconds, $log);
    }

    /**
     * Environment for the child: a fresh SQLite file, no caches, no other plugins.
     *
     * @return array<string, string>
     */
    protected function environment(string $workspace, string $database): array
    {
        $cache = $workspace.DIRECTORY_SEPARATOR.'cache';

        return [
            self::ENV_FLAG => '1',
            'APP_ENV' => 'local',
            'APP_DEBUG' => 'false',
            'DB_CONNECTION' => 'sqlite',
            'DB_DATABASE' => $database,
            'DB_URL' => '',
            'CACHE_STORE' => 'array',
            'SESSION_DRIVER' => 'array',
            'QUEUE_CONNECTION' => 'sync',
            'MAIL_MAILER' => 'array',
            'BROADCAST_CONNECTION' => 'null',
            'LOG_CHANNEL' => 'stderr',
            'APP_CONFIG_CACHE' => $cache.DIRECTORY_SEPARATOR.'config.php',
            'APP_ROUTES_CACHE' => $cache.DIRECTORY_SEPARATOR.'routes.php',
            'APP_EVENTS_CACHE' => $cache.DIRECTORY_SEPARATOR.'events.php',
            'VIEW_COMPILED_PATH' => $workspace.DIRECTORY_SEPARATOR.'views',
            'VERSO_PLUGINS_PATHS' => dirname($database).DIRECTORY_SEPARATOR.'plugins',
            'VERSO_PLUGINS_COMPOSER_INSTALLED' => '',
            'VERSO_PLUGINS_MIGRATE_ON_ENABLE' => 'false',
        ];
    }

    protected function php(): string
    {
        if ($this->phpBinary !== '') {
            return $this->phpBinary;
        }

        return (new PhpExecutableFinder)->find(false) ?: 'php';
    }

    protected function trim(string $output): string
    {
        $output = trim($output);

        return mb_strlen($output) > $this->maxOutput ? mb_substr($output, 0, $this->maxOutput).'…' : $output;
    }
}
