<?php

namespace App\Verso\System\Server;

// Works out the real upload limit: the lowest of the Verso setting, PHP and the web server.
class UploadLimits
{
    public const VERSO = 'verso';

    public const WEB_SERVER = 'web_server';

    public function __construct(
        protected PhpIni $ini,
        protected int $overheadKb,
        protected int $webServerMb = 0,
    ) {}

    // The effective limit for a Verso setting given in kilobytes.
    public function effective(int $configuredKb): UploadLimit
    {
        $post = $this->unlimitedOr(PhpIni::bytes($this->ini->get('post_max_size')));
        $parts = [
            ['key' => self::VERSO, 'label' => 'the Verso setting', 'bytes' => max(0, $configuredKb) * 1024, 'note' => 'Saved in System settings.'],
            ['key' => 'upload_max_filesize', 'label' => 'PHP upload_max_filesize', 'bytes' => $this->unlimitedOr(PhpIni::bytes($this->ini->get('upload_max_filesize'))), 'note' => 'Biggest single file PHP accepts.'],
            ['key' => 'post_max_size', 'label' => 'PHP post_max_size', 'bytes' => $post === null ? null : max(0, $post - $this->overheadKb * 1024), 'note' => "Whole request size, minus {$this->overheadKb} KB for the other form fields."],
            ['key' => self::WEB_SERVER, 'label' => 'the web server body limit', 'bytes' => $this->webServerMb > 0 ? $this->webServerMb * 1024 ** 2 : null, 'note' => $this->webServerMb > 0 ? 'Entered in System settings.' : 'Not known. PHP cannot read it; enter it in System settings if you know it.'],
        ];

        $bottleneck = self::VERSO;
        $bytes = $parts[0]['bytes'];

        foreach ($parts as $part) {
            if ($part['bytes'] !== null && $part['bytes'] < $bytes) {
                $bytes = $part['bytes'];
                $bottleneck = $part['key'];
            }
        }

        return new UploadLimit($bytes, $bottleneck, $parts);
    }

    // A short size for people, like "8 MB" or "512 KB".
    public static function human(int $bytes): string
    {
        return match (true) {
            $bytes >= 1024 ** 3 && $bytes % (1024 ** 3) === 0 => ($bytes / 1024 ** 3).' GB',
            $bytes >= 1024 ** 2 => rtrim(rtrim(number_format($bytes / 1024 ** 2, 1, '.', ''), '0'), '.').' MB',
            $bytes >= 1024 => intdiv($bytes, 1024).' KB',
            default => $bytes.' bytes',
        };
    }

    // PHP uses 0 and -1 for "no limit".
    protected function unlimitedOr(int $bytes): ?int
    {
        return $bytes <= 0 ? null : $bytes;
    }
}
