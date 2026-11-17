<?php

namespace Verso\Plugins\Analytics\Support;

use App\Verso\Core\Settings\Settings;

// The analytics options people can change in the admin. Defaults come from the plugin config.
class AnalyticsSettings
{
    public const RETENTION_DAYS = 'analytics.retention_days';

    public const IGNORE_ADMINS = 'analytics.ignore_admins';

    public function __construct(protected Settings $settings) {}

    // Days raw events are kept before they are deleted. Daily totals are kept forever.
    public function retentionDays(): int
    {
        $value = (int) $this->settings->get(self::RETENTION_DAYS, config('analytics.defaults.retention_days'));

        return max($this->minRetention(), min($this->maxRetention(), $value));
    }

    // True when visits of logged-in admins are not counted.
    public function ignoreAdmins(): bool
    {
        return (bool) $this->settings->get(self::IGNORE_ADMINS, config('analytics.defaults.ignore_admins'));
    }

    public function update(int $retentionDays, bool $ignoreAdmins): void
    {
        $this->settings->setMany([
            self::RETENTION_DAYS => $retentionDays,
            self::IGNORE_ADMINS => $ignoreAdmins,
        ]);
    }

    public function minRetention(): int
    {
        return max(1, (int) config('analytics.retention_limits.min'));
    }

    public function maxRetention(): int
    {
        return max($this->minRetention(), (int) config('analytics.retention_limits.max'));
    }

    /**
     * @return array{retention_days: int, ignore_admins: bool}
     */
    public function toArray(): array
    {
        return [
            'retention_days' => $this->retentionDays(),
            'ignore_admins' => $this->ignoreAdmins(),
        ];
    }
}
