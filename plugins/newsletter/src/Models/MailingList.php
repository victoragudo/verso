<?php

namespace Verso\Plugins\Newsletter\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

// A group of subscribers, like "Weekly digest" or "Event news".
class MailingList extends Model
{
    protected $table = 'newsletter_lists';

    protected $fillable = ['name', 'slug', 'description'];

    protected static function booted(): void
    {
        static::saving(function (MailingList $list): void {
            $list->slug = Str::slug($list->slug !== null && $list->slug !== '' ? $list->slug : $list->name);
        });
    }

    /**
     * @return BelongsToMany<Subscriber, $this>
     */
    public function subscribers(): BelongsToMany
    {
        return $this->belongsToMany(Subscriber::class, 'newsletter_list_subscriber', 'list_id', 'subscriber_id');
    }
}
