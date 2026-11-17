{{-- @font-face rules for the fonts in the theme folder, printed inside the main style tag. --}}
@if ($newsreaderRoman)
@font-face { font-family: Newsreader; src: url("{{ $newsreaderRoman }}") format("woff2"); font-weight: 200 800; font-style: normal; font-display: swap; }
@endif
@if ($newsreaderItalic)
@font-face { font-family: Newsreader; src: url("{{ $newsreaderItalic }}") format("woff2"); font-weight: 200 800; font-style: italic; font-display: swap; }
@endif
@if ($instrumentSans)
@font-face { font-family: "Instrument Sans"; src: url("{{ $instrumentSans }}") format("woff2"); font-weight: 400 700; font-style: normal; font-display: swap; }
@endif
