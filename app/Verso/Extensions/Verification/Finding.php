<?php

namespace App\Verso\Extensions\Verification;

use App\Verso\Extensions\Verification\Enums\Severity;

// One problem found while checking a plugin: which rule, how serious, and where.
final readonly class Finding
{
    public function __construct(
        public string $rule,
        public Severity $severity,
        public string $message,
        public ?string $file = null,
        public ?int $line = null,
    ) {}

    /**
     * Rebuild a finding from stored report data.
     *
     * @param  array<mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        return new self(
            rule: (string) ($data['rule'] ?? 'unknown'),
            severity: Severity::tryFrom((string) ($data['severity'] ?? '')) ?? Severity::Info,
            message: (string) ($data['message'] ?? ''),
            file: isset($data['file']) ? (string) $data['file'] : null,
            line: isset($data['line']) ? (int) $data['line'] : null,
        );
    }

    /**
     * @return array{rule: string, severity: string, message: string, file: string|null, line: int|null}
     */
    public function toArray(): array
    {
        return [
            'rule' => $this->rule,
            'severity' => $this->severity->value,
            'message' => $this->message,
            'file' => $this->file,
            'line' => $this->line,
        ];
    }
}
