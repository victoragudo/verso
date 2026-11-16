<?php

namespace App\Verso\Install\Support;

use Illuminate\Contracts\Config\Repository as Config;
use Illuminate\Database\DatabaseManager;
use Throwable;

// Before migrations run there is no sessions table, so the installer falls back to file sessions.
class InstallerSession
{
    // Session driver used while the database is not ready.
    public const FALLBACK_DRIVER = 'file';

    public function __construct(
        protected Config $config,
        protected DatabaseManager $db,
    ) {}

    // Returns true when the driver was switched.
    public function useFallbackWhenTableIsMissing(): bool
    {
        if ($this->config->get('session.driver') !== 'database' || $this->sessionTableExists()) {
            return false;
        }

        $this->config->set('session.driver', self::FALLBACK_DRIVER);

        return true;
    }

    protected function sessionTableExists(): bool
    {
        try {
            $connection = $this->db->connection($this->config->get('session.connection'));

            return $connection->getSchemaBuilder()->hasTable((string) $this->config->get('session.table', 'sessions'));
        } catch (Throwable) {
            return false;
        }
    }
}
