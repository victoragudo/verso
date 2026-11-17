<?php

namespace App\Verso\Extensions\Console;

use App\Verso\Content\ContentTypeRegistry;
use App\Verso\Content\TaxonomyRegistry;
use App\Verso\Extensions\Verification\Sandbox\SandboxRunner;
use App\Verso\Plugins\Blocks\PluginBlockRegistry;
use App\Verso\Plugins\PluginManager;
use App\Verso\Plugins\Support\PluginMigrator;
use Illuminate\Console\Command;
use Illuminate\Routing\Route;
use Illuminate\Routing\Router;
use Throwable;

// Runs inside the sandbox process: migrates a temporary database, boots one plugin and rolls its migrations back.
class SandboxPluginCommand extends Command
{
    protected $signature = 'verso:sandbox-plugin {path : Plugin folder inside the sandbox workspace} {--database= : The temporary SQLite file}';

    protected $description = 'Boot one plugin in the verification sandbox (used by verso:verify-plugin)';

    protected $hidden = true;

    /** @var array<string, mixed> */
    protected array $report = ['migrated' => [], 'rolled_back' => [], 'routes' => [], 'registered' => [], 'errors' => []];

    public function handle(PluginManager $plugins, PluginMigrator $migrator, Router $router): int
    {
        $problem = $this->safetyProblem();

        if ($problem !== null) {
            return $this->finish([['stage' => 'setup', 'message' => $problem]]);
        }

        $slug = basename((string) $this->argument('path'));

        $error = $this->step('database', fn () => $this->callSilently('migrate', ['--force' => true]) === 0 ? null : 'The core migrations failed.')
            ?? $this->step('manifest', function () use ($plugins, $slug): ?string {
                $plugin = $plugins->find($slug);

                return $plugin === null ? 'The plugin was not found.' : ($plugin->isValid() ? null : implode(' ', $plugin->errors));
            });

        if ($error !== null) {
            return $this->finish([$error]);
        }

        $plugin = $plugins->get($slug);
        $before = $this->snapshot($router);

        // Each step runs even when an earlier one failed, so the report shows as much as possible.
        $errors = array_values(array_filter([
            $this->step('migrate', function () use ($migrator, $plugin): null {
                $this->report['migrated'] = $migrator->migrate($plugin);

                return null;
            }),
            $this->step('boot', function () use ($plugins, $plugin): null {
                $plugins->register($plugin);

                return null;
            }),
            $this->step('rollback', function () use ($migrator, $plugin): null {
                $this->report['rolled_back'] = $migrator->rollback($plugin);

                return null;
            }),
        ]));

        $this->report['routes'] = $this->newRoutes($router, $before['routes']);
        $this->report['registered'] = $this->newKeys($before);

        return $this->finish($errors);
    }

    // The command refuses to run unless the parent set up a separate SQLite file for it.
    protected function safetyProblem(): ?string
    {
        $database = (string) $this->option('database');
        $configured = (string) config('database.connections.sqlite.database');

        if (getenv(SandboxRunner::ENV_FLAG) !== '1' || $database === '' || config('database.default') !== 'sqlite') {
            return 'This command only runs inside the verification sandbox.';
        }

        if (realpath($database) === false || realpath($database) !== realpath($configured)) {
            return 'The sandbox database is not the configured database.';
        }

        return null;
    }

    /**
     * Run one step and turn any error into report data.
     *
     * @param  callable(): ?string  $step
     * @return array{stage: string, message: string, file?: string|null, line?: int|null}|null
     */
    protected function step(string $stage, callable $step): ?array
    {
        try {
            $message = $step();
        } catch (Throwable $exception) {
            [$file, $line] = $this->pluginFrame($exception);

            return [
                'stage' => $stage,
                'message' => str_replace(dirname((string) $this->option('database')).DIRECTORY_SEPARATOR, '', class_basename($exception).': '.$exception->getMessage()),
                'file' => $file,
                'line' => $line,
            ];
        }

        return $message === null ? null : ['stage' => $stage, 'message' => $message];
    }

    /**
     * Routes, content types, taxonomies and blocks before the plugin boots.
     *
     * @return array{routes: array<string, true>, content_types: array<string, int>, taxonomies: array<string, int>, blocks: array<string, int>}
     */
    protected function snapshot(Router $router): array
    {
        $routes = [];

        foreach ($router->getRoutes()->getRoutes() as $route) {
            $routes[$this->routeKey($route)] = true;
        }

        return [
            'routes' => $routes,
            'content_types' => array_map(spl_object_id(...), app(ContentTypeRegistry::class)->all()),
            'taxonomies' => array_map(spl_object_id(...), app(TaxonomyRegistry::class)->all()),
            'blocks' => array_map(spl_object_id(...), app(PluginBlockRegistry::class)->all()),
        ];
    }

    /**
     * @param  array<string, true>  $before
     * @return list<array{uri: string, name: string|null, methods: list<string>}>
     */
    protected function newRoutes(Router $router, array $before): array
    {
        $routes = [];

        foreach ($router->getRoutes()->getRoutes() as $route) {
            if (! isset($before[$this->routeKey($route)])) {
                $routes[] = ['uri' => $route->uri(), 'name' => $route->getName(), 'methods' => array_values(array_diff($route->methods(), ['HEAD']))];
            }
        }

        return $routes;
    }

    /**
     * Keys the plugin added or replaced in the registries.
     *
     * @param  array{content_types: array<string, int>, taxonomies: array<string, int>, blocks: array<string, int>}  $before
     * @return array<string, list<string>>
     */
    protected function newKeys(array $before): array
    {
        $after = [
            'content_types' => array_map(spl_object_id(...), app(ContentTypeRegistry::class)->all()),
            'taxonomies' => array_map(spl_object_id(...), app(TaxonomyRegistry::class)->all()),
            'blocks' => array_map(spl_object_id(...), app(PluginBlockRegistry::class)->all()),
        ];

        $keys = [];

        foreach ($after as $kind => $ids) {
            $keys[$kind] = array_map(strval(...), array_keys(array_filter(
                $ids,
                fn (int $id, string|int $key): bool => ($before[$kind][$key] ?? null) !== $id,
                ARRAY_FILTER_USE_BOTH,
            )));
        }

        return $keys;
    }

    protected function routeKey(Route $route): string
    {
        return implode('|', $route->methods()).' '.$route->uri().' '.($route->getName() ?? '');
    }

    /**
     * The first place in the plugin folder where the error happened, as a path inside the plugin.
     *
     * @return array{0: string|null, 1: int|null}
     */
    protected function pluginFrame(Throwable $exception): array
    {
        $base = rtrim((string) realpath((string) $this->argument('path')), DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR;
        $frames = [['file' => $exception->getFile(), 'line' => $exception->getLine()], ...$exception->getTrace()];

        foreach ($frames as $frame) {
            $file = (string) ($frame['file'] ?? '');

            if ($file !== '' && str_starts_with($file, $base)) {
                return [str_replace(DIRECTORY_SEPARATOR, '/', substr($file, strlen($base))), (int) ($frame['line'] ?? 0)];
            }
        }

        return [null, null];
    }

    /**
     * Print the JSON result after the marker.
     *
     * @param  list<array<string, mixed>>  $errors
     */
    protected function finish(array $errors): int
    {
        $this->report['errors'] = $errors;
        $this->line(SandboxRunner::MARKER.json_encode($this->report, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE));

        return $errors === [] ? self::SUCCESS : self::FAILURE;
    }
}
