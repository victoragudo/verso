<?php

namespace App\Verso\Install;

// Checks the server before install: PHP version, extensions, memory and writable paths.
class Requirements
{
    /**
     * @param  list<string>  $extensions
     * @param  list<string>  $writable
     * @param  list<string>  $imageExtensions
     */
    public function __construct(
        protected string $phpVersion,
        protected array $extensions,
        protected array $writable,
        protected string $basePath,
        protected string $currentPhpVersion = PHP_VERSION,
        protected array $imageExtensions = [],
        protected string $memoryLimit = '',
        protected string $envPath = '',
        protected ?string $currentMemoryLimit = null,
    ) {}

    /**
     * @return list<Requirement>
     */
    public function check(): array
    {
        return array_values(array_filter([
            $this->checkPhp(),
            ...array_map($this->checkExtension(...), $this->extensions),
            $this->imageExtensions === [] ? null : $this->checkImageExtension(),
            $this->memoryLimit === '' ? null : $this->checkMemory(),
            ...array_map($this->checkWritable(...), $this->writable),
            $this->envPath === '' ? null : $this->checkEnvFile(),
        ]));
    }

    public function passes(): bool
    {
        return $this->failures() === [];
    }

    /**
     * @return list<Requirement>
     */
    public function failures(): array
    {
        return array_values(array_filter($this->check(), fn (Requirement $requirement): bool => ! $requirement->passed));
    }

    // Turns "256M" or "1G" into bytes. -1 means no limit.
    public static function bytes(string $value): int
    {
        $value = trim($value);

        if ($value === '' || $value === '-1') {
            return -1;
        }

        $number = (int) $value;

        return match (strtolower(substr($value, -1))) {
            'g' => $number * 1024 ** 3,
            'm' => $number * 1024 ** 2,
            'k' => $number * 1024,
            default => $number,
        };
    }

    protected function checkPhp(): Requirement
    {
        return new Requirement(
            group: 'php',
            label: "PHP {$this->phpVersion} or newer",
            passed: version_compare($this->currentPhpVersion, $this->phpVersion, '>='),
            detail: 'This server runs PHP '.$this->currentPhpVersion.'.',
            fix: "Ask your host to switch this site to PHP {$this->phpVersion} or newer.",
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
            fix: "Install or enable the {$extension} extension (for example \"extension={$extension}\" in php.ini, or the php-{$extension} package), then restart PHP.",
        );
    }

    protected function checkImageExtension(): Requirement
    {
        $loaded = array_values(array_filter($this->imageExtensions, extension_loaded(...)));
        $names = implode(' or ', $this->imageExtensions);

        return new Requirement(
            group: 'extensions',
            label: "{$names} extension",
            passed: $loaded !== [],
            detail: $loaded !== [] ? 'Loaded: '.implode(', ', $loaded).'.' : 'Missing. Images cannot be resized.',
            fix: 'Enable the gd extension (or imagick) in php.ini, then restart PHP.',
        );
    }

    protected function checkMemory(): Requirement
    {
        $current = $this->currentMemoryLimit ?? (string) ini_get('memory_limit');
        $bytes = self::bytes($current);

        return new Requirement(
            group: 'php',
            label: "Memory limit of {$this->memoryLimit} or more",
            passed: $bytes === -1 || $bytes >= self::bytes($this->memoryLimit),
            detail: 'The memory limit is '.($bytes === -1 ? 'unlimited' : $current).'.',
            fix: "Set memory_limit = {$this->memoryLimit} (or more) in php.ini, then restart PHP.",
        );
    }

    protected function checkWritable(string $path): Requirement
    {
        $writable = is_dir($path) && is_writable($path);
        $relative = $this->relative($path);

        return new Requirement(
            group: 'folders',
            label: $relative.' is writable',
            passed: $writable,
            detail: $writable ? 'Writable.' : 'The web server cannot write here.',
            fix: "Create the folder and give the web server user write access, for example: chmod -R ug+rw {$relative}",
        );
    }

    // The .env file must be writable, or its folder when the file does not exist yet.
    protected function checkEnvFile(): Requirement
    {
        $writable = file_exists($this->envPath) ? is_writable($this->envPath) : is_writable(dirname($this->envPath));
        $relative = $this->relative($this->envPath);

        return new Requirement(
            group: 'folders',
            label: $relative.' is writable',
            passed: $writable,
            detail: $writable ? 'Writable.' : 'The installer cannot save your settings.',
            fix: "Copy .env.example to {$relative} and give the web server user write access to it, for example: chmod 640 {$relative}",
        );
    }

    // Show folder paths relative to the project, like "storage".
    protected function relative(string $path): string
    {
        $base = rtrim($this->basePath, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR;

        return str_starts_with($path, $base) ? substr($path, strlen($base)) : $path;
    }
}
