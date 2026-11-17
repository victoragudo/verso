<?php

namespace Verso\Plugins\Newsletter\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// A link found in a campaign, with its click count. Click tracking only sends people to these.
class CampaignLink extends Model
{
    protected $table = 'newsletter_links';

    protected $fillable = ['campaign_id', 'url', 'clicks'];

    protected function casts(): array
    {
        return ['clicks' => 'integer'];
    }

    /**
     * @return BelongsTo<Campaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
