<?php

namespace App\Verso\Theme\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Verso\Content\Models\Entry;
use App\Verso\Content\Models\Term;
use App\Verso\Content\Taxonomy;
use App\Verso\Theme\Support\ArchiveContext;
use App\Verso\Theme\Support\EntryListing;
use App\Verso\Theme\Support\ThemeResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Response;

// Lists the published entries of one term, like "/category/travel".
class TermController extends Controller
{
    public function __invoke(EntryListing $listing, ThemeResponse $theme, string $slug, Taxonomy $taxonomy): Response
    {
        $term = Term::query()->inTaxonomy($taxonomy->name)->where('slug', $slug)->first();

        abort_if($term === null, 404);

        $query = Entry::query()->whereHas('terms', fn (Builder $terms) => $terms->whereKey($term->id));

        return $theme->view('taxonomy', [
            'taxonomy' => $taxonomy,
            'term' => $term,
            'entries' => $listing->paginate($query, ArchiveContext::taxonomy($taxonomy, $term)),
        ]);
    }
}
