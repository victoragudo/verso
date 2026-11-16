<?php

namespace App\Verso\Install\Http\Requests;

use App\Verso\Install\InstallData;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

// The installer form: site name and the first admin account.
class InstallRequest extends FormRequest
{
    /**
     * Shared with the verso:install command.
     *
     * @return array<string, array<int, ValidationRule|string|Password>>
     */
    public static function installRules(): array
    {
        return [
            'site_name' => ['required', 'string', 'max:120'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', Password::defaults()],
        ];
    }

    /**
     * @return array<string, array<int, ValidationRule|string|Password>>
     */
    public function rules(): array
    {
        $rules = self::installRules();
        $rules['password'][] = 'confirmed';

        return $rules;
    }

    public function installData(): InstallData
    {
        return new InstallData(
            siteName: (string) $this->string('site_name'),
            adminName: (string) $this->string('name'),
            adminEmail: (string) $this->string('email'),
            adminPassword: (string) $this->string('password'),
        );
    }
}
