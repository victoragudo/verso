<?php

namespace App\Verso\Plugins;

use App\Verso\Plugins\Exceptions\InvalidManifest;

// Finds plugins: every folder inside the plugin paths that holds a manifest file.
class PluginDiscovery
{
    /**
     * @param  list<string>  $paths
     */
    public function __construct(
        protected array $paths,
        protected string $manifestName,
        protected string $versoVersion,
    ) {}

    /**
     * All plugins found, sorted by slug. The first folder wins when two share a slug.
     *
     * @return array<string, Plugin>
     */
    public function discover(): array
    {
        $plugins = [];

        foreach ($this->paths as $path) {
            foreach ($this->pluginFolders($path) as $folder) {
                $slug = basename($folder);
                $plugins[$slug] ??= $this->load($folder);
            }
        }

        ksort($plugins);

        return $plugins;
    }

    // Read one plugin folder. A broken manifest gives a plugin with errors, not an exception.
    public function load(string $folder): Plugin
    {
        $slug = basename($folder);

        try {
            $manifest = PluginManifest::fromFile($folder.DIRECTORY_SEPARATOR.$this->manifestName);
        } catch (InvalidManifest $exception) {
            return new Plugin(slug: $slug, path: $folder, manifest: null, errors: $exception->errors);
        }

        return new Plugin(
            slug: $slug,
            path: $folder,
            manifest: $manifest,
            compatible: $manifest->supports($this->versoVersion),
        );
    }

    /**
     * @return list<string>
     */
    protected function pluginFolders(string $path): array
    {
        if (! is_dir($path)) {
            return [];
        }

        $folders = glob(rtrim($path, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR.'*', GLOB_ONLYDIR) ?: [];

        return array_values(array_filter(
            $folders,
            fn (string $folder): bool => is_file($folder.DIRECTORY_SEPARATOR.$this->manifestName),
        ));
    }
}
