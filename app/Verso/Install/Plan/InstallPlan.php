<?php

namespace App\Verso\Install\Plan;

use App\Verso\Install\Database\DatabaseSettings;

// Everything the install pipeline needs, collected by the web wizard or the command.
final readonly class InstallPlan
{
    public const MASK = '••••••••';

    public function __construct(
        public string $language,
        public DatabaseSettings $database,
        public SiteDetails $site,
        public AdminAccount $admin,
        public ServiceSettings $services,
        public ContentChoices $content,
    ) {}

    /**
     * Build a plan from the wizard data (one array per step).
     *
     * @param  array<string, array<string, mixed>>  $steps
     */
    public static function fromSteps(array $steps): self
    {
        return new self(
            language: (string) ($steps['welcome']['language'] ?? 'en'),
            database: DatabaseSettings::fromArray($steps['database'] ?? []),
            site: SiteDetails::fromArray($steps['site'] ?? []),
            admin: AdminAccount::fromArray($steps['site'] ?? []),
            services: ServiceSettings::fromArray($steps['services'] ?? []),
            content: ContentChoices::fromArray($steps['content'] ?? []),
        );
    }

    /**
     * Every line the installer writes to .env.
     *
     * @return array<string, string|int|bool|null>
     */
    public function envValues(): array
    {
        return [
            'APP_NAME' => $this->site->name,
            'APP_URL' => $this->site->url,
            'APP_LOCALE' => $this->site->locale,
            ...$this->database->envValues(),
            ...$this->services->envValues(),
        ];
    }

    /**
     * @return list<string>
     */
    public function secrets(): array
    {
        return array_values(array_filter([$this->database->password, $this->admin->password, ...$this->services->secrets()]));
    }

    // Hide every secret of this plan inside a message, so errors never show or log a password.
    public function redact(string $message): string
    {
        $secrets = $this->secrets();

        return $secrets === [] ? $message : str_replace($secrets, self::MASK, $message);
    }

    /**
     * What the review step shows. Secrets are masked.
     *
     * @return array<string, array<string, string>>
     */
    public function summary(): array
    {
        $database = $this->database;
        $services = $this->services;
        $mask = fn (string $secret): string => $secret === '' ? 'Not set' : self::MASK;

        return [
            'Database' => $database->isSqlite()
                ? ['Driver' => 'SQLite', 'File' => $database->database, 'Table prefix' => $database->prefix ?: 'None']
                : [
                    'Driver' => (string) config("verso.install.database.drivers.{$database->driver}.label", $database->driver),
                    'Server' => $database->host.':'.$database->port,
                    'Database' => $database->database,
                    'Username' => $database->username,
                    'Password' => $mask($database->password),
                    'Table prefix' => $database->prefix ?: 'None',
                ],
            'Site' => [
                'Name' => $this->site->name,
                'Tagline' => $this->site->tagline ?: 'None',
                'Address' => $this->site->url,
                'Language' => $this->site->locale,
                'Time zone' => $this->site->timezone,
            ],
            'Admin account' => [
                'Name' => $this->admin->name,
                'Email' => $this->admin->email,
                'Password' => $mask($this->admin->password),
            ],
            'Services' => [
                'Mail' => $services->mailer === 'smtp' ? 'SMTP ('.$services->mailHost.':'.$services->mailPort.')' : ucfirst($services->mailer),
                'Cache' => $services->cacheDriver,
                'Sessions' => $services->sessionDriver,
                'Queue' => $services->queueDriver,
                'File storage' => $services->storage === 's3' ? 'S3 ('.$services->s3Bucket.')' : 'Local public disk',
            ],
            'Content' => [
                'Demo content' => $this->content->demo ? 'Yes' : 'No, start empty',
                'Theme' => $this->content->theme,
                'Plugins' => $this->content->plugins === [] ? 'None' : implode(', ', $this->content->plugins),
            ],
        ];
    }
}
