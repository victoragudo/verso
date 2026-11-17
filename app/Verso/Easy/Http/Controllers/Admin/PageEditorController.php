<?php

namespace App\Verso\Easy\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Verso\Content\Models\Entry;
use App\Verso\Easy\Actions\SaveEasyPage;
use App\Verso\Easy\Http\Requests\EasyPageRequest;
use App\Verso\Easy\Pages\PageFrame;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

// The visual page editor: the real page in a frame, with click to edit text, pictures and ready sections.
class PageEditorController extends Controller
{
    // The page drawn by the theme from the blocks in the editor. Nothing is saved.
    public function frame(EasyPageRequest $request, PageFrame $frame, Entry $entry): SymfonyResponse
    {
        return $frame->render($entry, $request->blocks());
    }

    // "Save" keeps the status, "Publish" makes the page public.
    public function update(EasyPageRequest $request, SaveEasyPage $save, Entry $entry): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $publish = $request->boolean('publish');
        $entry = $save->handle($entry, $user, $request->blocks(), $publish);

        Inertia::flash('toast', ['type' => 'success', 'message' => match (true) {
            $publish => 'Published. Visitors see your page now.',
            $entry->isPublished() => 'Saved. Visitors see your changes now.',
            default => 'Draft saved. Only you can see it.',
        }]);

        return back();
    }
}
