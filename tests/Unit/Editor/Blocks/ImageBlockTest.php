<?php

use App\Verso\Editor\BlockRenderer;
use App\Verso\Editor\Blocks\ImageBlock;
use Illuminate\Support\Facades\Validator;

beforeEach(function () {
    $this->renderer = app(BlockRenderer::class);
});

it('is named image', function () {
    expect((new ImageBlock)->name())->toBe('image');
});

it('renders a figure with size and caption', function () {
    expect($this->renderer->renderBlock(['type' => 'image', 'attrs' => [
        'mediaId' => 12, 'src' => '/img/2026/ribeira.jpg?w=1200', 'alt' => 'Boats on the Douro', 'caption' => 'Ribeira at <em>dusk</em>', 'width' => 1200, 'height' => 800,
    ]]))->toBe('<figure class="verso-image"><img src="/img/2026/ribeira.jpg?w=1200" alt="Boats on the Douro" width="1200" height="800" loading="lazy" decoding="async"><figcaption>Ribeira at <em>dusk</em></figcaption></figure>');
});

it('keeps an empty alt for decorative images', function () {
    expect($this->renderer->renderBlock(['type' => 'image', 'attrs' => ['src' => 'https://cdn.example.org/tiles.png']]))
        ->toBe('<figure class="verso-image"><img src="https://cdn.example.org/tiles.png" alt="" loading="lazy" decoding="async"></figure>');
});

it('renders nothing without a safe source', function (mixed $src) {
    expect($this->renderer->renderBlock(['type' => 'image', 'attrs' => ['src' => $src, 'alt' => 'Tram']]))->toBe('');
})->with([null, '', 'javascript:alert(1)', 'data:image/svg+xml,<svg onload=alert(1)>', [[['/a.jpg']]]]);

it('escapes attributes so they cannot break out', function () {
    $html = $this->renderer->renderBlock(['type' => 'image', 'attrs' => ['src' => '/a.jpg" onerror="alert(1)', 'alt' => '"><script>alert(1)</script>']]);

    expect($html)->toContain('src="/a.jpg&quot; onerror=&quot;alert(1)"')
        ->toContain('alt="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"')
        ->not->toContain('<script');
});

it('ignores bad sizes and sanitizes the caption', function () {
    expect($this->renderer->renderBlock(['type' => 'image', 'attrs' => ['src' => '/a.jpg', 'width' => -5, 'height' => 'tall', 'caption' => '<script>alert(1)</script>']]))
        ->toBe('<figure class="verso-image"><img src="/a.jpg" alt="" loading="lazy" decoding="async"></figure>');
});

it('validates its attrs', function () {
    $rules = (new ImageBlock)->rules();

    expect(Validator::make(['mediaId' => 3, 'src' => '/storage/a.jpg', 'alt' => 'Azulejos', 'width' => 800], $rules)->passes())->toBeTrue()
        ->and(Validator::make(['src' => 'javascript:alert(1)'], $rules)->fails())->toBeTrue()
        ->and(Validator::make(['mediaId' => 0], $rules)->fails())->toBeTrue()
        ->and(Validator::make(['width' => 'wide'], $rules)->fails())->toBeTrue();
});
