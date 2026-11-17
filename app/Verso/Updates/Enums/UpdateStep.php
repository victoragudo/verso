<?php

namespace App\Verso\Updates\Enums;

// One step of a core update. The order of the cases is the order of the run.
enum UpdateStep: string
{
    case Lock = 'lock';
    case Download = 'download';
    case Verify = 'verify';
    case Extract = 'extract';
    case Maintenance = 'maintenance';
    case BackupDatabase = 'backup_database';
    case BackupFiles = 'backup_files';
    case ReplaceFiles = 'replace_files';
    case Migrate = 'migrate';
    case ClearCaches = 'clear_caches';
    case Online = 'online';
    case HealthCheck = 'health_check';
    case Cleanup = 'cleanup';
    case Rollback = 'rollback';

    public function label(): string
    {
        return match ($this) {
            self::Lock => 'Make sure no other update runs',
            self::Download => 'Download the package',
            self::Verify => 'Check the checksum and signature',
            self::Extract => 'Unpack the package',
            self::Maintenance => 'Turn on maintenance mode',
            self::BackupDatabase => 'Back up the database',
            self::BackupFiles => 'Back up the core files',
            self::ReplaceFiles => 'Copy the new core files',
            self::Migrate => 'Run database migrations',
            self::ClearCaches => 'Clear caches',
            self::Online => 'Turn off maintenance mode',
            self::HealthCheck => 'Check that the site works',
            self::Cleanup => 'Remove temporary files',
            self::Rollback => 'Roll back',
        };
    }

    /**
     * The steps of a normal run, in order.
     *
     * @return list<self>
     */
    public static function plan(): array
    {
        return [
            self::Lock, self::Download, self::Verify, self::Extract, self::Maintenance, self::BackupDatabase,
            self::BackupFiles, self::ReplaceFiles, self::Migrate, self::ClearCaches, self::Online, self::HealthCheck, self::Cleanup,
        ];
    }
}
