<?php

namespace App\Verso\Install;

// Checks the server before install: PHP version, PHP extensions and writable folders.
class Requirements
{
    /**
     * @param  list<string>  $extensions
     * @param  list<string>  $writable
     */
    public function __construct(
        protected string $phpVersion,
        protected array $extensions,
        protected array $writable,
        protected string $basePath,
        protected string $currentPhpVersion = PHP_VERSION,
    ) {}

    /**
     * @return list<Requirement>
     */
    public function check(): array
    {
        return [
            $this->checkPhp(),
            ...array_map($this->checkExtension(...), $this->extensions),
            ...array_map($this->checkWritable(...), $this->writable),
        ];
    }

    public function passes(): bool
    {
        foreach ($this->check() as $requirement) {
            if (! $requirement->passed) {
                return false;
            }
        }

        return true;
    }

    /**
     * @return list<Requirement>
     */
    public function failures(): array
    {
        return array_values(array_filter($this->check(), fn (Requirement $requirement): bool => ! $requirement->passed));
    }

    protected function checkPhp(): Requirement
    {
        return new Requirement(
            group: 'php',
            label: "PHP {$this->phpVersion} or newer",
            passed: version_compare($this->currentPhpVersion, $this->phpVersion, '>='),
            detail: 'This server runs PHP '.$this->currentPhpVersion.'.',
        );
    }

    protected function checkExtension(string $extension): Requirement
    {
        $loaded = extension_loaded($extension);

        return new Requirement(
            group: 'extensions',
            label: "{$extension} extension",
            passed: $loaded,
            detail: $loaded ? 'Loaded.' : 'Missing. Ask your host to turn it on.',
        );
    }

    protected function checkWritable(string $path): Requirement
    {
        $writable = is_dir($path) && is_writable($path);

        return new Requirement(
            group: 'folders',
            label: $this->relative($path).' is writable',
            passed: $writable,
            detail: $writable ? 'Writable.' : 'The web server cannot write here.',
        );
    }

    // Show folder paths relative to the project, like "storage".
    protected function relative(string $path): string
    {
        $base = rtrim($this->basePath, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR;

        return str_starts_with($path, $base) ? substr($path, strlen($base)) : $path;
    }
}
