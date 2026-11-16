<?php

namespace App\Verso\Theme\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Verso\Content\Models\Entry;
use App\Verso\Theme\Support\EntryListing;
use App\Verso\Theme\Support\ThemeResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Str;

// Searches the titles and excerpts of published entries.
class SearchController extends Controller
{
    public function __invoke(Request $request, EntryListing $listing, ThemeResponse $theme): Response
    {
        $search = Str::limit(trim((string) $request->query('q')), (int) config('verso.themes.search_max_length'), '');
        $searching = mb_strlen($search) >= (int) config('verso.themes.search_min_length');

        $entries = null;

        if ($searching) {
            $like = '%'.addcslashes($search, '%_\\').'%';

            $entries = $listing->paginate(Entry::query()->where(fn (Builder $query) => $query
                ->where('title', 'like', $like)
                ->orWhere('excerpt', 'like', $like)));
        }

        return $theme->view('search', [
            'search' => $search,
            'searching' => $searching,
            'entries' => $entries,
        ]);
    }
}
