<?php

namespace App\Verso\Editor;

use App\Verso\Editor\Blocks\ButtonBlock;
use App\Verso\Editor\Blocks\CodeBlock;
use App\Verso\Editor\Blocks\ColumnBlock;
use App\Verso\Editor\Blocks\ColumnsBlock;
use App\Verso\Editor\Blocks\EmbedBlock;
use App\Verso\Editor\Blocks\GalleryBlock;
use App\Verso\Editor\Blocks\HeadingBlock;
use App\Verso\Editor\Blocks\HtmlBlock;
use App\Verso\Editor\Blocks\ImageBlock;
use App\Verso\Editor\Blocks\ListBlock;
use App\Verso\Editor\Blocks\ParagraphBlock;
use App\Verso\Editor\Blocks\QuoteBlock;
use App\Verso\Editor\Blocks\SectionBlock;
use App\Verso\Editor\Blocks\SeparatorBlock;
use App\Verso\Editor\Blocks\TableBlock;
use App\Verso\Editor\Blocks\VideoBlock;
use App\Verso\Editor\Contracts\Block;
use App\Verso\Editor\Styles\BlockStyleCompiler;
use App\Verso\Editor\Styles\BlockStyleSchema;
use App\Verso\Editor\Support\EmbedResolver;
use App\Verso\Editor\Support\HtmlSanitizer;
use App\Verso\Editor\Support\UrlSanitizer;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Support\ServiceProvider;

// Boots the editor module: the block registry, the core blocks and the HTML renderer.
class EditorServiceProvider extends ServiceProvider
{
    /** @var list<class-string<Block>> */
    public const array CORE_BLOCKS = [
        ParagraphBlock::class, HeadingBlock::class, ListBlock::class, QuoteBlock::class, CodeBlock::class,
        ImageBlock::class, GalleryBlock::class, EmbedBlock::class, ColumnsBlock::class, ColumnBlock::class,
        SeparatorBlock::class, ButtonBlock::class, HtmlBlock::class, TableBlock::class, VideoBlock::class,
        SectionBlock::class,
    ];

    public function register(): void
    {
        $this->app->singleton(UrlSanitizer::class, fn (): UrlSanitizer => new UrlSanitizer(
            array_values(array_map(strval(...), (array) config('verso.editor.allowed_url_schemes'))),
        ));

        $this->app->singleton(EmbedResolver::class, fn (): EmbedResolver => new EmbedResolver(
            youtubeUrl: (string) config('verso.editor.embed.youtube_url'),
            vimeoUrl: (string) config('verso.editor.embed.vimeo_url'),
        ));

        $this->app->singleton(BlockRegistry::class, function (Application $app): BlockRegistry {
            $registry = new BlockRegistry;

            foreach (self::CORE_BLOCKS as $block) {
                $registry->register($app->make($block));
            }

            return $registry;
        });

        $this->app->singleton(BlockRenderer::class, fn (Application $app): BlockRenderer => new BlockRenderer(
            registry: $app->make(BlockRegistry::class),
            sanitizer: $app->make(HtmlSanitizer::class),
            urls: $app->make(UrlSanitizer::class),
            maxDepth: (int) config('verso.editor.max_depth'),
            styles: $app->make(BlockStyleCompiler::class),
        ));
        $this->app->singleton(BlockStyleCompiler::class, fn (Application $app): BlockStyleCompiler => new BlockStyleCompiler(
            schema: new BlockStyleSchema,
            breakpoints: array_map(intval(...), (array) config('verso.editor.breakpoints')),
            maxCustomCss: (int) config('verso.editor.custom_css_max'),
        ));
    }
}
