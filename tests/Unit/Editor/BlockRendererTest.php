<?php

use App\Verso\Editor\BlockRenderer;

beforeEach(function () {
    $this->renderer = new BlockRenderer;
});

it('renders paragraphs and headings', function () {
    $html = $this->renderer->render([
        ['id' => 'b_a1', 'type' => 'heading', 'attrs' => ['level' => 2], 'content' => '<h2>Day one in Porto</h2>'],
        ['id' => 'b_a2', 'type' => 'paragraph', 'attrs' => [], 'content' => '<p>We walked along the <strong>Douro</strong> river.</p>'],
    ]);

    expect($html)->toBe('<h2>Day one in Porto</h2><p>We walked along the <strong>Douro</strong> river.</p>');
});

it('clamps heading levels', function () {
    expect($this->renderer->renderBlock(['type' => 'heading', 'attrs' => ['level' => 9], 'content' => 'Menu']))->toBe('<h6>Menu</h6>')
        ->and($this->renderer->renderBlock(['type' => 'heading', 'attrs' => [], 'content' => 'Menu']))->toBe('<h2>Menu</h2>')
        ->and($this->renderer->renderBlock(['type' => 'heading', 'attrs' => ['level' => 0], 'content' => 'Menu']))->toBe('<h1>Menu</h1>');
});

it('renders nothing for unknown blocks', function () {
    expect($this->renderer->render([
        ['type' => 'carousel', 'content' => '<div>Slides</div>'],
        'not a block',
        ['content' => 'No type'],
    ]))->toBe('');
});

it('removes scripts and unsafe attributes', function () {
    $html = $this->renderer->renderBlock([
        'type' => 'paragraph',
        'content' => '<p onclick="steal()">Hi <script>alert(1)</script><em class="x" style="color:red">there</em> <img src=x onerror=alert(1)></p>',
    ]);

    expect($html)->toBe('<p>Hi alert(1)<em>there</em> </p>');
});

it('keeps safe links and drops javascript links', function () {
    $safe = $this->renderer->sanitizeInline('<a href="https://example.org/porto" target="_blank">guide</a>');
    $local = $this->renderer->sanitizeInline("<a href='/blog/porto'>post</a>");
    $evil = $this->renderer->sanitizeInline('<a href="javascript:alert(1)">click</a>');

    expect($safe)->toBe('<a href="https://example.org/porto">guide</a>')
        ->and($local)->toBe('<a href="/blog/porto">post</a>')
        ->and($evil)->toBe('<a>click</a>');
});

it('keeps line breaks', function () {
    expect($this->renderer->sanitizeInline('Rua das Flores<br/>Porto'))->toBe('Rua das Flores<br>Porto');
});
