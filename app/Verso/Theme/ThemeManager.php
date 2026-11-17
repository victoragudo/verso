<?php

namespace App\Verso\Theme;

use App\Verso\Core\Settings\Settings;
use App\Verso\Core\Support\ManifestCache;
use Illuminate\Contracts\View\Factory as ViewFactory;
use Illuminate\View\FileViewFinder;
use InvalidArgumentException;
use RuntimeException;

// Finds installed themes, knows the active one and points the "theme" view namespace at it.
class ThemeManager
{
    // View namespace used by public pages, like "theme::home".
    public const NAMESPACE = 'theme';

    // Theme slugs are folder names: lowercase letters, digits, dashes and underscores.
    protected const SLUG_PATTERN = '/^[a-z0-9][a-z0-9_-]*$/';

    /** @var array<string, Theme>|null */
    protected ?array $themes = null;

    // Theme shown instead of the active one, for the customizer preview.
    protected ?string $previewSlug = null;

    /** @var list<string> */
    protected array $pluginViewPaths = [];

    public function __construct(
        protected Settings $settings,
        protected ViewFactory $views,
        protected string $basePath,
        protected string $fallbackSlug = 'default',
        protected ?ManifestCache $manifests = null,
    ) {}

    /**
     * Every valid theme, sorted by name. Folders without a valid theme.json are skipped.
     *
     * @return array<string, Theme>
     */
    public function all(): array
    {
        return $this->themes ??= $this->discover();
    }

    public function find(string $slug): ?Theme
    {
        if (preg_match(self::SLUG_PATTERN, $slug) !== 1) {
            return null;
        }

        return $this->all()[$slug] ?? null;
    }

    public function exists(string $slug): bool
    {
        return $this->find($slug) !== null;
    }

    // The theme chosen in settings, or the fallback theme when it is missing.
    public function active(): Theme
    {
        if ($this->previewSlug !== null && ($preview = $this->find($this->previewSlug)) !== null) {
            return $preview;
        }

        $slug = $this->settings->get('theme.active');

        return (is_string($slug) ? $this->find($slug) : null) ?? $this->fallback();
    }

    public function fallback(): Theme
    {
        return $this->find($this->fallbackSlug)
            ?? throw new RuntimeException("The fallback theme [{$this->fallbackSlug}] is missing in [{$this->basePath}].");
    }

    // Save a theme as the active one and use it right away.
    public function activate(string $slug): Theme
    {
        $theme = $this->find($slug) ?? throw new InvalidArgumentException("Unknown theme [{$slug}].");

        $this->settings->set('theme.active', $theme->slug);
        $this->registerViews();

        return $theme;
    }

    // Point "theme::" at the active theme views, then at the fallback theme views.
    public function registerViews(): void
    {
        $this->views->replaceNamespace(self::NAMESPACE, $this->viewPaths());

        $finder = $this->views->getFinder();

        if ($finder instanceof FileViewFinder) {
            $finder->flush();
        }
    }

    // Register only the fallback views. Safe to call before the database is ready.
    public function registerFallbackViews(): void
    {
        $this->views->replaceNamespace(self::NAMESPACE, array_values(array_unique([
            $this->basePath.'/'.$this->fallbackSlug.'/views',
            ...$this->pluginViewPaths,
        ])));
    }

    // Add plugin views after the theme views, so a theme can override any of them.
    public function addPluginViews(string $path): void
    {
        if (in_array($path, $this->pluginViewPaths, true)) {
            return;
        }

        $this->pluginViewPaths[] = $path;
        $this->views->addNamespace(self::NAMESPACE, $path);
    }

    /**
     * @return list<string>
     */
    public function pluginViewPaths(): array
    {
        return $this->pluginViewPaths;
    }

    /**
     * @return list<string>
     */
    public function viewPaths(): array
    {
        return array_values(array_unique([
            $this->active()->viewsPath(),
            $this->fallback()->viewsPath(),
            ...$this->pluginViewPaths,
        ]));
    }

    // The CSS of the active theme (assets/theme.css), or of the fallback theme.
    public function styles(): string
    {
        foreach ([$this->active(), $this->fallback()] as $theme) {
            if ($theme->hasFile('assets/theme.css')) {
                return (string) file_get_contents($theme->filePath('assets/theme.css'));
            }
        }

        return '';
    }

    // Show this theme instead of the active one for the rest of the request.
    public function usePreview(string $slug): void
    {
        $this->previewSlug = $slug;
        $this->registerViews();
    }

    // Forget the list of themes so the next call reads the folders again.
    public function refresh(): void
    {
        $this->themes = null;
    }

    public function basePath(): string
    {
        return $this->basePath;
    }

    /**
     * @return array<string, Theme>
     */
    protected function discover(): array
    {
        $directories = array_values(array_filter(
            glob($this->basePath.'/*', GLOB_ONLYDIR) ?: [],
            fn (string $directory): bool => preg_match(self::SLUG_PATTERN, basename($directory)) === 1,
        ));

        $files = array_map(fn (string $directory): string => $directory.'/theme.json', $directories);
        $read = fn (): array => $this->readManifests($directories);
        $manifests = $this->manifests?->remember('themes', $files, $read) ?? $read();

        $themes = [];

        foreach ($manifests as $directory => $manifest) {
            if (is_array($manifest)) {
                $theme = Theme::fromManifest((string) $directory, $manifest);
                $themes[$theme->slug] = $theme;
            }
        }

        uasort($themes, fn (Theme $a, Theme $b): int => strcasecmp($a->name, $b->name));

        return $themes;
    }

    /**
     * The theme.json of each folder, or null when it is missing or broken.
     *
     * @param  list<string>  $directories
     * @return array<string, array<mixed>|null>
     */
    protected function readManifests(array $directories): array
    {
        $manifests = [];

        foreach ($directories as $directory) {
            try {
                $manifests[$directory] = Theme::readManifest($directory);
            } catch (InvalidArgumentException) {
                $manifests[$directory] = null;
            }
        }

        return $manifests;
    }
}
