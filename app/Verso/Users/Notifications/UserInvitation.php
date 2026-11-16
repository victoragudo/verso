<?php

namespace App\Verso\Users\Notifications;

use App\Verso\Core\Settings\Settings;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

// Email with the link an invited user opens to choose a password.
class UserInvitation extends Notification
{
    use Queueable;

    public function __construct(
        public readonly string $url,
        public readonly int $expiresHours,
        public readonly ?string $invitedBy = null,
    ) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $site = (string) app(Settings::class)->get('site.name');
        $intro = $this->invitedBy === null
            ? "You have been invited to join {$site}."
            : "{$this->invitedBy} has invited you to join {$site}.";

        return (new MailMessage)
            ->subject("Your invitation to {$site}")
            ->line($intro)
            ->line('Choose a password to activate your account.')
            ->action('Accept invitation', $this->url)
            ->line("This link expires in {$this->expiresHours} hours.");
    }
}
