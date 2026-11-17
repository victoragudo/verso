<?php

namespace Database\Seeders;

use App\Models\User;
use App\Verso\Content\Actions\CreateEntry;
use App\Verso\Content\Actions\CreateTerm;
use App\Verso\Media\Models\Media;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

// Seeds demo posts, pages, categories and tags with real-looking text. Some posts get a photo.
class ContentSeeder extends Seeder
{
    /** @var array<string, string> */
    protected const CATEGORIES = [
        'Travel' => 'City guides, slow trips and notes from the road.',
        'Food' => 'Recipes and kitchen stories from a small home kitchen.',
        'Garden' => 'Growing vegetables and flowers on a city balcony.',
        'Work' => 'Remote work, tools and habits that last.',
    ];

    /** @var list<string> */
    protected const TAGS = ['Portugal', 'Spain', 'Recipes', 'Bread', 'Cycling', 'Photography', 'Solar', 'Books'];

    /**
     * Title, category, tags, days ago (negative is in the future, null is a draft), paragraphs.
     *
     * @var list<array{0: string, 1: string, 2: list<string>, 3: int|null, 4: list<string>}>
     */
    protected const POSTS = [
        ['A Slow Weekend in Porto', 'Travel', ['Portugal', 'Photography'], 3, [
            'We took the early train from Lisbon and arrived in Porto just as the fog lifted over the Douro.',
            'The best part of the city is walking without a plan. Every steep street ends in a small square with a café.',
            'On Sunday we crossed the Dom Luís bridge at sunset and tasted port wine in an old cellar in Gaia.',
        ]],
        ['How We Bake Sourdough at Home', 'Food', ['Bread', 'Recipes'], 8, [
            'Our starter is four years old and lives in the fridge most of the week.',
            'We feed it on Friday night, mix the dough on Saturday morning and bake on Sunday.',
            'The secret is patience: a long, cold rise gives the crust its colour and the crumb its taste.',
        ]],
        ['Ten Lessons from a Year of Remote Work', 'Work', ['Books'], 15, [
            'A year ago our team closed the office and moved to remote work for good.',
            'The first lesson was simple: write things down. Meetings are easy to forget, documents are not.',
            'The second was to protect the morning for deep work and keep calls for the afternoon.',
        ]],
        ['The Best Coffee Shops in Lisbon', 'Travel', ['Portugal'], 22, [
            'Lisbon has a new coffee scene next to the classic pastelarias.',
            'Our favourite is a tiny bar in Príncipe Real where the owner roasts beans every Thursday.',
            'Do not leave without a pastel de nata, still warm, with a short black coffee.',
        ]],
        ['Why Our Garden Loves Tomatoes', 'Garden', ['Recipes'], 30, [
            'Tomatoes are the easiest way to start a balcony garden.',
            'We grow three kinds: cherry for snacks, plum for sauce and a big heirloom for salads.',
            'Water them in the evening, give them sun all day and they will thank you in August.',
        ]],
        ['Notes from a Rainy Hike in the Pyrenees', 'Travel', ['Spain', 'Photography'], 41, [
            'The forecast promised sun, but the clouds had other plans.',
            'We walked for six hours through beech forest and saw nobody except two horses and a shepherd.',
            'Rain makes the mountains quiet. It was the best hike of the year.',
        ]],
        ['Choosing a Bike for City Commuting', 'Work', ['Cycling'], 55, [
            'After two years of crowded buses I decided to cycle to work.',
            'A simple steel frame, mudguards and a rack are worth more than a light racing bike.',
            'Good lights and a strong lock come first. Speed comes last.',
        ]],
        ['What I Learned Selling at the Farmers Market', 'Food', ['Bread'], 63, [
            'Every Saturday this summer we sold bread at the market in our neighbourhood.',
            'People do not only buy bread. They buy the story of how you made it.',
            'We sold out by eleven most weeks, so next year we will bake twice as many loaves.',
        ]],
        ['A Beginner Guide to Film Photography', 'Travel', ['Photography'], 77, [
            'An old camera from a flea market taught me to slow down.',
            'With thirty-six frames on a roll, you think before you press the shutter.',
            'Start with a forgiving film like Portra 400 and shoot in good light.',
        ]],
        ['Cooking Paella for Twelve People', 'Food', ['Spain', 'Recipes'], 90, [
            'My aunt from Valencia says paella is a dish for many hands and one wide pan.',
            'Use bomba rice, good stock and never stir once the rice is in.',
            'The crispy layer at the bottom, the socarrat, is the prize for the cook.',
        ]],
        ['Our First Month with Solar Panels', 'Garden', ['Solar'], -5, [
            'In October we installed eight solar panels on the roof of our house.',
            'Even in a cloudy month they covered most of our daytime use.',
            'Next we want a small battery so the evening lights also run on sun.',
        ]],
        ['Reading List for Long Winter Nights', 'Work', ['Books'], null, [
            'Winter is the season for long novels and short days.',
            'This year my list mixes classic Portuguese writers with new essays about work and rest.',
            'Tell me what you are reading and I will add it to the list.',
        ]],
    ];

