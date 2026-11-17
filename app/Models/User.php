<?php

namespace App\Models;

use App\Verso\Core\Enums\Capability;
use App\Verso\Core\Enums\Role;
use App\Verso\Media\Models\Media;
use App\Verso\Site\Blocks\SocialLinksBlock;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Role $role
 * @property bool $show_admin_bar
 * @property array<string, mixed>|null $admin_preferences
 * @property string|null $bio
 * @property int|null $avatar_media_id
 * @property array<mixed>|null $social_links
 * @property string|null $slug
 * @property-read Media|null $avatar
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'show_admin_bar', 'bio', 'avatar_media_id', 'social_links'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token', 'admin_preferences'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    // Longest part of a slug taken from the name, so a number still fits in the column.
    public const SLUG_BASE_LENGTH = 180;

    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * Default values for new users.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'role' => 'subscriber',
        'show_admin_bar' => true,
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'role' => Role::class,
            'show_admin_bar' => 'boolean',
            'admin_preferences' => 'array',
            'social_links' => 'array',
        ];
    }

    // Every user gets a slug for the public author page. It is kept when the name changes, so links stay valid.
    protected static function booted(): void
    {
        static::saving(function (User $user): void {
            if ($user->slug === null || $user->slug === '') {
                $user->slug = $user->uniqueSlug();
            }
        });
    }

    // A free slug made from the name, like "clara-moreno" or "clara-moreno-2".
    public function uniqueSlug(): string
    {
        $base = Str::limit(Str::slug($this->name), self::SLUG_BASE_LENGTH, '') ?: 'author';
        $slug = $base;

        for ($number = 2; static::query()->where('slug', $slug)->whereKeyNot($this->getKey())->exists(); $number++) {
            $slug = $base.'-'.$number;
        }

        return $slug;
    }

    /**
     * Social profile links with the network name, like [["url" => "https://bsky.app/...", "label" => "Bluesky"]].
     *
     * @return list<array{url: string, label: string}>
     */
    public function socialProfiles(): array
    {
        $profiles = [];

        foreach (is_array($this->social_links) ? $this->social_links : [] as $url) {
            if (is_string($url) && $url !== '') {
                $profiles[] = ['url' => $url, 'label' => SocialLinksBlock::networkOf($url) ?? (string) parse_url($url, PHP_URL_HOST)];
            }
        }

        return $profiles;
    }

    // The public page with the posts of this author.
    public function authorUrl(): string
    {
        return route('theme.author', $this->slug ?? $this->uniqueSlug());
    }

    // True when the role of the user gives this capability.
    public function hasCapability(Capability $capability): bool
    {
        return $this->role->has($capability);
    }

    // True when the user may see the admin bar on the site and did not turn it off.
    public function seesAdminBar(): bool
    {
        return $this->show_admin_bar !== false && $this->hasCapability(Capability::ViewAdminBar);
    }

    // Photo shown next to the bio in the author box of themes.
    /** @return BelongsTo<Media, $this> */
    public function avatar(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'avatar_media_id');
    }

    public function isAdmin(): bool
    {
        return $this->role === Role::Admin;
    }

    /**
     * The capability values of the user, for the admin UI.
     *
     * @return list<string>
     */
    public function capabilityNames(): array
    {
        return array_map(fn (Capability $capability): string => $capability->value, $this->role->capabilities());
    }
}
