<?php

namespace Verso\Plugins\Newsletter\Http\Controllers\Admin;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Verso\Plugins\Newsletter\NewsletterSettings;
use Verso\Plugins\Newsletter\Support\QueueHeartbeat;

// Admin page for sending options: batches, sender and tracking.
class SettingsController
{
    public function __construct(protected NewsletterSettings $settings) {}

    public function edit(): Response
    {
        return Inertia::render('admin/plugins/newsletter/settings', [
            'settings' => $this->settings->toArray(),
            'queueNotice' => app(QueueHeartbeat::class)->notice(),
            'defaults' => ['from_address' => (string) config('mail.from.address'), 'from_name' => (string) config('mail.from.name')],
            'urls' => ['update' => route('admin.newsletter.settings.update'), 'campaigns' => route('admin.newsletter.campaigns.index')],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'batch_size' => ['required', 'integer', 'min:1', 'max:10000'],
            'batch_delay' => ['required', 'integer', 'min:0', 'max:86400'],
            'from_address' => ['nullable', 'email', 'max:190'],
            'from_name' => ['nullable', 'string', 'max:120'],
            'track_opens' => ['boolean'],
            'track_clicks' => ['boolean'],
        ]);

        $this->settings->save([
            ...$data,
            'from_address' => (string) ($data['from_address'] ?? ''),
            'from_name' => (string) ($data['from_name'] ?? ''),
            'track_opens' => (bool) ($data['track_opens'] ?? false),
            'track_clicks' => (bool) ($data['track_clicks'] ?? false),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Newsletter settings saved.']);

        return back();
    }
}