    /**
     * Post title => demo image name from MediaSeeder. The image is the featured image and the first block, so the entry page shows it once.
     *
     * @var array<string, string>
     */
    protected const POST_IMAGES = [
        'A Slow Weekend in Porto' => 'porto-ribeira-at-dusk',
        'How We Bake Sourdough at Home' => 'sourdough-loaf-on-a-board',
        'The Best Coffee Shops in Lisbon' => 'coffee-and-pastel-de-nata',
        'Why Our Garden Loves Tomatoes' => 'balcony-cherry-tomatoes',
        'Notes from a Rainy Hike in the Pyrenees' => 'pyrenees-beech-forest-after-rain',
        'Cooking Paella for Twelve People' => 'paella-pan-for-twelve',
    ];

    /**
     * Title, paragraphs. The second page is a child of the first.
     *
     * @var list<array{0: string, 1: list<string>}>
     */
    protected const PAGES = [
        ['About', [
            'Verso Journal is a small blog about travel, food and simple living.',
            'It is written by a few friends who like long walks, good bread and honest tools.',
        ]],
        ['Our Team', [
            'Clara writes about food and gardens. Pablo takes the photos. Ana keeps everything running.',
        ]],
        ['Contact', [
            'Write to hello@verso.test and we will answer within a few days.',
        ]],
        ['Privacy Policy', [
            'We only store the data needed to run this site. We do not sell or share your data.',
        ]],
    ];

    public function run(): void
    {
        $createTerm = app(CreateTerm::class);
        $createEntry = app(CreateEntry::class);
        $admin = User::query()->where('role', 'admin')->firstOrFail();
        $author = User::query()->where('role', 'author')->first() ?? $admin;

        $categories = [];
        foreach (self::CATEGORIES as $name => $description) {
            $categories[$name] = $createTerm->handle('category', ['name' => $name, 'description' => $description]);
        }

        $tags = [];
        foreach (self::TAGS as $name) {
            $tags[$name] = $createTerm->handle('tag', ['name' => $name]);
        }

        $images = Media::query()
            ->whereIn('path', array_map(MediaSeeder::path(...), array_values(self::POST_IMAGES)))
            ->get()
            ->keyBy('path');

        foreach (self::POSTS as $index => [$title, $category, $postTags, $daysAgo, $paragraphs]) {
            $image = isset(self::POST_IMAGES[$title]) ? $images->get(MediaSeeder::path(self::POST_IMAGES[$title])) : null;
            $blocks = $this->blocks($paragraphs);

            if ($image !== null) {
                array_unshift($blocks, $this->imageBlock($image));
            }

            $createEntry->handle($index % 3 === 0 ? $author : $admin, 'post', [
                'title' => $title,
                'excerpt' => $paragraphs[0],
                'blocks' => $blocks,
                'meta' => $image === null ? [] : [
                    'featured_image' => ['mediaId' => $image->id, 'src' => $image->url(), 'alt' => $image->alt],
                ],
                'status' => $this->statusFor($daysAgo),
                'published_at' => $this->dateFor($daysAgo),
                'terms' => [
                    'category' => [$categories[$category]->id],
                    'tag' => array_map(fn (string $tag): int => $tags[$tag]->id, $postTags),
                ],
            ]);
        }

        $parentId = null;
        foreach (self::PAGES as $order => [$title, $paragraphs]) {
            $page = $createEntry->handle($admin, 'page', [
                'title' => $title,
                'blocks' => $this->blocks($paragraphs),
                'status' => 'published',
                'menu_order' => $order,
                'parent_id' => $order === 1 ? $parentId : null,
            ]);
            $parentId ??= $page->id;
        }
    }

    // A draft has no date, a negative number of days is in the future.
    protected function statusFor(?int $daysAgo): string
    {
        return match (true) {
            $daysAgo === null => 'draft',
            $daysAgo < 0 => 'scheduled',
            default => 'published',
        };
    }

    protected function dateFor(?int $daysAgo): ?string
    {
        return $daysAgo === null ? null : now()->subDays($daysAgo)->setTime(9, 30)->toDateTimeString();
    }

    /**
     * An image block that points to a media file, with its alt text and caption.
     *
     * @return array<string, mixed>
     */
    protected function imageBlock(Media $media): array
    {
        return [
            'id' => 'b_'.Str::lower(Str::random(6)),
            'type' => 'image',
            'attrs' => [
                'mediaId' => $media->id,
                'src' => $media->url(),
                'alt' => (string) $media->alt,
                'caption' => (string) $media->caption,
                'width' => $media->width,
                'height' => $media->height,
            ],
            'content' => '',
            'children' => [],
        ];
    }

    /**
     * @param  list<string>  $paragraphs
     * @return list<array<string, mixed>>
     */
    protected function blocks(array $paragraphs): array
    {
        return array_map(fn (string $text): array => [
            'id' => 'b_'.Str::lower(Str::random(6)),
            'type' => 'paragraph',
            'attrs' => [],
            'content' => '<p>'.e($text).'</p>',
            'children' => [],
        ], $paragraphs);
    }
}
