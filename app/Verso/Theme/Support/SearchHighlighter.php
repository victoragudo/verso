<?php

namespace App\Verso\Theme\Support;

use Illuminate\Support\HtmlString;

// Escapes a text and wraps the words of a search in <mark> tags, for search result pages.
class SearchHighlighter
{
    // Words shorter than this are not marked, so "a" does not light up every line.
    public function __construct(protected int $minWordLength = 2) {}

    public function mark(string $text, string $search): HtmlString
    {
        $escaped = e($text);
        $words = array_filter(
            preg_split('/\s+/u', trim($search)) ?: [],
            fn (string $word): bool => mb_strlen($word) >= $this->minWordLength,
        );

        if ($words === []) {
            return new HtmlString($escaped);
        }

        $pattern = '/('.implode('|', array_map(fn (string $word): string => preg_quote(e($word), '/'), $words)).')/iu';

        return new HtmlString((string) preg_replace($pattern, '<mark>$1</mark>', $escaped));
    }
}
