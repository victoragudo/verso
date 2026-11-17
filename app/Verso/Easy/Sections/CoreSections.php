<?php

namespace App\Verso\Easy\Sections;

// The ready sections that come with Verso. They use only core blocks and the map block, styled with theme tokens.
class CoreSections
{
    // Grid columns of card sections on wide screens.
    protected const CARD_COLUMNS = 3;

    // Gallery columns on wide screens.
    protected const GALLERY_COLUMNS = 3;

    public function register(SectionLibrary $library): void
    {
        foreach ($this->sections() as $section) {
            $library->register($section);
        }
    }

    /**
     * @return list<SectionTemplate>
     */
    public function sections(): array
    {
        return [
            new SectionTemplate('hero', 'Welcome banner', 'A big title, a short line and a button at the top of a page.', $this->hero(...), 'site', 'intro',
                ['hero', 'banner', 'header', 'title', 'portada'], defaults: new SectionContent(
                    heading: 'Welcome to our place',
                    text: 'Tell visitors in one or two short lines what you do and why they will like it.',
                    button: ['label' => 'Get in touch', 'url' => '/contact'],
                )),
            new SectionTemplate('about', 'Text and picture', 'A title with a few paragraphs about you, with a picture on the side.', $this->about(...), 'pages', 'content',
                ['about', 'text', 'story', 'intro', 'sobre nosotros'], defaults: new SectionContent(
                    heading: 'About us',
                    text: "Share your story: how you started, what you care about and what makes you different.\n\nKeep it short and friendly. People read the first lines most.",
                )),
            new SectionTemplate('services', 'Services', 'Cards that list what you offer, each with a title and a short text.', $this->services(...), 'entries', 'content',
                ['services', 'features', 'offer', 'cards', 'servicios'], defaults: new SectionContent(
                    heading: 'What we offer',
                    items: [
                        ['title' => 'First service', 'text' => 'One or two lines about this service.'],
                        ['title' => 'Second service', 'text' => 'One or two lines about this service.'],
                        ['title' => 'Third service', 'text' => 'One or two lines about this service.'],
                    ],
                )),
            new SectionTemplate('gallery', 'Picture gallery', 'A grid of pictures, like your work, your place or your products.', $this->gallery(...), 'media', 'media',
                ['gallery', 'photos', 'pictures', 'portfolio', 'galeria'], defaults: new SectionContent(heading: 'Gallery')),
            new SectionTemplate('testimonials', 'Testimonials', 'Short quotes from happy customers, with their names.', $this->testimonials(...), 'comments', 'trust',
                ['testimonials', 'reviews', 'quotes', 'opiniones'], defaults: new SectionContent(
                    heading: 'What people say',
                    items: [
                        ['text' => 'Friendly, quick and exactly what we needed.', 'title' => 'Laura Gómez', 'meta' => 'Customer since 2021'],
                        ['text' => 'We have recommended them to all our friends.', 'title' => 'Tom Becker', 'meta' => 'Regular customer'],
                    ],
                )),
            new SectionTemplate('pricing', 'Prices', 'Price cards with what each choice includes and a button.', $this->pricing(...), 'shop', 'sales',
                ['pricing', 'prices', 'plans', 'tickets', 'precios'], defaults: new SectionContent(
                    heading: 'Prices',
                    items: [
                        ['title' => 'Basic', 'price' => '€29', 'text' => 'For a first try.', 'features' => ['One visit', 'Email support']],
                        ['title' => 'Plus', 'price' => '€59', 'text' => 'Our most chosen option.', 'features' => ['Three visits', 'Phone support'], 'highlight' => true],
                    ],
                    button: ['label' => 'Ask us', 'url' => '/contact'],
                )),
            new SectionTemplate('team', 'Team', 'The people behind your work, with a photo, a role and a short line.', $this->team(...), 'users', 'people',
                ['team', 'people', 'staff', 'about us', 'equipo'], defaults: new SectionContent(
                    heading: 'Meet the team',
                    items: [
                        ['title' => 'Ana Ribeiro', 'meta' => 'Founder', 'text' => 'Started it all in 2015.'],
                        ['title' => 'Pablo Ortega', 'meta' => 'Customer care', 'text' => 'Answers every message within a day.'],
                    ],
                )),
            new SectionTemplate('faq', 'Questions and answers', 'Common questions with short answers, so visitors find help fast.', $this->faq(...), 'search', 'help',
                ['faq', 'questions', 'help', 'answers', 'preguntas'], defaults: new SectionContent(
                    heading: 'Questions and answers',
                    items: [
                        ['title' => 'How can I contact you?', 'text' => 'Write to us with the contact form or call us during opening hours.'],
                        ['title' => 'Where are you?', 'text' => 'You find our address and a map on the contact page.'],
                    ],
                )),
            new SectionTemplate('contact', 'Contact', 'Your address, phone and email, with a contact form when the Forms plugin is on.', $this->contact(...), 'forms', 'contact',
                ['contact', 'form', 'email', 'phone', 'address', 'contacto'], defaults: new SectionContent(
                    heading: 'Get in touch',
                    text: 'We are happy to hear from you. We answer within one working day.',
                )),
            new SectionTemplate('map', 'Map', 'A map with a pin where you are, from OpenStreetMap, without tracking.', $this->map(...), 'site', 'contact',
                ['map', 'location', 'address', 'directions', 'mapa'], defaults: new SectionContent(
                    heading: 'Find us',
                    extra: ['latitude' => 40.4168, 'longitude' => -3.7038, 'label' => 'Our place'],
                )),
            new SectionTemplate('cta', 'Call to action', 'A short closing line with one clear button, like "Book a table".', $this->cta(...), 'sparkles', 'action',
                ['call to action', 'cta', 'button', 'banner', 'llamada'], defaults: new SectionContent(
                    heading: 'Ready to start?',
                    text: 'Send us a message and we will get back to you soon.',
                    button: ['label' => 'Contact us', 'url' => '/contact'],
                )),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function hero(SectionContent $content, SectionKit $kit): array
    {
        $text = [
            $kit->heading($content->heading, 2, ['typography' => ['fontSize' => ['base' => '2.75rem', 'mobile' => '2rem'], 'lineHeight' => 1.15]]),
            $content->text !== '' ? $kit->paragraph($content->text, ['typography' => ['fontSize' => '1.25rem']]) : null,
            $kit->button($content->button),
        ];
        $image = $kit->image($content->images[0] ?? null);

        return [$kit->section(
            [$image === null ? $kit->block('section', ['tag' => 'div'], children: array_values(array_filter($text))) : $kit->columns([$text, [$image]])],
            ['color' => ['background' => SectionKit::COLOR_SURFACE], 'border' => ['radius' => SectionKit::RADIUS], 'spacing' => ['padding' => [
                'left' => SectionKit::SPACE_LARGE, 'right' => SectionKit::SPACE_LARGE,
            ]]],
            $content->heading,
        )];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function about(SectionContent $content, SectionKit $kit): array
    {
        $text = [$kit->heading($content->heading), ...$kit->paragraphs($content->text), $kit->button($content->button, 'secondary')];
        $image = $kit->image($content->images[0] ?? null);

        return [$kit->section($image === null ? $text : [$kit->columns([$text, [$image]])], label: $content->heading)];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function services(SectionContent $content, SectionKit $kit): array
    {
        $cards = array_map(fn (array $item): array => $kit->card([
            $kit->image($this->itemImage($item)),
            $kit->heading($this->itemText($item, 'title'), 3),
            $this->itemText($item, 'text') !== '' ? $kit->paragraph($this->itemText($item, 'text')) : null,
        ]), $content->items);

        return [$kit->section([
            $kit->heading($content->heading),
            $content->text !== '' ? $kit->paragraph($content->text) : null,
            $kit->grid($cards, self::CARD_COLUMNS),
            $kit->button($content->button, 'secondary'),
        ], label: $content->heading)];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function gallery(SectionContent $content, SectionKit $kit): array
    {
        return [$kit->section([
            $kit->heading($content->heading),
            $content->text !== '' ? $kit->paragraph($content->text) : null,
            $kit->gallery($content->images, (int) ($content->extra['columns'] ?? self::GALLERY_COLUMNS)),
        ], label: $content->heading)];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function testimonials(SectionContent $content, SectionKit $kit): array
    {
        $cards = array_map(fn (array $item): array => $kit->card([
            $kit->paragraph('“'.$this->itemText($item, 'text').'”', ['typography' => ['fontSize' => '1.125rem']]),
            $kit->paragraph(trim($this->itemText($item, 'title').($this->itemText($item, 'meta') !== '' ? ', '.$this->itemText($item, 'meta') : '')), [
                'typography' => ['fontWeight' => 600],
            ]),
        ]), $content->items);

        return [$kit->section([$kit->heading($content->heading), $kit->grid($cards, min(self::CARD_COLUMNS, max(1, count($cards))))], label: $content->heading)];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function pricing(SectionContent $content, SectionKit $kit): array
    {
        $cards = array_map(fn (array $item): array => $kit->card([
            $kit->heading($this->itemText($item, 'title'), 3),
            $kit->paragraph($this->itemText($item, 'price'), ['typography' => ['fontSize' => '2rem', 'fontWeight' => 700]]),
            $this->itemText($item, 'text') !== '' ? $kit->paragraph($this->itemText($item, 'text')) : null,
            $kit->list($this->itemList($item, 'features')),
            $kit->button($this->itemButton($item) ?? $content->button, ($item['highlight'] ?? false) === true ? 'primary' : 'secondary'),
        ], ($item['highlight'] ?? false) === true), $content->items);

        return [$kit->section([
            $kit->heading($content->heading),
            $content->text !== '' ? $kit->paragraph($content->text) : null,
            $kit->grid($cards, min(self::CARD_COLUMNS, max(1, count($cards)))),
        ], label: $content->heading)];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function team(SectionContent $content, SectionKit $kit): array
    {
        $cards = array_map(fn (array $item): array => $kit->card([
            $kit->image($this->itemImage($item)),
            $kit->heading($this->itemText($item, 'title'), 3),
            $this->itemText($item, 'meta') !== '' ? $kit->paragraph($this->itemText($item, 'meta'), ['typography' => ['fontWeight' => 600]]) : null,
            $this->itemText($item, 'text') !== '' ? $kit->paragraph($this->itemText($item, 'text')) : null,
        ]), $content->items);

        return [$kit->section([$kit->heading($content->heading), $kit->grid($cards, self::CARD_COLUMNS)], label: $content->heading)];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function faq(SectionContent $content, SectionKit $kit): array
    {
        $questions = [];

        foreach ($content->items as $item) {
            $questions[] = $kit->heading($this->itemText($item, 'title'), 3);
            $questions[] = $kit->paragraph($this->itemText($item, 'text'));
        }

        return [$kit->section([$kit->heading($content->heading), ...$questions], label: $content->heading)];
    }

    /**
     * The form block only shows when the Forms plugin is on and the contact form exists. Otherwise the details stay alone.
     *
     * @return list<array<string, mixed>>
     */
    protected function contact(SectionContent $content, SectionKit $kit): array
    {
        $details = array_values(array_filter([
            $content->extraText('address') !== '' ? 'Address: '.$content->extraText('address') : '',
            $content->extraText('phone') !== '' ? 'Phone: '.$content->extraText('phone') : '',
            $content->extraText('email') !== '' ? 'Email: '.$content->extraText('email') : '',
            $content->extraText('hours') !== '' ? 'Opening hours: '.$content->extraText('hours') : '',
        ]));
        $info = [
            $kit->heading($content->heading),
            $content->text !== '' ? $kit->paragraph($content->text) : null,
            $kit->list($details),
        ];

        $form = [
            'form' => (string) config('verso.easy.contact_form'),
            'title' => $content->extraText('form_title', 'Send us a message'),
            'text' => $content->extraText('form_text', 'Fields marked with * are required.'),
        ];

        if (! $kit->hasPlugin('forms') || ! $kit->accepts('form', $form)) {
            return [$kit->section([...$info, $kit->button($content->button)], label: $content->heading)];
        }

        return [$kit->section([$kit->columns([$info, [$kit->block('form', $form)]])], label: $content->heading)];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function map(SectionContent $content, SectionKit $kit): array
    {
        $map = $kit->block('map', array_filter([
            'latitude' => is_numeric($content->extra['latitude'] ?? null) ? (float) $content->extra['latitude'] : null,
            'longitude' => is_numeric($content->extra['longitude'] ?? null) ? (float) $content->extra['longitude'] : null,
            'zoom' => is_numeric($content->extra['zoom'] ?? null) ? (int) $content->extra['zoom'] : (int) config('verso.easy.map.default_zoom'),
            'label' => $content->extraText('label'),
            'design' => ['border' => ['radius' => SectionKit::RADIUS]],
        ], fn (mixed $value): bool => $value !== null && $value !== ''));

        return [$kit->section([
            $kit->heading($content->heading),
            $content->text !== '' ? $kit->paragraph($content->text) : null,
            $map,
            $content->extraText('address') !== '' ? $kit->paragraph($content->extraText('address')) : null,
        ], label: $content->heading)];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function cta(SectionContent $content, SectionKit $kit): array
    {
        return [$kit->section([
            $kit->heading($content->heading),
            $content->text !== '' ? $kit->paragraph($content->text) : null,
            $kit->button($content->button),
        ], [
            'color' => ['background' => SectionKit::COLOR_SURFACE],
            'border' => ['radius' => SectionKit::RADIUS],
            'layout' => ['align' => 'start'],
            'spacing' => ['padding' => ['left' => SectionKit::SPACE_LARGE, 'right' => SectionKit::SPACE_LARGE]],
        ], $content->heading)];
    }

    /** @param array<string, mixed> $item */
    protected function itemText(array $item, string $key): string
    {
        return is_string($item[$key] ?? null) ? trim($item[$key]) : '';
    }

    /**
     * @param  array<string, mixed>  $item
     * @return list<string>
     */
    protected function itemList(array $item, string $key): array
    {
        return array_values(array_filter(is_array($item[$key] ?? null) ? $item[$key] : [], 'is_string'));
    }

    /**
     * @param  array<string, mixed>  $item
     * @return array<string, mixed>|null
     */
    protected function itemImage(array $item): ?array
    {
        return is_array($item['image'] ?? null) ? $item['image'] : null;
    }

    /**
     * @param  array<string, mixed>  $item
     * @return array{label: string, url: string}|null
     */
    protected function itemButton(array $item): ?array
    {
        $button = $item['button'] ?? null;

        return is_array($button) && is_string($button['label'] ?? null) && is_string($button['url'] ?? null)
            ? ['label' => $button['label'], 'url' => $button['url']]
            : null;
    }
}
