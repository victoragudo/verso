<?php

namespace App\Models;

use App\Verso\Core\Enums\Capability;
use App\Verso\Core\Enums\Role;
use App\Verso\Media\Models\Media;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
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
#[Fillable(['name', 'email', 'password', 'show_admin_bar', 'bio', 'avatar_media_id'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token', 'admin_preferences'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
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
        ];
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
