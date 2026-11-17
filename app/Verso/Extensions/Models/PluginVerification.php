<?php

namespace App\Verso\Extensions\Models;

use App\Models\User;
use App\Verso\Extensions\Verification\Enums\RiskLevel;
use App\Verso\Extensions\Verification\Finding;
use App\Verso\Extensions\Verification\VerificationReport;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * A stored verification report of one plugin version.
 *
 * @property int $id
 * @property string $slug
 * @property string $version
 * @property string $source
 * @property string|null $sha256
 * @property string|null $staging_token
 * @property RiskLevel $risk
 * @property int $score
 * @property list<array<string, mixed>> $findings
 * @property array<string, mixed>|null $details
 * @property int|null $user_id
 * @property CarbonInterface|null $installed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $user
 */
class PluginVerification extends Model
{
    // Where the checked plugin came from.
    public const SOURCE_UPLOAD = 'upload';

    public const SOURCE_REGISTRY = 'registry';

    public const SOURCE_INSTALLED = 'installed';

    /** @var list<string> */
    protected $guarded = ['id'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'risk' => RiskLevel::class,
            'score' => 'integer',
            'findings' => 'array',
            'details' => 'array',
            'installed_at' => 'datetime',
        ];
    }

    // Store a report, then delete the oldest reports of the plugin beyond the configured limit.
    public static function record(VerificationReport $report, string $source, ?string $sha256 = null, ?string $token = null, ?int $userId = null): self
    {
        $verification = self::query()->create([
            'slug' => $report->slug,
            'version' => $report->version,
            'source' => $source,
            'sha256' => $sha256,
            'staging_token' => $token,
            'risk' => $report->risk,
            'score' => $report->score,
            'findings' => array_map(fn (Finding $finding): array => $finding->toArray(), $report->findings),
            'details' => $report->details,
            'user_id' => $userId,
        ]);

        self::prune($report->slug);

        return $verification;
    }

    // Keep the newest reports of a plugin and the report of the installed version.
    public static function prune(string $slug): void
    {
        $keep = max(1, (int) config('verso.extensions.verification.reports_kept'));

        $ids = self::query()->where('slug', $slug)->whereNull('installed_at')->orderByDesc('id')->pluck('id')->all();

        self::query()->whereIn('id', array_slice($ids, $keep))->delete();
    }

    // The newest report of a staged upload, when the zip did not change since it was checked.
    public static function forStaged(string $token, string $sha256): ?self
    {
        return self::query()->where('staging_token', $token)->where('sha256', $sha256)->latest('id')->first();
    }

    // The newest report of an installed plugin.
    public static function latestFor(string $slug): ?self
    {
        return self::query()->where('slug', $slug)->latest('id')->first();
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isHighRisk(): bool
    {
        return $this->risk === RiskLevel::High;
    }

    // Why this plugin cannot be installed yet, or null. High risk needs the slug typed again, or is blocked.
    public function installProblem(?string $typedSlug, bool $blockHighRisk): ?string
    {
        if (! $this->isHighRisk()) {
            return null;
        }

        if ($blockHighRisk) {
            return 'This plugin is high risk, and this site blocks high risk plugins.';
        }

        return trim((string) $typedSlug) === $this->slug ? null : "This plugin is high risk. Type \"{$this->slug}\" to confirm the install.";
    }

    // Mark this report as the one of the installed version.
    public function markInstalled(): void
    {
        self::query()->where('slug', $this->slug)->whereKeyNot($this->id)->update(['installed_at' => null]);
        $this->forceFill(['installed_at' => now(), 'staging_token' => null])->save();
    }

    /**
     * The report back as a value object.
     */
    public function report(): VerificationReport
    {
        return new VerificationReport(
            slug: $this->slug,
            version: $this->version,
            findings: array_map(fn (array $finding): Finding => Finding::fromArray($finding), $this->findings),
            score: $this->score,
            risk: $this->risk,
            details: $this->details ?? [],
        );
    }

    /**
     * Data for the admin screens.
     *
     * @return array<string, mixed>
     */
    public function toReportArray(): array
    {
        return [
            ...$this->report()->toArray(),
            'id' => $this->id,
            'source' => $this->source,
            'checkedAt' => $this->created_at?->toIso8601String(),
            'installedAt' => $this->installed_at?->toIso8601String(),
        ];
    }
}
